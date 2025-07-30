import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage-sqlite";
import { setupSimpleAuth, isAuthenticated } from "./simpleAuth-sqlite";

// Store WebSocket connections
const connections = new Map<string, WebSocket>();

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth setup
  setupSimpleAuth(app);

  // API Routes
  app.get('/api/friends', isAuthenticated, async (req: any, res) => {
    try {
      const friends = await storage.getFriends(req.user.id);
      res.json(friends);
    } catch (error) {
      console.error('Error fetching friends:', error);
      res.status(500).json({ message: 'Failed to fetch friends' });
    }
  });

  app.post('/api/friends', isAuthenticated, async (req: any, res) => {
    try {
      const { email } = req.body;
      const result = await storage.addFriend(req.user.id, email);
      
      if (result.success) {
        res.json(result.friendship);
      } else {
        res.status(400).json({ message: result.message });
      }
    } catch (error) {
      console.error('Error adding friend:', error);
      res.status(500).json({ message: 'Failed to add friend' });
    }
  });

  app.post('/api/yos', isAuthenticated, async (req: any, res) => {
    try {
      const { recipientId } = req.body;
      
      if (!recipientId) {
        return res.status(400).json({ message: 'Recipient ID is required' });
      }

      const yo = await storage.sendYo(req.user.id, recipientId);
      
      // Send real-time notification
      const recipientConnection = connections.get(recipientId);
      if (recipientConnection && recipientConnection.readyState === WebSocket.OPEN) {
        recipientConnection.send(JSON.stringify({
          type: 'yo_received',
          data: {
            yo,
            sender: req.user
          }
        }));
      }

      res.json(yo);
    } catch (error) {
      console.error('Error sending Yo:', error);
      res.status(500).json({ message: 'Failed to send Yo' });
    }
  });

  app.get('/api/yos/recent', isAuthenticated, async (req: any, res) => {
    try {
      const yos = await storage.getRecentYos(req.user.id);
      res.json(yos);
    } catch (error) {
      console.error('Error fetching recent Yos:', error);
      res.status(500).json({ message: 'Failed to fetch Yos' });
    }
  });

  app.get('/api/notifications/count', isAuthenticated, async (req: any, res) => {
    try {
      const count = await storage.getUnreadCount(req.user.id);
      res.json({ count });
    } catch (error) {
      console.error('Error fetching notification count:', error);
      res.status(500).json({ message: 'Failed to fetch notification count' });
    }
  });

  app.get('/api/stats', isAuthenticated, async (req: any, res) => {
    try {
      const stats = await storage.getUserStats(req.user.id);
      res.json(stats);
    } catch (error) {
      console.error('Error fetching stats:', error);
      res.status(500).json({ message: 'Failed to fetch stats' });
    }
  });

  // Create HTTP server
  const httpServer = createServer(app);

  // Setup WebSocket server
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws) => {
    console.log('WebSocket connection established');

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        if (data.type === 'auth' && data.userId) {
          connections.set(data.userId, ws);
          console.log(`User ${data.userId} connected via WebSocket`);
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      // Remove connection
      for (const [userId, connection] of connections.entries()) {
        if (connection === ws) {
          connections.delete(userId);
          console.log(`User ${userId} disconnected from WebSocket`);
          break;
        }
      }
      console.log('WebSocket connection closed');
    });
  });

  return httpServer;
}
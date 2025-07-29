import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupSimpleAuth, isAuthenticated } from "./simpleAuth";
import { insertFriendshipSchema, insertYoMessageSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupSimpleAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Friends routes
  app.get('/api/friends', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const friends = await storage.getFriends(userId);
      res.json(friends);
    } catch (error) {
      console.error("Error fetching friends:", error);
      res.status(500).json({ message: "Failed to fetch friends" });
    }
  });

  app.post('/api/friends', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { email } = z.object({ email: z.string().email() }).parse(req.body);
      
      // Find user by email
      const friendUser = await storage.getUserByEmail(email);
      if (!friendUser) {
        return res.status(404).json({ message: "User not found" });
      }

      if (friendUser.id === userId) {
        return res.status(400).json({ message: "Cannot add yourself as friend" });
      }

      // Check if friendship already exists
      const existingFriendship = await storage.getFriendship(userId, friendUser.id);
      if (existingFriendship) {
        return res.status(400).json({ message: "Friendship already exists" });
      }

      const friendship = await storage.addFriend({
        userId,
        friendId: friendUser.id,
        status: "accepted" // For simplicity, auto-accept friend requests
      });

      // Create reverse friendship
      await storage.addFriend({
        userId: friendUser.id,
        friendId: userId,
        status: "accepted"
      });

      res.json(friendship);
    } catch (error) {
      console.error("Error adding friend:", error);
      res.status(500).json({ message: "Failed to add friend" });
    }
  });

  // Yo routes
  app.post('/api/yos', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const data = insertYoMessageSchema.parse({
        ...req.body,
        senderId: userId
      });

      const yo = await storage.sendYo(data);
      
      // Broadcast to WebSocket clients
      const sender = await storage.getUser(userId);
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          const clientData = (client as any).userId;
          if (clientData === data.recipientId) {
            client.send(JSON.stringify({
              type: 'yo_received',
              data: { ...yo, sender }
            }));
          }
        }
      });

      res.json(yo);
    } catch (error) {
      console.error("Error sending yo:", error);
      res.status(500).json({ message: "Failed to send yo" });
    }
  });

  app.post('/api/yos/broadcast', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const friends = await storage.getFriends(userId);
      
      const yos = [];
      for (const friendship of friends) {
        const yo = await storage.sendYo({
          senderId: userId,
          recipientId: friendship.friendId
        });
        yos.push(yo);

        // Broadcast to WebSocket clients
        const sender = await storage.getUser(userId);
        wss.clients.forEach((client) => {
          if (client.readyState === WebSocket.OPEN) {
            const clientData = (client as any).userId;
            if (clientData === friendship.friendId) {
              client.send(JSON.stringify({
                type: 'yo_received',
                data: { ...yo, sender }
              }));
            }
          }
        });
      }

      res.json({ message: `Sent ${yos.length} Yos`, yos });
    } catch (error) {
      console.error("Error broadcasting yos:", error);
      res.status(500).json({ message: "Failed to broadcast yos" });
    }
  });

  app.get('/api/yos/recent', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const limit = parseInt(req.query.limit as string) || 20;
      const yos = await storage.getRecentYos(userId, limit);
      res.json(yos);
    } catch (error) {
      console.error("Error fetching recent yos:", error);
      res.status(500).json({ message: "Failed to fetch recent yos" });
    }
  });

  app.patch('/api/yos/:id/read', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      await storage.markYoAsRead(id);
      res.json({ message: "Yo marked as read" });
    } catch (error) {
      console.error("Error marking yo as read:", error);
      res.status(500).json({ message: "Failed to mark yo as read" });
    }
  });

  // Stats route
  app.get('/api/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getUserStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Notification count
  app.get('/api/notifications/count', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const count = await storage.getUnreadYoCount(userId);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching notification count:", error);
      res.status(500).json({ message: "Failed to fetch notification count" });
    }
  });

  const httpServer = createServer(app);
  
  // WebSocket server
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws, req) => {
    console.log('WebSocket connection established');

    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        if (data.type === 'auth') {
          // Store user ID with connection for targeted messaging
          (ws as any).userId = data.userId;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      console.log('WebSocket connection closed');
    });
  });

  return httpServer;
}

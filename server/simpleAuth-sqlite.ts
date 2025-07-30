import type { Express, RequestHandler } from "express";
import session from "express-session";
import { storage } from "./storage-sqlite";
import { randomBytes } from 'crypto';

// Simple session-based authentication for self-hosted version
export function setupSimpleAuth(app: Express) {
  app.set("trust proxy", 1);
  
  // Use in-memory session store for simplicity (could be upgraded to SQLite sessions)
  app.use(session({
    secret: process.env.SESSION_SECRET || 'yo-demo-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 1 week
    },
  }));

  // Demo login endpoint
  app.post('/api/auth/demo-login', async (req, res) => {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    try {
      // Create or get user
      let user = await storage.getUserByEmail(email);
      if (!user) {
        const userId = `demo-${Date.now()}-${randomBytes(4).toString('hex')}`;
        user = await storage.upsertUser({
          id: userId,
          email,
          firstName: email.split('@')[0],
          lastName: null,
          profileImageUrl: null,
        });
      }

      // Set session
      (req.session as any).user = { id: user.id };
      
      res.json(user);
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ message: 'Login failed' });
    }
  });

  // Logout endpoint
  app.post('/api/auth/logout', (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: 'Logout failed' });
      }
      res.json({ message: 'Logged out' });
    });
  });

  // Get current user
  app.get('/api/auth/user', async (req, res) => {
    const session = req.session as any;
    if (!session.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    try {
      const user = await storage.getUser(session.user.id);
      if (!user) {
        return res.status(401).json({ message: 'User not found' });
      }
      res.json(user);
    } catch (error) {
      console.error('Get user error:', error);
      res.status(500).json({ message: 'Failed to get user' });
    }
  });
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  const session = req.session as any;
  if (!session.user) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  
  try {
    const user = await storage.getUser(session.user.id);
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }
    (req as any).user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(401).json({ message: 'Unauthorized' });
  }
};
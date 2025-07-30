import express from "express";
import { registerRoutes } from "./routes-sqlite";
import { setupVite } from "./vite";
import path from "path";

async function main() {
  const app = express();
  const port = process.env.PORT || 5000;

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Setup Vite for development
  if (process.env.NODE_ENV === "development") {
    await setupVite(app);
  } else {
    // Serve static files in production
    const staticPath = path.join(process.cwd(), "dist", "public");
    app.use(express.static(staticPath));
    
    // Handle SPA routing - serve index.html for all non-API routes
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api/") || req.path.startsWith("/ws")) {
        return next();
      }
      res.sendFile(path.join(staticPath, "index.html"));
    });
  }

  // Register API routes and WebSocket
  const httpServer = await registerRoutes(app);

  httpServer.listen(port, "0.0.0.0", () => {
    const env = process.env.NODE_ENV || "development";

    console.log(`🚀 Yo App server running on port ${port} (${env})`);
    
    if (env === "development") {
      console.log(`📱 App: http://localhost:${port}`);
    } else {
      console.log(`📱 App: http://0.0.0.0:${port}`);
    }
    
    console.log(`🔗 WebSocket: ws://localhost:${port}/ws`);
    console.log(`💾 Database: SQLite (${process.env.DATABASE_URL || './data/yo.db'})`);
  });
}

main().catch((error) => {
  console.error("❌ Failed to start server:", error);
  process.exit(1);
});
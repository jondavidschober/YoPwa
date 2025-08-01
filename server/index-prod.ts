import express from "express";
import { registerRoutes } from "./routes-sqlite";
import { serveStatic } from "./static";

async function main() {
  const app = express();
  const port = process.env.PORT || 5000;

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Serve static files in production
  serveStatic(app);

  // Register API routes and WebSocket
  const httpServer = await registerRoutes(app);

  httpServer.listen(port, "0.0.0.0", () => {
    const env = process.env.NODE_ENV || "production";

    console.log(`🚀 Yo App server running on port ${port} (${env})`);
    console.log(`📱 App: http://0.0.0.0:${port}`);
    console.log(`🔗 WebSocket: ws://localhost:${port}/ws`);
    console.log(`💾 Database: SQLite (${process.env.DATABASE_URL || './data/yo.db'})`);
  });
}

main().catch((error) => {
  console.error("❌ Failed to start server:", error);
  process.exit(1);
});
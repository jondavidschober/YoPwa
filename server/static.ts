import express, { type Express } from "express";
import path from "path";

export function log(message: string) {
  console.log(message);
}

export function serveStatic(app: Express) {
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
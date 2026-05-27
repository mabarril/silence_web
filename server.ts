import express from "express";
import path from "path";
import http from "http";
import { WebSocketServer, WebSocket } from "ws";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;
  
  const server = http.createServer(app);
  
  // Set up native WebSocket server
  const wss = new WebSocketServer({ server });

  // Keep track of connected clients and their roles
  const clients = new Map<WebSocket, string>();

  const broadcastStats = () => {
    let speakers = 0;
    let listeners = 0;
    clients.forEach((role) => {
      if (role === "speaker") speakers++;
      if (role === "listener") listeners++;
    });

    const statsPayload = JSON.stringify({
      type: "stats",
      activeUsers: wss.clients.size,
      speakers,
      listeners
    });

    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(statsPayload);
      }
    });
  };

  wss.on("connection", (ws) => {
    console.log("WebSocket connected");
    clients.set(ws, "unknown");
    broadcastStats();

    ws.on("message", (message, isBinary) => {
      // If it's a binary message, broadcast it to all listeners
      if (isBinary) {
        wss.clients.forEach((client) => {
          if (client !== ws && client.readyState === WebSocket.OPEN && clients.get(client) === "listener") {
            client.send(message, { binary: true });
          }
        });
      } else {
        // Parse text message for signaling (JSON)
        try {
          const data = JSON.parse(message.toString());
          if (data.type === "join") {
            if (data.role === "speaker" || data.role === "listener") {
              clients.set(ws, data.role);
              console.log(`Socket joined as ${data.role}`);
              broadcastStats();
            }
          }
        } catch (e) {
          console.error("Failed to parse WebSocket message", e);
        }
      }
    });

    ws.on("close", () => {
      clients.delete(ws);
      console.log("WebSocket disconnected");
      broadcastStats();
    });
  });

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

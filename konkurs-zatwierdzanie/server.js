const http = require("http");
const path = require("path");
const express = require("express");
const { Server } = require("socket.io");

const config = require("./src/config");
const { ContestStore } = require("./src/store");
const sessionMiddleware = require("./src/middleware/session");
const { isValidAdminToken } = require("./src/middleware/adminAuth");
const createEntriesRouter = require("./src/routes/entries");
const createAdminRouter = require("./src/routes/admin");

function createApp(customConfig = {}) {
  const effectiveConfig = { ...config, ...customConfig };
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: false,
  });

  const store = new ContestStore();

  app.use(express.json());
  app.use(sessionMiddleware);

  // Udostępnienie sesji Expressa w warstwie Socket.io
  io.engine.use(sessionMiddleware);

  io.on("connection", (socket) => {
    const adminToken = socket.handshake.auth?.adminToken;
    if (isValidAdminToken(adminToken)) {
      socket.join("admin");
    }

    const sessionId = socket.request?.session?.id;
    if (sessionId) {
      socket.join(`session:${sessionId}`);
    }
  });

  app.use("/api/entries", createEntriesRouter(store, io));
  app.use("/api/admin", createAdminRouter(store, io));
  app.use(express.static(path.join(__dirname, "public")));

  // Obsługa błędów
  app.use((err, req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: "Wewnętrzny błąd serwera." });
  });

  return { app, server, io, store, config: effectiveConfig };
}

if (require.main === module) {
  const { server, config: effectiveConfig } = createApp();
  server.listen(effectiveConfig.PORT, () => {
    console.log(
      `Serwer konkursu działa pod adresem http://localhost:${effectiveConfig.PORT}`
    );
    console.log(
      `Panel administratora: http://localhost:${effectiveConfig.PORT}/admin.html`
    );
  });
}

module.exports = { createApp };

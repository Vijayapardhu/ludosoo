import { createServer, type Server } from "node:http";
import { parseServerEnv, type ServerEnv } from "@ludo/config";

/**
 * Minimal authoritative game server scaffold (Sprint 0.2).
 * Sprint 3 adds secure WebSockets, Firebase token verification, rooms, engine integration.
 * NOT gameplay yet. No secrets.
 */
export function buildServer(env: ServerEnv = parseServerEnv()): Server {
  const server = createServer((req, res) => {
    const url = req.url ?? "/";
    if (req.method === "GET" && (url === "/health" || url === "/healthz")) {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          status: "ok",
          service: "ludo-game-server",
          nodeEnv: env.nodeEnv,
        }),
      );
      return;
    }
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "not_found" }));
  });
  return server;
}

export function startServer(env: ServerEnv = parseServerEnv()): Server {
  const server = buildServer(env);
  server.listen(env.port, () => {
    // structured-ish startup log (Sprint 3.1 adds correlation ids + structured logging)
    console.log(
      JSON.stringify({
        msg: "game-server listening",
        port: env.port,
        nodeEnv: env.nodeEnv,
      }),
    );
  });
  return server;
}

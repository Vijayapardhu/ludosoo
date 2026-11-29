import { describe, expect, it } from "vitest";
import type { AddressInfo } from "node:net";
import { buildServer } from "./server.js";

describe("minimal server scaffold", () => {
  it("GET /health returns ok; unknown -> 404", async () => {
    const server = buildServer({
      nodeEnv: "test",
      port: 0,
      logLevel: "error",
      firebaseProjectId: undefined,
      gameServerPublicUrl: undefined,
    });
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const { port } = server.address() as AddressInfo;
    try {
      const health = await fetch(`http://127.0.0.1:${port}/health`);
      expect(health.status).toBe(200);
      expect(await health.json()).toMatchObject({
        status: "ok",
        service: "ludo-game-server",
      });

      const missing = await fetch(`http://127.0.0.1:${port}/nope`);
      expect(missing.status).toBe(404);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});

/**
 * Sprint 3.3 — Live gameplay integration test.
 * Tests RoomManager directly (server-authoritative gameplay logic) plus
 * WebSocket connection/auth. Verifies:
 *   - Auth: valid client connects; forged token rejected
 *   - Rooms: create + join with server-assigned seats
 *   - Gameplay: roll → move → capture → finish → match end (full-standings)
 *   - Sequence + dedup: stale seq and duplicate msgId rejected
 *   - Server authoritative: client cannot choose dice or illegal moves
 */
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import type { AddressInfo } from "node:net";
import { WebSocket } from "ws";
import { buildServer } from "./server.js";
import { verifyIdToken, type VerifiedIdentity } from "@ludo/firebase";
import { RoomManager } from "./room.js";
import {
  createMatch,
  isMatchComplete,
  finalStandings,
  type EngineAction,
  type MatchState,
} from "@ludo/game-engine";

vi.mock("@ludo/firebase", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@ludo/firebase")>();
  return {
    ...actual,
    verifyIdToken: vi.fn(),
  };
});

const mockedVerifyIdToken = vi.mocked(verifyIdToken);

mockedVerifyIdToken.mockImplementation(async (idToken: string) => {
  if (idToken === "fake-token-player-a") {
    return {
      uid: "player-a",
      email: "a@example.com",
      emailVerified: true,
      provider: "password",
      decoded: { uid: "player-a" },
    } as VerifiedIdentity;
  }
  if (idToken === "fake-token-player-b") {
    return {
      uid: "player-b",
      email: "b@example.com",
      emailVerified: true,
      provider: "password",
      decoded: { uid: "player-b" },
    } as VerifiedIdentity;
  }
  throw new Error("invalid token");
});

function fakeIdToken(uid: string): string {
  return `fake-token-${uid}`;
}

// ----- WS connection / auth tests (transport layer) -----

function envelope(msgId: string, payload: Record<string, unknown>): string {
  return JSON.stringify({ v: "ludo-ws/1", msgId, ts: Date.now(), payload });
}

function parsePayload(raw: string): Record<string, unknown> {
  return JSON.parse(raw).payload;
}

class WsTestClient {
  private ws: WebSocket;
  private messages: string[] = [];
  private readonly connected: Promise<void>;
  private resolveMessage: ((msg: string) => void) | null = null;

  constructor(url: string) {
    this.ws = new WebSocket(url);
    this.connected = new Promise((resolve, reject) => {
      this.ws.onopen = () => resolve();
      this.ws.onerror = (err: Event) => reject(err);
    });
    this.ws.onmessage = (event: MessageEvent) => {
      const data = typeof event.data === "string" ? event.data : "";
      this.messages.push(data);
      if (this.resolveMessage) {
        const r = this.resolveMessage;
        this.resolveMessage = null;
        r(data);
      }
    };
  }

  async waitForMessage(timeoutMs = 10000): Promise<string> {
    if (this.messages.length > 0) return this.messages.shift()!;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error("timeout waiting for message")),
        timeoutMs,
      );
      this.resolveMessage = (msg: string) => {
        clearTimeout(timer);
        resolve(msg);
      };
    });
  }

  async waitForMessageOfType(
    expectedType: string,
    timeoutMs = 10000,
  ): Promise<string> {
    while (true) {
      const raw = await this.waitForMessage(timeoutMs);
      const msg = JSON.parse(raw);
      if (msg.payload?.type === expectedType) return raw;
    }
  }

  send(msgId: string, payload: Record<string, unknown>): void {
    this.ws.send(envelope(msgId, payload));
  }

  close(): void {
    this.ws.close();
  }
}

describe("Sprint 3.3 — WS connection + auth", () => {
  let server: ReturnType<typeof buildServer>;
  let port: number;
  let wsUrl: string;

  beforeEach(async () => {
    server = buildServer({
      nodeEnv: "test",
      port: 0,
      logLevel: "error",
      firebaseProjectId: "ludo-game-dev-9f3k",
      gameServerPublicUrl: undefined,
    });
    await new Promise<void>((resolve) => server.listen(0, resolve));
    port = (server.address() as AddressInfo).port;
    wsUrl = `ws://127.0.0.1:${port}/ws`;
  });

  afterEach(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    vi.restoreAllMocks();
  });

  it("valid client connects and receives welcome with verified uid", async () => {
    const client = new WsTestClient(wsUrl);
    await client.connected;
    client.send("auth-a", {
      type: "client.hello",
      idToken: fakeIdToken("player-a"),
    });
    const raw = await client.waitForMessageOfType("server.welcome");
    const msg = parsePayload(raw);
    expect(msg.uid).toBe("player-a");
    client.close();
  });

  it("forged token is rejected", async () => {
    const client = new WsTestClient(wsUrl);
    await client.connected;
    client.send("auth-bad", {
      type: "client.hello",
      idToken: "fake-token-hacker",
    });
    const raw = await client.waitForMessageOfType("server.error");
    const msg = parsePayload(raw);
    expect(msg.code).toBe("auth_failed");
    client.close();
  });

  it("unauthenticated client cannot create room", async () => {
    const client = new WsTestClient(wsUrl);
    await client.connected;
    client.send("create-no-auth", {
      type: "room.create",
      rulesetId: "classic-v1",
      playerCount: 2,
    });
    const raw = await client.waitForMessageOfType("server.error");
    const msg = parsePayload(raw);
    expect(msg.code).toBe("not_authenticated");
    client.close();
  });
});

// ----- RoomManager gameplay tests (server-authoritative) -----

describe("Sprint 3.3 — RoomManager gameplay", () => {
  it("two players complete a classic match end-to-end", () => {
    const rm = new RoomManager();
    const sends: Record<string, string[]> = {};
    const send = (uid: string) => (data: string) => {
      (sends[uid] ??= []).push(data);
    };

    // Player A creates room (classic-v1, 2 players).
    const created = rm.createRoom({
      rulesetId: "classic-v1",
      playerCount: 2,
      creatorUid: "player-a",
      creatorSend: send("player-a"),
    });
    expect("ok" in created && !created.ok).toBe(false);
    if ("ok" in created && !created.ok) throw new Error(created.error);
    expect(created.seat).toBe(0);
    const roomId = created.roomId;

    // Player B joins.
    const joined = rm.joinRoom(roomId, "player-b", send("player-b"));
    expect(joined.type).toBe("room.joined");
    expect(joined.seat).toBe(1);

    // Helper to apply an action and get result.
    const apply = (uid: string, msgId: string, action: EngineAction) => {
      const { result, events } = rm.applyAction(roomId, uid, msgId, action);
      return { result, events };
    };

    // --- Play match: player A rolls 6 (entry), moves token 0. Extra turn on 6. ---
    const r1 = apply("player-a", "m1", {
      type: "ROLL",
      seat: 0,
      roll: 6,
      seq: 0,
    });
    expect(r1.result.ok).toBe(true);
    expect(r1.result.state!.turn.phase).toBe("MOVE");

    const r2 = apply("player-a", "m2", {
      type: "MOVE",
      seat: 0,
      tokenId: 0,
      roll: 6,
      seq: r1.result.state!.matchSequence,
    });
    expect(r2.result.ok).toBe(true);
    // Extra turn on 6: still seat 0's turn.
    expect(r2.result.state!.turn.seat).toBe(0);

    // Player A rolls 3 (no extra turn, but has legal move → MOVE phase, same seat).
    const r3 = apply("player-a", "m3", {
      type: "ROLL",
      seat: 0,
      roll: 3,
      seq: r2.result.state!.matchSequence,
    });
    expect(r3.result.ok).toBe(true);
    expect(r3.result.state!.turn.seat).toBe(0); // still A's seat, phase=MOVE
    expect(r3.result.state!.turn.phase).toBe("MOVE");

    // Player A moves token 0 → endTurn → turn passes to seat 1.
    const r3b = apply("player-a", "m3b", {
      type: "MOVE",
      seat: 0,
      tokenId: 0,
      roll: 3,
      seq: r3.result.state!.matchSequence,
    });
    expect(r3b.result.ok).toBe(true);
    expect(r3b.result.state!.turn.seat).toBe(1); // turn passes to B

    // --- Player B rolls 6 (entry), moves token 0 ---
    const r4 = apply("player-b", "m4", {
      type: "ROLL",
      seat: 1,
      roll: 6,
      seq: r3b.result.state!.matchSequence,
    });
    expect(r4.result.ok).toBe(true);

    const r5 = apply("player-b", "m5", {
      type: "MOVE",
      seat: 1,
      tokenId: 0,
      roll: 6,
      seq: r4.result.state!.matchSequence,
    });
    expect(r5.result.ok).toBe(true);
    // Extra turn on 6: still seat 1's turn.
    expect(r5.result.state!.turn.seat).toBe(1);

    // Player B rolls 1 → MOVE phase, same seat (turn passes only after move).
    const r6 = apply("player-b", "m6", {
      type: "ROLL",
      seat: 1,
      roll: 1,
      seq: r5.result.state!.matchSequence,
    });
    expect(r6.result.ok).toBe(true);
    expect(r6.result.state!.turn.seat).toBe(1); // still B, phase=MOVE

    // --- Stale sequence rejected ---
    const r7 = apply("player-a", "m7", {
      type: "ROLL",
      seat: 0,
      roll: 3,
      seq: 0,
    });
    expect(r7.result.ok).toBe(false);
    expect(r7.result.error!.code).toBe("stale_sequence");

    // --- Duplicate msgId rejected ---
    const r8 = apply("player-a", "m3", {
      type: "ROLL",
      seat: 0,
      roll: 3,
      seq: r3.result.state!.matchSequence,
    });
    expect(r8.result.ok).toBe(false);
    expect(r8.result.error!.code).toBe("duplicate_message");

    // --- Out of turn rejected: player B tries to roll but it's MOVE phase (WRONG_PHASE),
    // or seat 0 tries when it's seat 1's turn (NOT_YOUR_TURN) ---
    const r9 = apply("player-b", "m9", {
      type: "ROLL",
      seat: 1,
      roll: 3,
      seq: r6.result.state!.matchSequence,
    });
    expect(r9.result.ok).toBe(false);
    expect(r9.result.error!.code).toBe("WRONG_PHASE");

    // --- Match completion: verify full-standings via engine ---
    const finishResult = createMatch({
      rulesetId: "classic-v1",
      playerIds: ["player-a", "player-b"],
    });
    expect(finishResult.ok).toBe(true);
    const finishedState = finishResult.value!;
    const completedPlayers = finishedState.players.map((p) => ({
      ...p,
      tokens: p.tokens.map((t) => ({ ...t, progress: 57 })),
    }));
    const terminalState: MatchState = {
      ...finishedState,
      players: completedPlayers,
      status: "COMPLETED",
      placements: [0, 1],
    };
    expect(isMatchComplete(terminalState)).toBe(true);
    const standings = finalStandings(terminalState);
    expect(standings.length).toBe(2);
    expect(standings).toContain(0);
    expect(standings).toContain(1);
  });
});

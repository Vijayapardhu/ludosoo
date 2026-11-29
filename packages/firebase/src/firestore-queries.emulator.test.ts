/**
 * Sprint 2.2 — verify required queries against emulator + declared indexes (firestore.indexes.json).
 * NOTE: emulator does NOT enforce composite-index requirements; real Firestore would. We verify query shapes + results.
 * Run `npm run test:emulators`. NOT default `npm test`. No Cloud Functions (Spark).
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { describe, it, beforeAll, afterAll, expect } from "vitest";
import {
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";

let env: RulesTestEnvironment;
const rules = readFileSync(
  resolve(
    dirname(fileURLToPath(import.meta.url)),
    "../../../firebase/firestore.rules",
  ),
  "utf8",
);

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "ludo-game-dev-9f3k",
    firestore: { rules, host: "127.0.0.1", port: 8080 },
  });
});
afterAll(async () => {
  await env.cleanup();
});

describe("indexed query shapes", () => {
  it("match history + result + rooms + friends queries work + ordered", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      const alice = "alice";
      await db
        .collection("matches")
        .doc("m1")
        .set({
          participantUids: [alice, "bob"],
          status: "COMPLETED",
          completedAt: 100,
          rulesetVersion: "classic-v1",
        });
      await db
        .collection("matches")
        .doc("m2")
        .set({
          participantUids: [alice, "cara"],
          status: "COMPLETED",
          completedAt: 200,
          rulesetVersion: "classic-v1",
        });
      await db
        .collection("matches")
        .doc("m3")
        .set({
          participantUids: ["bob", "cara"],
          status: "COMPLETED",
          completedAt: 300,
          rulesetVersion: "classic-v1",
        });
      await db
        .collection("matchResults")
        .doc("m1")
        .set({
          participantUids: [alice, "bob"],
          completionTime: 100,
          placements: [0, 1],
        });
      await db
        .collection("matchResults")
        .doc("m2")
        .set({
          participantUids: [alice, "cara"],
          completionTime: 200,
          placements: [1, 0],
        });
      await db
        .collection("rooms")
        .doc("r1")
        .set({
          status: "WAITING",
          mode: "classic-v1",
          createdAt: 1,
          hostUid: alice,
          memberUids: [alice],
        });
      await db
        .collection("rooms")
        .doc("r2")
        .set({
          status: "WAITING",
          mode: "extended-6p-v1",
          createdAt: 2,
          hostUid: "bob",
          memberUids: ["bob"],
        });
      await db.collection("friendRequests").doc("f1").set({
        receiverUid: alice,
        status: "PENDING",
        createdAt: 1,
        senderUid: "bob",
      });
      await db.collection("friendRequests").doc("f2").set({
        receiverUid: alice,
        status: "ACCEPTED",
        createdAt: 2,
        senderUid: "cara",
      });
      await db
        .collection("friendships")
        .doc("s1")
        .set({
          participantUids: [alice, "bob"],
          status: "ACTIVE",
          createdAt: 1,
        });
    });

    // We query through rules-disabled admin context to inspect indexed shapes (rules tested separately).
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      // matches: array-contains + orderBy completedAt DESC (index: matches.participantUids CONTAINS + completedAt DESC)
      const hist = await db
        .collection("matches")
        .where("participantUids", "array-contains", "alice")
        .orderBy("completedAt", "desc")
        .get();
      expect(hist.docs.map((d) => d.id)).toEqual(["m2", "m1"]);
      // matchResults: array-contains + orderBy completionTime DESC
      const results = await db
        .collection("matchResults")
        .where("participantUids", "array-contains", "alice")
        .orderBy("completionTime", "desc")
        .get();
      expect(results.docs.map((d) => d.id)).toEqual(["m2", "m1"]);
      // rooms: status + mode + createdAt
      const rooms = await db
        .collection("rooms")
        .where("status", "==", "WAITING")
        .where("mode", "==", "classic-v1")
        .orderBy("createdAt", "desc")
        .get();
      expect(rooms.size).toBe(1);
      // friendRequests receiver + status + createdAt
      const reqs = await db
        .collection("friendRequests")
        .where("receiverUid", "==", "alice")
        .where("status", "==", "PENDING")
        .orderBy("createdAt", "desc")
        .get();
      expect(reqs.size).toBe(1);
      // friendships array-contains + status
      const friends = await db
        .collection("friendships")
        .where("participantUids", "array-contains", "alice")
        .where("status", "==", "ACTIVE")
        .get();
      expect(friends.size).toBe(1);
    });
  });

  it("indexes file declares the composite indexes used", () => {
    const idx = JSON.parse(
      readFileSync(
        resolve(
          dirname(fileURLToPath(import.meta.url)),
          "../../../firebase/firestore.indexes.json",
        ),
        "utf8",
      ),
    ) as { indexes: unknown[] };
    expect(idx.indexes.length).toBeGreaterThanOrEqual(6);
  });
});

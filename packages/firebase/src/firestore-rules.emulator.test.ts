/**
 * Firebase Firestore Security Rules emulator tests (Sprint 2.2). Run via `npm run test:emulators` (emulators:exec firestore).
 * NOT run by default `npm test`.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import { resolve } from "node:path";
import { describe, it, beforeAll, afterAll } from "vitest";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "ludo-game-dev-9f3k",
    firestore: {
      rules: readFileSync(
        resolve(
          dirname(fileURLToPath(import.meta.url)),
          "../../../firebase/firestore.rules",
        ),
        "utf8",
      ),
      host: "127.0.0.1",
      port: 8080,
    },
  });
});
afterAll(async () => {
  await env.cleanup();
});

const ALICE = "alice";
const BOB = "bob";
const authed = (uid: string) => env.authenticatedContext(uid).firestore();
const anon = () => env.unauthenticatedContext().firestore();

describe("firestore.rules deny-default + boundaries", () => {
  it("deny-by-default for unknown collections + unauthenticated", async () => {
    await assertFails(anon().collection("anything").doc("x").get());
    await assertFails(authed(ALICE).collection("anything").doc("x").get());
    await assertFails(
      authed(ALICE)
        .collection("matches")
        .doc("m1")
        .set({ participantUids: [ALICE] }),
    );
  });

  it("users: own read/create; cannot read other; cannot change uid/status; delete denied", async () => {
    const db = authed(ALICE);
    await assertSucceeds(
      db.collection("users").doc(ALICE).set({
        uid: ALICE,
        displayName: "Alice",
        avatarId: null,
        accountStatus: "ACTIVE",
        schemaVersion: 1,
        createdAt: null,
        lastSeenAt: null,
      }),
    );
    await assertSucceeds(db.collection("users").doc(ALICE).get());
    await assertSucceeds(
      db.collection("users").doc(ALICE).update({ displayName: "A" }),
    );
    await assertFails(
      db.collection("users").doc(ALICE).update({ accountStatus: "DISABLED" }),
    );
    await assertFails(db.collection("users").doc(ALICE).update({ uid: "x" }));
    await assertFails(db.collection("users").doc(ALICE).delete());
    await assertFails(authed(BOB).collection("users").doc(ALICE).get());
    await assertFails(
      authed(BOB).collection("users").doc(BOB).set({
        uid: ALICE,
        displayName: "x",
        accountStatus: "ACTIVE",
        schemaVersion: 1,
      }),
    ); // can't create as another uid
  });

  it("matches/results/snapshots: member read; NO client write (authoritative)", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx
        .firestore()
        .collection("matches")
        .doc("m1")
        .set({
          participantUids: [ALICE, BOB],
          status: "IN_PROGRESS",
          rulesetVersion: "classic-v1",
        });
      await ctx
        .firestore()
        .collection("matchResults")
        .doc("m1")
        .set({
          participantUids: [ALICE, BOB],
          placements: [0, 1],
          resultVersion: 1,
        });
    });
    await assertSucceeds(authed(ALICE).collection("matches").doc("m1").get());
    await assertSucceeds(authed(BOB).collection("matches").doc("m1").get());
    await assertFails(authed("eve").collection("matches").doc("m1").get()); // non-member
    await assertFails(
      authed(ALICE)
        .collection("matches")
        .doc("m1")
        .update({ status: "COMPLETED" }),
    ); // no client write
    await assertFails(
      authed(ALICE)
        .collection("matchResults")
        .doc("m1")
        .update({ placements: [0, 1] }),
    ); // no client write results
    await assertFails(
      authed(ALICE)
        .collection("matchResults")
        .doc("m1")
        .set({ participantUids: [ALICE], placements: [0] }),
    );
    await assertFails(
      authed(ALICE)
        .collection("matchSnapshots")
        .doc("m1")
        .collection("snapshots")
        .doc("s1")
        .set({}),
    );
  });

  it("rooms: member read; no client write; no secret credentials", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx
        .firestore()
        .collection("rooms")
        .doc("r1")
        .set({
          hostUid: ALICE,
          memberUids: [ALICE, BOB],
          mode: "classic-v1",
          status: "WAITING",
        });
    });
    await assertSucceeds(authed(BOB).collection("rooms").doc("r1").get());
    await assertFails(authed("eve").collection("rooms").doc("r1").get());
    await assertFails(
      authed(ALICE)
        .collection("rooms")
        .doc("r1")
        .update({ status: "IN_PROGRESS" }),
    ); // server only
  });

  it("friends: participants read; clients cannot write or enumerate codes", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx
        .firestore()
        .collection("friendships")
        .doc([ALICE, BOB].sort().join("_"))
        .set({ members: [ALICE, BOB] });
      await ctx
        .firestore()
        .collection("friendRequests")
        .doc(`${ALICE}_${BOB}`)
        .set({ fromUid: ALICE, toUid: BOB, status: "PENDING" });
      await ctx
        .firestore()
        .collection("friendCodes")
        .doc("ABC234")
        .set({ uid: ALICE });
    });

    const relationshipId = [ALICE, BOB].sort().join("_");
    await assertSucceeds(
      authed(ALICE).collection("friendships").doc(relationshipId).get(),
    );
    await assertFails(
      authed("eve").collection("friendships").doc(relationshipId).get(),
    );
    await assertFails(
      authed(ALICE)
        .collection("friendships")
        .doc("alice_eve")
        .set({ members: [ALICE, "eve"] }),
    ); // server only
    await assertSucceeds(
      authed(BOB).collection("friendRequests").doc(`${ALICE}_${BOB}`).get(),
    );
    await assertFails(
      authed(ALICE)
        .collection("friendRequests")
        .doc(`${ALICE}_${BOB}`)
        .set({ fromUid: ALICE, toUid: BOB, status: "PENDING" }),
    ); // requests are server-trusted
    await assertFails(
      authed(ALICE).collection("friendCodes").doc("ABC234").get(),
    );
    await assertFails(
      authed(ALICE).collection("friendCodes").doc("XYZ234").set({ uid: ALICE }),
    );
  });
});

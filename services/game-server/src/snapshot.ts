/**
 * Sprint 6.2 — Match snapshots for crash recovery (trusted server writes only).
 * Firebase Admin SDK bypasses Security Rules; app logic enforces validity.
 * Snapshots stored in matchSnapshots/{matchId} — server-only, deny-default rules.
 */
import { getAdminFirestore } from "@ludo/firebase";
import type { MatchState } from "@ludo/game-engine";
import type { Firestore } from "firebase-admin/firestore";

export interface MatchSnapshotDoc {
  readonly roomId: string;
  readonly rulesetId: string;
  readonly rulesetVersion: string;
  readonly playerCount: number;
  readonly matchState: MatchState; // serialized full state
  readonly matchSequence: number;
  readonly savedAt: number; // ms epoch
  readonly snapshotVersion: string;
}

export class MatchSnapshots {
  private get db(): Firestore {
    return getAdminFirestore();
  }

  /** Save a match snapshot. Overwrites previous snapshot for the same roomId. */
  async saveSnapshot(
    roomId: string,
    state: MatchState,
    matchSequence: number,
  ): Promise<void> {
    const db = this.db;
    const ref = db.collection("matchSnapshots").doc(roomId);
    const doc: MatchSnapshotDoc = {
      roomId,
      rulesetId: state.rulesetId,
      rulesetVersion: state.rulesetVersion,
      playerCount: state.playerCount,
      matchState: state,
      matchSequence,
      savedAt: Date.now(),
      snapshotVersion: "1",
    };
    await ref.set(doc);
  }

  /** Load the latest snapshot for a room. Returns null if none exists. */
  async loadSnapshot(roomId: string): Promise<MatchSnapshotDoc | null> {
    const db = this.db;
    const ref = db.collection("matchSnapshots").doc(roomId);
    const snap = await ref.get();
    if (!snap.exists) return null;
    return snap.data() as MatchSnapshotDoc;
  }
}

export const matchSnapshots = new MatchSnapshots();

/**
 * Sprint 6.1 — Firestore result persistence (trusted server writes only).
 * Firebase Admin SDK bypasses Security Rules; app logic enforces validity.
 * No client can write authoritative match results (deny-default rules).
 */
import { getAdminFirestore } from "@ludo/firebase";
import type { Firestore } from "firebase-admin/firestore";

export interface MatchResultDoc {
  readonly matchId: string;
  readonly rulesetId: string;
  readonly rulesetVersion: string;
  readonly playerCount: number;
  readonly placements: readonly number[]; // seats in finish order (full-standings)
  readonly completedAt: number; // ms epoch
  readonly resultVersion: string;
  readonly participantUids: readonly string[];
  readonly idempotencyKey: string;
}

/** Idempotency key: matchId + rulesetVersion + resultVersion. */
export function makeIdempotencyKey(
  matchId: string,
  rulesetVersion: string,
  resultVersion: string,
): string {
  return `${matchId}:${rulesetVersion}:${resultVersion}`;
}

export class FirestoreResults {
  private get db(): Firestore {
    return getAdminFirestore();
  }

  /** Write match result exactly once (idempotent by document ID). Returns true if written, false if duplicate. */
  async persistMatchResult(
    matchId: string,
    rulesetId: string,
    rulesetVersion: string,
    playerCount: number,
    placements: readonly number[],
    participantUids: readonly string[],
    completedAt: number,
  ): Promise<boolean> {
    const db = this.db;
    const idempotencyKey = makeIdempotencyKey(matchId, rulesetVersion, "1");

    const matchRef = db.collection("matches").doc(matchId);
    const resultRef = db.collection("matchResults").doc(matchId);

    // Use a transaction for idempotent write: if doc exists, skip.
    const written = await db.runTransaction(async (tx) => {
      const existing = await tx.get(resultRef);
      if (existing.exists) return false;

      const resultData: MatchResultDoc = {
        matchId,
        rulesetId,
        rulesetVersion,
        playerCount,
        placements,
        completedAt,
        resultVersion: "1",
        participantUids,
        idempotencyKey,
      };

      // Write match doc (authoritative match record).
      tx.set(matchRef, resultData, { merge: true });
      // Write matchResult doc (idempotent — document ID prevents duplicates).
      tx.set(resultRef, resultData);

      return true;
    });

    return written;
  }

  /**
   * Append match to user's match history subcollection (one doc per participant).
   * `forfeited` marks a leaver's row: they finish last and the row counts as a loss.
   */
  async recordMatchHistory(
    matchId: string,
    uid: string,
    seat: number,
    placement: number,
    completedAt: number,
    forfeited = false,
  ): Promise<void> {
    const db = this.db;
    const historyRef = db
      .collection("users")
      .doc(uid)
      .collection("matchHistory")
      .doc(matchId);

    await historyRef.set({
      matchId,
      seat,
      placement,
      completedAt,
      forfeited,
    });
  }
}

export const firestoreResults = new FirestoreResults();

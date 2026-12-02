/**
 * Player profile statistics — trusted server read of the authoritative match
 * history written on match completion (Firestore Admin SDK, rules bypassed).
 * Counts are exact: totals use Firestore count() aggregates, streaks read the
 * most recent page of completed matches.
 */
import { getAdminFirestore } from "@ludo/firebase";

export interface PlayerStats {
  /** Completed matches this player took part in. */
  readonly gamesPlayed: number;
  readonly wins: number;
  readonly losses: number;
  /** 0–100, integer. */
  readonly winRate: number;
  /** Best (lowest) finishing place ever, null when no match has finished. */
  readonly bestPlacement: number | null;
  /** Consecutive wins counting back from the latest finished match. */
  readonly currentStreak: number;
  readonly bestStreak: number;
  /** Accepted friends. */
  readonly friends: number;
  /** ms epoch of the most recent finished match, null when none. */
  readonly lastPlayedAt: number | null;
}

export const EMPTY_STATS: PlayerStats = {
  gamesPlayed: 0,
  wins: 0,
  losses: 0,
  winRate: 0,
  bestPlacement: null,
  currentStreak: 0,
  bestStreak: 0,
  friends: 0,
  lastPlayedAt: null,
};

/** How many recent matches are inspected for streaks and best placement. */
const RECENT_LIMIT = 200;

/**
 * Aggregate one player's stats. Never throws: an unavailable backend returns
 * zeroed counters so the profile screen always renders real (if empty) values.
 */
export async function getPlayerStats(uid: string): Promise<PlayerStats> {
  try {
    const db = getAdminFirestore();
    const history = db.collection("users").doc(uid).collection("matchHistory");

    const [playedSnap, wonSnap, friendsSnap, recentSnap] = await Promise.all([
      history.count().get(),
      history.where("placement", "==", 1).count().get(),
      db.collection("users").doc(uid).collection("friends").count().get(),
      history.orderBy("completedAt", "desc").limit(RECENT_LIMIT).get(),
    ]);

    const gamesPlayed = playedSnap.data().count;
    const wins = wonSnap.data().count;

    let currentStreak = 0;
    let streakOpen = true;
    let bestStreak = 0;
    let running = 0;
    let bestPlacement: number | null = null;
    let lastPlayedAt: number | null = null;

    recentSnap.forEach((doc) => {
      const data = doc.data() as { placement?: unknown; completedAt?: unknown };
      const placement = Number(data.placement);
      const completedAt = Number(data.completedAt);
      if (lastPlayedAt === null && Number.isFinite(completedAt))
        lastPlayedAt = completedAt;
      if (!Number.isFinite(placement)) return;
      if (bestPlacement === null || placement < bestPlacement)
        bestPlacement = placement;
      if (placement === 1) {
        running += 1;
        if (running > bestStreak) bestStreak = running;
        if (streakOpen) currentStreak += 1;
      } else {
        running = 0;
        streakOpen = false;
      }
    });

    return {
      gamesPlayed,
      wins,
      losses: Math.max(0, gamesPlayed - wins),
      winRate: gamesPlayed === 0 ? 0 : Math.round((wins / gamesPlayed) * 100),
      bestPlacement,
      currentStreak,
      bestStreak,
      friends: friendsSnap.data().count,
      lastPlayedAt,
    };
  } catch {
    return EMPTY_STATS;
  }
}

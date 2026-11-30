/**
 * Sprint 6.2 — Server crash recovery from match snapshots.
 * On startup, loads snapshots from Firestore and rebuilds in-memory rooms.
 * Turn timers are NOT restored (in-memory only); they restart on next action.
 * Member send functions are NOT restored — clients re-register on reconnect.
 */
import { RoomManager } from "./room.js";
import { matchSnapshots } from "./snapshot.js";

/** Recover a single room from a Firestore snapshot. */
export async function recoverRoom(
  roomManager: RoomManager,
  roomId: string,
): Promise<{ ok: true; roomId: string } | { ok: false; error: string }> {
  const snap = await matchSnapshots.loadSnapshot(roomId);
  if (!snap) return { ok: false, error: "snapshot_not_found" };

  const restored = roomManager.restoreRoom(snap.roomId, snap.matchState);
  if (!restored) return { ok: false, error: "restore_failed" };

  return { ok: true, roomId: snap.roomId };
}

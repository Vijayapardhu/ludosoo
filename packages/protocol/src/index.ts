/**
 * @ludo/protocol — shared client/server message schemas + versioning (Sprint 3 fills this in).
 * Sprint 0.2 scaffold. Strict types; protocol-versioned. No transport here.
 */
export const PROTOCOL_PACKAGE = "@ludo/protocol" as const;
export const PROTOCOL_VERSION = "0.0.0" as const;

/** Wire protocol version string; bumped on breaking changes. Placeholder for Sprint 3.1. */
export const WIRE_PROTOCOL_VERSION = "ludo-ws/0" as const;

import { describe, expect, it } from "vitest";
import { PROTOCOL_PACKAGE, WIRE_PROTOCOL_VERSION } from "./index.js";

describe("protocol scaffold", () => {
  it("exposes package + wire version", () => {
    expect(PROTOCOL_PACKAGE).toBe("@ludo/protocol");
    expect(WIRE_PROTOCOL_VERSION).toBe("ludo-ws/0");
  });
});

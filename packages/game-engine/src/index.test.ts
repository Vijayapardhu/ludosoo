import { describe, expect, it } from "vitest";
import { ENGINE_PACKAGE } from "./index.js";

describe("game-engine package", () => {
  it("package identity", () => {
    expect(ENGINE_PACKAGE).toBe("@ludo/game-engine");
  });
});

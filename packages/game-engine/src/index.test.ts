import { describe, expect, it } from "vitest";
import { ENGINE_PACKAGE, ENGINE_VERSION, isEngineScaffolded } from "./index.js";

describe("game-engine scaffold (Sprint 0.2)", () => {
  it("package identity", () => {
    expect(ENGINE_PACKAGE).toBe("@ludo/game-engine");
    expect(ENGINE_VERSION).toBe("0.0.0");
  });

  it("trivial green test — scaffold builds and runs", () => {
    expect(isEngineScaffolded()).toBe(true);
    expect(1 + 1).toBe(2);
  });
});

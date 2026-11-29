import { describe, expect, it } from "vitest";
import { FIREBASE_PACKAGE } from "./index.js";

describe("firebase scaffold", () => {
  it("package marker", () => {
    expect(FIREBASE_PACKAGE).toBe("@ludo/firebase");
  });
});

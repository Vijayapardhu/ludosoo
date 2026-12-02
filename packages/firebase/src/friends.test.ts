/**
 * Friend code helpers: normalization + generation are pure and must stay
 * deterministic-testable (no Firestore access here).
 */
import { describe, expect, it } from "vitest";
import {
  FRIEND_CODE_ALPHABET,
  FRIEND_CODE_LENGTH,
  generateFriendCode,
  normalizeFriendCode,
} from "./friends.js";

describe("friend codes", () => {
  it("normalizes case, spaces and dashes", () => {
    expect(normalizeFriendCode(" abc234 ")).toBe("ABC234");
    expect(normalizeFriendCode("abc-234")).toBe("ABC234");
    expect(normalizeFriendCode("a b c 2 3 4")).toBe("ABC234");
  });

  it("rejects wrong length, excluded glyphs and non-strings", () => {
    expect(normalizeFriendCode("ABC23")).toBeNull();
    expect(normalizeFriendCode("ABC2345")).toBeNull();
    expect(normalizeFriendCode("ABC1O4")).toBeNull(); // 1 and O are not in the alphabet
    expect(normalizeFriendCode(undefined)).toBeNull();
    expect(normalizeFriendCode(123456)).toBeNull();
    expect(normalizeFriendCode("!!!!!")).toBeNull();
  });

  it("generates codes from the unambiguous alphabet only", () => {
    for (let i = 0; i < 50; i += 1) {
      const code = generateFriendCode();
      expect(code).toHaveLength(FRIEND_CODE_LENGTH);
      for (const char of code) {
        expect(FRIEND_CODE_ALPHABET).toContain(char);
      }
      expect(normalizeFriendCode(code)).toBe(code);
    }
  });

  it("is deterministic with an injected random source", () => {
    const code = generateFriendCode(() => 0);
    expect(code).toBe(FRIEND_CODE_ALPHABET[0].repeat(FRIEND_CODE_LENGTH));
  });
});

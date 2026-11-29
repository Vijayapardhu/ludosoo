import { describe, expect, it } from "vitest";
import { EnvValidationError, envInt, parseServerEnv } from "./index.js";

describe("env validation", () => {
  it("defaults", () => {
    const e = parseServerEnv({});
    expect(e.nodeEnv).toBe("development");
    expect(e.port).toBe(3000);
    expect(e.logLevel).toBe("info");
    expect(e.firebaseProjectId).toBeUndefined();
  });

  it("parses valid values", () => {
    const e = parseServerEnv({
      NODE_ENV: "production",
      PORT: "8080",
      LOG_LEVEL: "warn",
      FIREBASE_PROJECT_ID: "x",
    });
    expect(e.nodeEnv).toBe("production");
    expect(e.port).toBe(8080);
    expect(e.firebaseProjectId).toBe("x");
  });

  it("rejects invalid NODE_ENV / LOG_LEVEL / PORT", () => {
    expect(() => parseServerEnv({ NODE_ENV: "nope" })).toThrow(
      EnvValidationError,
    );
    expect(() => parseServerEnv({ LOG_LEVEL: "nope" })).toThrow(
      EnvValidationError,
    );
    expect(() => parseServerEnv({ PORT: "abc" })).toThrow(EnvValidationError);
    expect(() => parseServerEnv({ PORT: "99999" })).toThrow(EnvValidationError);
    expect(() => envInt("1.5", 0, "X")).toThrow(EnvValidationError);
  });
});

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // emulator tests require Firebase Emulator Suite; run via `npm run test:emulators`, excluded from default `vitest run`
    exclude: ["**/node_modules/**", "**/dist/**", "**/*.emulator.test.ts"],
  },
});

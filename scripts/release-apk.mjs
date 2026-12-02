#!/usr/bin/env node
/**
 * One-command Android release: bump, build, mirror, publish, announce.
 *
 *   node scripts/release-apk.mjs 1.0.1 "Faster dice, fixed home lane."
 *
 * Steps
 *  1. bump `version` / `versionCode` in apps/mobile/app.json
 *  2. sync mobile source into the Android build clone (default C:\\ludo) and
 *     export the embedded JS bundle
 *  3. gradlew app:assembleDebug (arm64-v8a + x86_64)
 *  4. copy the APK to the game server's /var/www/ludo/downloads (mirror)
 *  5. create a GitHub release v<version> with the APK attached (canonical URL)
 *  6. publish Firestore appConfig/latest + FCM `updates` broadcast
 *
 * Requires: gh (authenticated), scp, the VM ssh key, and
 * GOOGLE_APPLICATION_CREDENTIALS for step 6.
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";

const [version, ...noteParts] = process.argv.slice(2);
const notes = noteParts.join(" ").trim();
if (!version || !/^\d+\.\d+\.\d+$/.test(version)) {
  console.error("usage: node scripts/release-apk.mjs <x.y.z> [release notes]");
  process.exit(1);
}

const repo = resolve(new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
const appJsonPath = join(repo, "apps/mobile/app.json");
const clone = process.env.LUDO_BUILD_CLONE || "C:\\ludo";
const vm = process.env.LUDO_VM || "ubuntu@129.225.71.179";
const key = process.env.LUDO_SSH_KEY || "C:\\Users\\PARDHU\\Downloads\\foodiehub.key";
const repoSlug = process.env.LUDO_GH_REPO || "Vijayapardhu/ludosoo";
const mirrorBase = process.env.LUDO_MIRROR_BASE || "https://api.ludo.vijayapardhu.tech/downloads";

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: "inherit", shell: process.platform === "win32", ...options });
  if (result.status !== 0) {
    console.error(`step failed: ${command} ${args.join(" ")}`);
    process.exit(result.status ?? 1);
  }
  return result;
}

/** Bump app.json and return the new versionCode. */
function bump() {
  const app = JSON.parse(readFileSync(appJsonPath, "utf8"));
  app.expo.version = version;
  app.expo.android = app.expo.android ?? {};
  const nextCode = (Number(app.expo.android.versionCode) || 0) + 1;
  app.expo.android.versionCode = nextCode;
  writeFileSync(appJsonPath, JSON.stringify(app, null, 2) + "\n");
  console.log(`version ${version} (versionCode ${nextCode})`);
  return nextCode;
}

const versionCode = bump();

// 2. sync + bundle
const mobileSrc = join(repo, "apps/mobile/src");
const cloneSrc = join(clone, "apps/mobile/src");
run("robocopy", [mobileSrc, cloneSrc, "/E", "/NFL", "/NDL", "/NJH", "/NJS", "/NP"], {
  stdio: "inherit",
});
copyFileSync(join(repo, "apps/mobile/App.tsx"), join(clone, "apps/mobile/App.tsx"));
const bundleOut = join(clone, "apps/mobile/android/app/src/main/assets/index.android.bundle");
run("npx", [
  "expo",
  "export:embed",
  "--platform",
  "android",
  "--dev",
  "false",
  "--entry-file",
  "index.ts",
  "--bundle-output",
  bundleOut,
  "--assets-dest",
  join(clone, "apps/mobile/android/app/src/main/assets"),
], { cwd: join(clone, "apps/mobile") });

// 3. build
run("gradlew.bat", ["app:assembleDebug", "-PreactNativeArchitectures=arm64-v8a,x86_64"], {
  cwd: join(clone, "apps/mobile/android"),
});
const apk = join(clone, "apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk");
if (!existsSync(apk)) {
  console.error(`APK missing: ${apk}`);
  process.exit(1);
}
const sha256 = createHash("sha256").update(readFileSync(apk)).digest("hex");
const apkName = `ludosoo-${version}.apk`;
const mirrorUrl = `${mirrorBase}/${apkName}`;
console.log(`apk ${apk} sha256 ${sha256}`);

// 4. mirror on the VM
run("scp", ["-i", key, "-o", "StrictHostKeyChecking=no", apk, `${vm}:/tmp/${apkName}`]);
run("ssh", ["-i", key, "-o", "StrictHostKeyChecking=no", vm, `sudo install -m 644 /tmp/${apkName} /var/www/ludo/downloads/${apkName}`]);

// 5. canonical GitHub release
const tag = `v${version}`;
run("gh", ["release", "create", tag, apk, "--repo", repoSlug, "--title", `LudoSoo ${version}`, "--notes", notes || `LudoSoo ${version}`]);
const url = `https://github.com/${repoSlug}/releases/download/${tag}/${apkName}`;

// 6. publish + announce
run("node", [join(repo, "scripts/publish-update.mjs"), version, String(versionCode), "--url", url, "--mirror", mirrorUrl, "--notes", notes || `LudoSoo ${version}`, "--apk", apk], {
  cwd: repo,
});

console.log(JSON.stringify({ msg: "released", version, versionCode, url, mirrorUrl, sha256 }));
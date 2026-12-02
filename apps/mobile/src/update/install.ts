/**
 * In-app update: download the published APK and hand it to the Android package
 * installer.
 *
 * The APK is written to the app cache and shared through expo-file-system's
 * content URI (FileProvider), so no storage permission is needed. Android then
 * prompts the user to allow installing unknown apps for LudoSoo the first time.
 */
import { File, Paths } from "expo-file-system";
import * as IntentLauncher from "expo-intent-launcher";
import type { AppUpdateView } from "../ws/GameSession";

const VIEW = "android.intent.action.VIEW";
const APK_TYPE = "application/vnd.android.package-archive";
const FLAG_GRANT_READ_URI_PERMISSION = 0x00000001;
const FLAG_ACTIVITY_NEW_TASK = 0x10000000;

/** True when `update` is newer than the installed build. */
export function isNewerBuild(
  update: AppUpdateView | null,
  installedVersionCode: number,
): boolean {
  return !!update && update.versionCode > installedVersionCode;
}

/** Download the APK (canonical host first, mirror second) and start install. */
export async function downloadAndInstall(update: AppUpdateView): Promise<void> {
  const urls = [update.url, update.mirrorUrl].filter(
    (url): url is string => !!url,
  );
  if (urls.length === 0) throw new Error("update has no download url");

  let lastError: unknown = null;
  for (const url of urls) {
    const apk = new File(Paths.cache, `ludosoo-${update.version}.apk`);
    try {
      if (apk.exists) apk.delete();
      const out = await File.downloadFileAsync(url, apk);
      if (!out.exists || out.size < 1024) {
        throw new Error("downloaded file is missing or too small");
      }
      await IntentLauncher.startActivityAsync(VIEW, {
        data: out.contentUri,
        type: APK_TYPE,
        flags: FLAG_GRANT_READ_URI_PERMISSION | FLAG_ACTIVITY_NEW_TASK,
      });
      return;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("download failed");
}

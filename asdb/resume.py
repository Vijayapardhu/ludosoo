import subprocess
import sys
import time

TMP = r"C:\Users\PARDHU\AppData\Local\Temp\opencode"


def sh(*args):
    return subprocess.run(["adb", *args], capture_output=True, text=True).stdout


def tap(x, y, wait=1.0):
    sh("shell", "input", "tap", str(x), str(y))
    time.sleep(wait)


def shot(name):
    with open(f"{TMP}\\{name}.png", "wb") as fh:
        fh.write(subprocess.run(["adb", "exec-out", "screencap", "-p"], capture_output=True).stdout)


def launch_resume(name="game"):
    print("launch")
    sh("shell", "am", "force-stop", "com.mvp.ludosoo")
    time.sleep(1)
    sh("shell", "monkey", "-p", "com.mvp.ludosoo", "-c", "android.intent.category.LAUNCHER", "1")
    time.sleep(22)
    tap(585, 1506, 1)
    sh("shell", "input", "text", "Tester")
    time.sleep(1)
    sh("shell", "input", "keyevent", "4")
    time.sleep(1)
    tap(585, 2327, 5)
    tap(864, 1727, 4)
    tap(585, 2397, 4)
    tap(500, 1520, 6)
    shot(name)
    print("shot", name)


if __name__ == "__main__":
    launch_resume(sys.argv[1] if len(sys.argv) > 1 else "game")
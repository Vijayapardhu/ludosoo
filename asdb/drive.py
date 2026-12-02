import re
import subprocess
import sys

TMP = r"C:\Users\PARDHU\AppData\Local\Temp\opencode"


def sh(args):
    return subprocess.run(args, capture_output=True, text=True).stdout


def dump(name):
    sh(["adb", "shell", "uiautomator", "dump", f"/sdcard/{name}.xml"])
    sh(["adb", "pull", f"/sdcard/{name}.xml", f"{TMP}\\{name}.xml"])
    try:
        return open(f"{TMP}\\{name}.xml", encoding="utf-8").read()
    except FileNotFoundError:
        return ""


def nodes(xml):
    out = []
    for m in re.finditer(r"<node[^>]*>", xml):
        node = m.group(0)

        def attr(a):
            hit = re.search(a + r'="([^"]*)"', node)
            return hit.group(1) if hit else ""

        out.append(
            (
                attr("text"),
                attr("content-desc"),
                attr("bounds"),
                attr("clickable"),
            )
        )
    return out


def status(xml):
    for text, desc, bounds, _ in nodes(xml):
        if "turn" in text or "turn" in desc or "Captured" in text:
            print("STATUS:", text, "|", desc, "|", bounds)
    for text, desc, bounds, clickable in nodes(xml):
        if "token" in desc:
            print("TOKEN:", desc, bounds)


def tap(x, y, wait=3.0):
    sh(["adb", "shell", "input", "tap", str(x), str(y)])
    import time

    time.sleep(wait)


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "status":
        print(status(dump(sys.argv[2] if len(sys.argv) > 2 else "st")))
    elif cmd == "tap":
        tap(int(sys.argv[2]), int(sys.argv[3]))
        print(status(dump("st")))
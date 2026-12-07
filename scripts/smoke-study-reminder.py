"""Run after the Android launch smoke. Verify a real local alert while backgrounded."""
import re
import subprocess
import time
import xml.etree.ElementTree as ET

PACKAGE = "com.studyo.app"

def adb(*args):
    return subprocess.check_output(["adb", *args], text=True, errors="replace")

def find_text(label, prefix=False):
    for _ in range(5):
        try:
            adb("shell", "uiautomator", "dump", "/sdcard/studyo-reminder-test.xml")
            raw = adb("exec-out", "cat", "/sdcard/studyo-reminder-test.xml")
            root = ET.fromstring(raw)
            for node in root.iter("node"):
                values = [node.get("text", ""), node.get("content-desc", "")]
                if any(value.startswith(label) if prefix else value == label for value in values):
                    return node
        except (subprocess.CalledProcessError, ET.ParseError):
            pass
        time.sleep(1)
    raise RuntimeError(f"Could not find UI label {label!r}")

def tap(label):
    node = find_text(label)
    left, top, right, bottom = map(int, re.findall(r"\d+", node.get("bounds", "")))
    adb("shell", "input", "tap", str((left + right) // 2), str((top + bottom) // 2))

tap("Study reminders")
tap("Send test reminder")
find_text("Test scheduled.", prefix=True)
adb("shell", "input", "keyevent", "KEYCODE_HOME")
for _ in range(22):
    active = adb("shell", "cmd", "notification", "list")
    info = adb("shell", "dumpsys", "notification", "--noredact")
    if PACKAGE in active and "Studyo reminder check" in info and "Background reminder delivered" in info:
        print("Verified active Studyo reminder notification after pressing Home.")
        break
    time.sleep(2)
else:
    raise RuntimeError("No active Studyo test reminder reached the notification shade.")

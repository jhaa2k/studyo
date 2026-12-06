#!/usr/bin/env bash
set -euo pipefail
apk=${1:?Usage: smoke-android.sh <apk>}
adb install -r "$apk"
adb logcat -c
adb shell am start -W -n com.studyo.app/.MainActivity | tee /tmp/studyo-am-start.txt
grep -F 'Status: ok' /tmp/studyo-am-start.txt
for attempt in {1..10}; do
  sleep 2
  adb shell uiautomator dump /sdcard/studyo-window.xml >/dev/null 2>&1 || continue
  adb exec-out cat /sdcard/studyo-window.xml > /tmp/studyo-window.xml
  if grep -Eq "Today('|&apos;|&#39;)s progress" /tmp/studyo-window.xml &&
     grep -Fq 'text="Focus"' /tmp/studyo-window.xml; then
    adb shell pidof com.studyo.app
    adb logcat -d -b crash > /tmp/studyo-crashes.txt
    if grep -F 'Process: com.studyo.app' /tmp/studyo-crashes.txt; then
      cat /tmp/studyo-crashes.txt
      exit 1
    fi
    echo 'Studyo Today screen loaded on Android 11 without Metro.'
    exit 0
  fi
done
cat /tmp/studyo-window.xml 2>/dev/null || true
adb logcat -d -b crash
exit 1

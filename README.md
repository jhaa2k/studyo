# Studyo

An offline planner for study sessions, revision, exams, assignments, and notes. Built with Expo (React Native) + TypeScript, fully offline.

## Features
- **Today**: compact progress and next-task cards, unfinished tasks from previous days, expandable future schedule, exam/deadline countdowns, and quick add (tasks with exact-time alarms). Tap the pencil to edit a task, move it to today or tomorrow, or change its reminder
- **Focus**: Pomodoro / Deep Work / Break / custom timer (timestamp-based, survives app switches), ambient sounds, session log
- **Notes & Assets**: colour-coded sticky notes, quick-copy links, formula scratchpad
- **Habits & Stats**: habit streaks with daily reminders, weekly focus-hours chart, settings (theme, notifications, daily goal)
- Notes-inspired pastel cards with a muted dark mode, haptics, and device-scheduled reminders

## Run it
```bash
npm install
pip install numpy && python scripts/generate-sounds.py   # creates assets/sounds/*.wav
npx expo start
```
Scan the QR code with Expo Go. For the most reliable alarms and background audio, use a dev build: `npx expo run:android`.

## Planner tests

```bash
node --test tests/planner.test.mjs  # Node 22.18+; no npm install needed for these tests
```

## Stack
Expo SDK 57 · Expo Router · AsyncStorage · expo-notifications · expo-audio · expo-haptics · expo-clipboard · react-native-svg

## License
MIT

## Android APK from GitHub Actions

Open **Actions → Studyo Android APK → latest successful run → studyo-android-apk**.
Extract the ZIP and open `studyo-test.apk` on the phone. The bundle includes
the app and its audio files; it does not require Expo Go or a Metro server.

The workflow checks TypeScript and planner tests, builds for ARM64 phones and
x86-64 emulators, verifies the APK and its SHA-256, and checks Today and a scheduled reminder posted while the app is in the background
on an Android 11 emulator. The Gradle release variant is signed with
Expo's test key. Do not use it as a Play Store release; an existing build signed
with a different key cannot be updated by this APK.

To build locally, use JDK 21 and the Android command-line tools. Expo SDK 57 and Prebuild pin
the published Android SDK 36 and Build Tools 36.0.0 for both local and CI builds.
This does not change the app's minimum Android version.

```bash
npm ci
python -m pip install numpy==2.3.5
npm run sounds
sdkmanager --install 'platforms;android-36' 'build-tools;36.0.0' 'ndk;27.1.12297006' 'cmake;3.22.1'
npx --no-install expo prebuild --platform android --no-install
cd android
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64
```

The APK is at `android/app/build/outputs/apk/release/app-release.apk` (relative to
the repository root).

### Check reminder delivery on your phone

Open **Study space → bell icon → Send test reminder**. After scheduling, press
Home and check the notification shade after about 12 seconds. Use **Open
system settings** if the app or Study reminders channel is blocked or silent.
On Android 12 and newer, exact timing also depends on Studyo being allowed
under **Special app access → Alarms & reminders**. Without that access Android
may post the reminder later. Do Not Disturb and device-specific battery settings
can affect what you hear or see. Avoid force-stopping the app while waiting.

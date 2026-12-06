# Studyo

A creative study & focus planner for college students who also freelance as designers. Built with Expo (React Native) + TypeScript, fully offline.

## Features
- **Today**: progress ring, exam/deadline countdown cards, daily schedule, quick add (tasks with exact-time alarms)
- **Focus**: Pomodoro / Deep Work / Break / custom timer (timestamp-based, survives app switches), ambient sounds, session log
- **Notes & Assets**: colour-coded sticky notes, quick-copy links, formula scratchpad
- **Habits & Stats**: habit streaks with daily reminders, weekly focus-hours chart, settings (theme, notifications, daily goal)
- Dark / light theme, haptics, local notifications that fire even when the app is closed

## Run it
```bash
npm install
pip install numpy && python scripts/generate-sounds.py   # creates assets/sounds/*.wav
npx expo start
```
Scan the QR code with Expo Go. For the most reliable alarms and background audio, use a dev build: `npx expo run:android`.

## Stack
Expo SDK 58 · Expo Router · AsyncStorage · expo-notifications · expo-audio · expo-haptics · expo-clipboard · react-native-svg

## License
MIT

# LiftLog

A lightweight, dark-mode workout tracker built with Expo, React Native and TypeScript.

## Features

- Log workouts by exercise, weight (kg), repetitions and sets.
- Review workout history and per-session training volume.
- Track total lifted volume, workout count, sets and movements.
- Estimate exercise one-rep max using the Epley formula.
- View per-exercise estimated strength records.
- Animated progress ring, screen transitions and workout-entry sheet.
- Save workout history locally on the device with AsyncStorage.

## Run locally

```bash
npm install
npm run start
```

Install Expo Go on a compatible phone and scan the QR code, or run an emulator:

```bash
npm run android
npm run ios
```

## Validation

```bash
npm test
npm run typecheck
npx expo export --platform android
npx expo export --platform ios
```

GitHub Actions also builds an Android debug APK and an iOS Simulator app. Download these from the Artifacts section of a successful workflow run.

## Data and privacy

Workout data is stored locally on the device. This version has no account, cloud backup, cross-device sync or remote database. Uninstalling the app or clearing its storage may remove workout history.

## Strength estimate

Estimated one-rep max uses the Epley formula:

`estimated 1RM = weight × (1 + reps / 30)`

It is an estimate, not a tested maximum. Use sensible loads and stop if a lift causes pain.

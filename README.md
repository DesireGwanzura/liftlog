# LiftLog

A lightweight strength-training tracker for Android and iOS, built with Expo and React Native.

## Features
- Log exercises, sets, reps and lifted weight.
- Track workout history and personal records.
- Estimate one-rep max with the Epley formula.
- Calculate total training volume and strength progression.
- Store workout data locally on the device.
- Animated dashboard and workout interactions.

## Run locally
```bash
npm install
npx expo start
```

## Tests
```bash
npm test
npx expo export --platform all
```

## Mobile builds
GitHub Actions runs tests and creates an Android debug APK and an iOS Simulator build. The iOS Simulator build is not a signed App Store IPA. A signed device IPA requires Apple Developer signing credentials and provisioning profiles.

See [Actions](../../actions) for build artifacts.

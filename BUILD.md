# Build Guide

## Prerequisites

- Java 17 (OpenJDK)
- Node.js v26+
- npm v12+

## Pre-build

```bash
npm doctor
npm install
```

## Server address

`.env` holds the server the app talks to (`EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_WS_URL`). Check it before a build for
drivers: it must be the live server. For development, use your computer's LAN address.

## Release build for drivers (direct download)

Raise `versionCode` in `app.config.js` first: a phone only updates to a higher number.

```bash
npm ci
npx expo prebuild --platform android --no-install
cd android
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a
```

Output: `android/app/build/outputs/apk/release/app-release.apk`

### Signing key

Builds are signed with the key in `~/.ebee-go/` (`release.jks` and `signing.properties`), which is never in the
repository. Keep a copy of both files somewhere safe: without them no phone can be updated, and every driver has to
uninstall and start again. Without the files a release build comes out unsigned and will not install.

Check a build's key with `apksigner verify --print-certs app-release.apk`. It must say `CN=eBee Go`, not
`CN=Android Debug`.

## EAS Cloud Builds

```bash
# Production AAB (Google Play)
eas build --platform android --profile production

# Preview APK (internal testing)
eas build --platform android --profile preview

# Standalone APK
eas build --platform android --profile apk

# Development client
eas build --platform android --profile development
```

## Development

```bash
npm run android
```

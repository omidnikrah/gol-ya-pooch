# Android app

The native shell is a Capacitor 7 WebView around the existing mobile game. Application ID stays `toys.omid.golyapooch`. The launcher name is **گل یا پوچ**.

## What the native shell does

- Adaptive, round, legacy, and monochrome launcher icons built from the stacked «گل یا پوچ» wordmark. Editable masters live in `docs/android/` (`icon-master.svg`, `icon-foreground.svg`, `icon-background.svg`, `icon-monochrome.svg`) with the 1024 PNG master beside them. The 512×512 store icon is `docs/previews/app-icon-512.png`.
- Branded splash on Android 12+ and older launch drawables, using the same wordmark. Splash masters are `docs/android/splash-mark.svg` and `docs/android/splash-screen.svg`.
- One continuous startup: the system splash hands off to a native copy of the poster splash (`BrandedSplash`, built from the bundled wordmark, burst, grain, Lalezar and brush stroke), which grows in, holds while the WebView loads, and goes up like a shutter once the first screen (or an invite's table) has painted. A 12 s native failsafe removes it if the web app never reports in. Recordings: `docs/previews/android-startup-before.mp4`, `docs/previews/android-startup-after.mp4`.
- Immersive fullscreen with transient system bars
- Portrait lock
- Hardware back / gesture back: close overlays, then confirm leaving a table
- App Links for `https://gol-ya-pooch.apps.omid.toys/game/…`
- Native haptics, honouring the existing vibration setting
- Keep the screen awake only during an active match
- Pause audio in the background and reconnect the socket on resume

The browser build is unchanged: no portrait lock, no immersive bars, no native splash.

## Invitations

The waiting panel shows the server’s six-digit `roomCode` under «کد میز», with a copy action. Sharing sends the Persian invite, that same code, and the invite link. The internal room UUID stays in the link and is not printed on the panel. Phones can also join by typing the code. The API resolves the code to the UUID, rejects expired rooms, and rate-limits code lookups. The live production API must be redeployed before a store build receives `roomCode`; until then the panel stays on the two actions. Truncated or client-made codes are not used.

## Build

From the repo root:

```bash
yarn apk
```

That builds the production web assets, runs `cap sync android`, and writes `golyapooch-<version>.apk`. Without a release keystore the APK is unsigned.

Gradle needs JDK 21. If the default Java is older, pass it per command, e.g. `JAVA_HOME=/opt/homebrew/opt/openjdk@21 ./gradlew assembleDebug`.

To use a local backend from the emulator, build with `VITE_SOCKET_SERVER_URL=http://localhost:3911` and run `adb reverse tcp:3911 tcp:3911`. Mixed content is off, and the WebView reaches `localhost` without it.

Debug install:

```bash
env -u VITE_SOCKET_SERVER_URL -u VITE_SHARE_URL yarn vite build --config apps/mobile/vite.config.ts
cd apps/mobile && npx cap sync android
cd android && ./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

Debug builds allow cleartext; release builds do not.

## Release signing

Do not commit a keystore or passwords. Create `apps/mobile/android/keystore.properties` locally:

```
storeFile=/absolute/path/to/golyapooch-release.keystore
storePassword=…
keyAlias=…
keyPassword=…
```

`apps/mobile/android/app/build.gradle` already signs the release build from that file when it exists. After the upload key exists, put its SHA-256 fingerprint in `apps/frontend/public/.well-known/assetlinks.json` and deploy that file as JSON. See [apps/mobile/APP_LINKS.md](../apps/mobile/APP_LINKS.md).

## Store notes

- Cafe Bazaar and Google Play both accept this package ID.
- `minSdk` 23, `targetSdk` 35.
- No ads, analytics, or extra permissions beyond `INTERNET` and `VIBRATE`. App backups are off.
- Large-screen Android versions may ignore the portrait lock; the game layout is still portrait-first.

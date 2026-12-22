# Gol Ya Pooch — release checklist (1.0 / 1.10.1)

Tick only after doing it on the release build. Issue IDs point to [QA_REPORT.md](QA_REPORT.md).

## Game rules and server authority
- [ ] Socket outside a room cannot guess, move, ready or request empty plays (QA-001)
- [ ] Only the guessing team can guess, only while playing; hand must be left or right (QA-002)
- [ ] Match closes at 9; exactly one `GAME_FINISHED`; later actions are rejected (QA-002)
- [ ] Coin flip needs both teams full and ready (QA-002)
- [ ] Simultaneous ready, simultaneous joins and double-tapped guesses each apply once (QA-003)
- [ ] Join respects stored table size, rejects started tables and unknown teams (QA-008)
- [ ] No "Internal server error" reachable from any client message
- [ ] Probe suite `docs/qa/tools/ws-probe.mjs` all PASS against staging

## Multiplayer and lifecycle
- [ ] Full 2-player match between two physical phones on mobile data
- [ ] Full 4-player match with four clients, including the spread phase
- [ ] Full bot match; bot rematch starts clean
- [ ] Friend rematch keeps seats and resets scores (QA-011, if shipped)
- [ ] Disconnect after the flip ends the match clearly for everyone (QA-007)
- [ ] Background 2 min / lock-unlock / Wi-Fi→LTE: state recovered or clearly ended
- [ ] Process kill mid-match: Home explains the match ended
- [ ] Bot does not score while the app is in the background (QA-013)

## Invitations
- [ ] Waiting panel shows the 6-digit code from production; copy works and is never covered (QA-010, QA-023)
- [ ] Share sheet text: Persian line, code (LTR), https link to gol-ya-pooch.apps.omid.toys
- [ ] Join by Latin, Persian and Arabic digits, and by paste
- [ ] Unknown, expired, full and started tables each show their own message
- [ ] Two players behind one Wi-Fi can both join by code (QA-009)
- [ ] `https://gol-ya-pooch.apps.omid.toys/.well-known/assetlinks.json` is JSON with the release fingerprint (QA-005)
- [ ] `adb shell pm get-app-links toys.omid.golyapooch` → verified
- [ ] Invite link cold start and warm start open the right table; duplicate delivery ignored
- [ ] Invite link without the app opens the web game

## Network
- [ ] Offline launch shows the home screen and an offline state (QA-006)
- [ ] Offline taps give a message, never a permanent spinner; nothing fires later on its own
- [ ] 500 ms RTT / 5% loss: a full match completes
- [ ] No runtime dependency on remote fonts, CDNs or analytics in the app bundle

## Android
- [ ] Release APK/AAB signed; `apksigner verify` passes (QA-004)
- [ ] versionCode 11001, versionName 1.10.1 (or the next bump); stale APKs removed
- [ ] Permissions exactly INTERNET and VIBRATE
- [ ] `usesCleartextTraffic=false`; `allowMixedContent` off; `allowBackup=false` (QA-019)
- [ ] Launcher icon (adaptive, round, monochrome) and name «گل یا پوچ» checked on two launchers
- [ ] Splash → home with no blank, white or double splash, cold and warm
- [ ] Immersive mode restored after keyboard, share sheet, notification shade, lock screen
- [ ] Back: closes dialogs, then asks before leaving a table, exits from Home
- [ ] Portrait lock; gesture and 3-button navigation; cutout device
- [ ] Haptics honour the vibration setting; audio pauses in the background
- [ ] Screen stays awake during a match, including after resume (QA-025)

## Performance
- [ ] Cold start under 2 s on the reference low/mid phone
- [ ] 30-min soak: PSS flat, no ANR, no crash
- [ ] Frame time p90 ≤ 16.7 ms during play on the reference phone (QA-021)

## Visual, copy and localization
- [ ] All screens at 320×568, 360×640, 360×800, 393×852, 412×915, 430×932: nothing clipped, no red strip (QA-017)
- [ ] Ready stamp does not cover faces or hands (QA-016)
- [ ] No formal or legacy toasts in the mobile UI; English mode shows no Persian server text (QA-014)
- [ ] Persian digits everywhere numbers are shown; codes stay LTR inside Persian sentences
- [ ] Rules cards available from Home and Settings (QA-012, if shipped)
- [ ] Reduced-motion setting respected

## Security
- [ ] Socket.IO CORS restricted to the web origin and `https://localhost`
- [ ] No secrets in the repo or APK (`.vt-key` not committed; keystore outside the repo)
- [ ] Server logs contain no personal data

## Tests and CI
- [ ] `nx run-many -t test lint typecheck` green (QA-018)
- [ ] Backend integration tests cover the WS scenarios in CI

## Store (Cafe Bazaar)
- [ ] Privacy policy URL live (QA-024)
- [ ] Persian short and long description, 5+ screenshots, 512×512 icon
- [ ] Support contact
- [ ] Content rating questionnaire
- [ ] Current Bazaar target-SDK and policy requirements confirmed in the developer panel
- [ ] Production backend deployed with the same commit as the release (QA-023)

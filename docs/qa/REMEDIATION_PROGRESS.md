# Remediation progress

Baseline: tag `qa-baseline-2026-12-22` (83207e6). Branch `feat/mobile`, all remediation uncommitted at the time of writing.
Evidence labels: **emulator** (debug APK on the Pixel 3a API 33 emulator against a local backend), **protocol** (real sockets against a real backend and Redis), **static** (lint, typecheck, build, code review), **not tested**, **blocked**. No physical device was used.

## Issues

| ID     | Sev | Status                        | Root cause → fix                                                                                                                                                                                                                                             | Evidence                                   |
| ------ | --- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------ |
| QA-001 | P0  | Verified                      | Actor came from the payload. Now a server-issued session token maps a connection to its player; every handler takes the actor from the socket and the room from the player's seat. Files: `game.gateway.ts`, `game.service.ts` (`resolveSession`, `seatOf`). | protocol, emulator                         |
| QA-002 | P0  | Verified                      | No phase or turn checks. `game.rules.ts` validates seat, team, holder, target and phase for every action, with typed errors; a finished match rejects play.                                                                                                  | protocol                                   |
| QA-003 | P0  | Verified                      | Read-modify-write races in Redis. Every room mutation runs under a per-room lock (`common/utils/keyed-lock.ts`); single process enforced by `modules/redis/instance-lease.ts`. Action ids and round numbers drop duplicates and stale taps.                  | protocol (repeated)                        |
| QA-004 | P0  | Externally blocked            | `build.gradle` signs the release build from `android/keystore.properties` when that file exists (gitignored). The owner's keystore was not created or changed; `assembleRelease` gives an unsigned APK until it is added.                                    | static, blocked                            |
| QA-005 | P1  | Externally blocked            | `assetlinks.json` needs the release certificate fingerprint (QA-004), and production still serves HTML at `/.well-known/assetlinks.json` (checked 2026-12-22). Explicit-package invite links open the table on the emulator.                                 | emulator, blocked                          |
| QA-006 | P1  | Verified                      | Buttons waited for events that never came. `request()` resolves with an ack, an offline error or an 8 s timeout; offline taps are dropped instead of buffered; Persian notices on Home/TeamPicker.                                                           | emulator                                   |
| QA-007 | P1  | Verified                      | A dropped socket lost the seat. Seats persist per session; a drop pauses the match with a 30 s server deadline, reconnect restores seat and private state, expiry or leaving ends the match once (`player_left`).                                            | protocol, emulator                         |
| QA-008 | P1  | Verified                      | Join trusted client counts. `joinTeam` checks phase and capacity under the room lock; quick match is serialised per size.                                                                                                                                    | protocol (repeated)                        |
| QA-009 | P1  | Verified                      | Limit keyed on proxy IP. Failed code lookups are budgeted per player (20/min) and per client IP (300/min); `X-Forwarded-For` is only read from `TRUSTED_PROXY_IPS`.                                                                                          | protocol                                   |
| QA-010 | P2  | Fixed — awaiting verification | Sticky toasts are dismissed on round, room or phase change (`useGameControls`).                                                                                                                                                                              | static                                     |
| QA-011 | P2  | Verified                      | `GAME_REMATCH` vote; the room resets with a new match id once every human agrees.                                                                                                                                                                            | protocol, emulator                         |
| QA-012 | P2  | Verified                      | Three-card rules sheet on first launch, from Home ("؟") and from Settings.                                                                                                                                                                                   | emulator                                   |
| QA-013 | P2  | Verified                      | Bot runs on server timers, shows a countdown, and is held while the app is in the background.                                                                                                                                                                | protocol, emulator                         |
| QA-014 | P3  | Fixed — awaiting verification | Mobile silences legacy web toasts; server message replaced by a translated key.                                                                                                                                                                              | static                                     |
| QA-015 | P3  | Deferred                      | Player names need a design decision; out of scope.                                                                                                                                                                                                           | —                                          |
| QA-016 | P3  | Verified                      | Ready stamp moved below the rival.                                                                                                                                                                                                                           | emulator                                   |
| QA-017 | P3  | Fixed — awaiting verification | Scene background fills the band.                                                                                                                                                                                                                             | static                                     |
| QA-018 | P2  | Deferred with justification   | Owner decision: the project does not keep automated spec files. Coverage moved to the manual procedure below.                                                                                                                                                | —                                          |
| QA-019 | P2  | Fixed — awaiting verification | CORS is an allow-list (`CORS_ORIGINS`). Android `allowMixedContent` is off (local backends go through `adb reverse` on localhost) and `allowBackup` is off; cleartext is allowed only in the debug manifest.                                                 | static (merged release manifest), emulator |
| QA-020 | P2  | Fixed — awaiting verification | `KEYS` replaced by an open-rooms set and `SCAN` cleanup.                                                                                                                                                                                                     | static, protocol (200 rooms)               |
| QA-021 | P2  | Open                          | Not measured since the changes.                                                                                                                                                                                                                              | not tested                                 |
| QA-022 | P2  | Verified                      | Spread ends on the server (timeout or after the last hand-over); clients only animate.                                                                                                                                                                       | protocol                                   |
| QA-023 | P1  | Open                          | The production API answers the socket.io handshake, but it runs the old backend. The new clients need the new backend deployed first.                                                                                                                        | protocol (handshake only), blocked         |
| QA-024 | P1  | Externally blocked            | Store listing and privacy policy are the owner's to write; `/privacy` on the web host serves the SPA. Facts for the policy are listed below.                                                                                                                 | blocked                                    |
| QA-025 | P3  | Verified                      | Keep-awake re-applied on resume during a match.                                                                                                                                                                                                              | emulator                                   |

## Verification on 2026-12-22, after the style cleanup

- Format: prettier on changed sources.
- Lint: `npx nx run-many -t lint` passes for all 4 projects (0 errors; warnings are pre-existing non-null assertions).
- Typecheck: `npx nx run-many -t typecheck` passes.
- Build: `npx nx run-many -t build` passes (backend webpack, web and mobile vite).
- Pre-existing mobile specs: 9 passing. Backend and frontend have no specs, as at the baseline.
- Android: `npx cap sync android` succeeded; `./gradlew assembleDebug` is **blocked** on this machine (only JDK 11 is installed, Capacitor 7 needs JDK 21). No native Android file changed.
- Runtime (protocol), built backend on a throwaway local Redis, 19/19 passing:
  sessions per connection; retried create returns one room; join by UUID and by a Persian-digit code; forged `playerId` ignored on ready; malformed payload → `invalid_payload`; both phones flip, one match starts; public state never carries the gol; only the holder receives it; out-of-turn guess → `not_your_turn` plus a resync; double-tapped guess scores once; stale round → `stale_action`; a drop pauses with a 30 s `reconnect` deadline; play rejected while paused; reconnect with the token restores the seat; a forged token gets a new identity; a started table refuses a joiner; leaving mid-match finishes it once with `player_left`; bot room creation.

## Automated tests removed in the cleanup

Owner convention is no dedicated spec files, so these were deleted. Their last runs, before the cleanup, were green: backend 36/36 three times in a row, frontend store 5/5, mobile 11/11.

- `apps/backend/src/modules/game/game.integration.spec.ts` with `apps/backend/src/test/harness.ts` (real Redis, real sockets): authority (impersonation, ready, room isolation, out-of-turn, pre-start, malformed payloads, overfill), hidden information, concurrency (20 randomised ready races, seat race, quick-match pairing, double tap, stale resync, create retry), a randomised 4-player action storm with invariants, match lifecycle (finish once at 9, burned empty call, empty-play limit, rematch, 4-player server spread, full 6-player match), reconnection (pause/restore, grace expiry, intentional leave, hijack and twin connection, bot hold in background), bot (full match, countdown), Persian-digit codes, per-player code limit not locking out a shared IP.
- `apps/backend/src/common/utils/keyed-lock.spec.ts` (no interleaving per key; keeps going after a throw) and `client-ip.spec.ts` (untrusted XFF ignored; first untrusted hop from the right; garbage headers; never empty).
- `apps/frontend/src/stores/game.store.spec.ts` (older revisions ignored; spread → playing only on server phase; rematch reset; sync restores seat and gol; offline leave repeated).

Their test-only hooks went with them: env-tunable timers and rate limits, and an injectable random source in the gateway and rules.

## Final verification on 2026-12-22

Temporary scripts outside the repo drove the built backend on throwaway Redis instances. Each client had its own session and its own `X-Forwarded-For` behind `TRUSTED_PROXY_IPS=127.0.0.1`.

**Protocol suite: 70 checks, two full runs, then the concurrency group three more times (7/7 each).**

- Security: actor taken from the session (forged ids, hider claiming to guess, playing empty for someone else, non-holder moving the gol, payload `gameId` pointing at another room, outsider acting): all refused with typed errors. Forged or malformed tokens get a fresh identity. A second connection with the same token replaces the first. Malformed payloads give `invalid_payload`. No hidden information reached a non-holder in any group, the storm or full matches.
- Transitions: guess, flip, ready and rematch in the wrong phase are refused. Joining a started match is refused. 2-player spreading is refused. Empty plays are capped. Re-hiding only happens once when asked. Calling an empty fist scores for the hiders. Actions after the end give `game_finished`.
- Concurrency (repeated): simultaneous ready 50 runs, 0 lost; 8 players racing for one seat 30/30 exactly one; 6 joins plus ready 20 runs clean; triple-sent guess 30 runs scores once; teammates guessing together 20 runs, one counts; create retried 3× 10 runs, one room; quick match 10 runs × 2/4/6, never overfilled.
- Storm: 3 rooms (4p, 4p, 6p), every player sending random actions for 25 s. Invariants held, there were no internal or timeout errors, and nothing leaked.
- Full matches: 2p (16 rounds), 4p (15) and 6p (16) each reach 9. Points equal rounds. All clients end on the same revision and score, and `finished` arrives exactly once per client. Rematch needs every vote, resets with a new match id and plays.
- Reconnection: a drop pauses play and shows a deadline. Reconnect restores the seat, with the gol going only to its holder. A pre-reconnect action is `stale_action`. No return means a forfeit after 30 s, and the seat is gone afterwards. Leaving on purpose ends the match at once. Leaving a lobby frees the seat.
- Codes: 200 unique six-digit codes. Latin, Persian and Arabic digits and spaces all work. Unknown codes give `game_not_found`. Guessing is cut off per player, while another player on the same IP still works.
- Bot: a full match finishes on server timers. Empty plays are requested with a countdown. The bot waits without a forfeit clock while the player is backgrounded, never sees the gol, and the match finishes once.

**Restart recovery (protocol, 8/8):** SIGTERM releases the instance lease, and a new process is up in 0.5 s. Every seat is held as disconnected. A returning player gets the same seat. A finished 4p spread moves on to guessing (timer rebuilt). A player who never returns forfeits within the grace period.

**Android (emulator), debug APK built with JDK 21 (`JAVA_HOME` per command, nothing installed), synced and installed:**

- Cold start 0.8–0.9 s and warm start 0.76 s. Branded splash, immersive fullscreen, portrait.
- The rules sheet shows on first launch. The connection works with mixed content off.
- Create a table, then the six-digit code and the native share sheet (immersive mode comes back after it). A second client joins by Persian-digit code. The ready stamp sits below the rival.
- Coin toss, guess with confirm, reveal, and the empty-play counter.
- A full 2-player match won 9–1, then a rematch. A full bot match won 9–5, with the countdown and a rematch.
- Background or screen lock pauses the server match; resume restores the seat and keep-awake.
- A rival drop shows the countdown and then a forfeit win. A network cut shows the reconnect overlay and recovers.
- Hardware back: a leave confirm at the table and exit from Home. Join-by-code keeps the panel above the numeric keyboard, and an unknown code gets its message.
- An invite link with an explicit package opens the table and joins.
- Haptics fired (`dumpsys vibrator_manager`, 50 ms touch pulses) and audio played (an AAudio `USAGE_MEDIA` stream).
- Evidence screenshots are in the session scratchpad and not committed.

**Release build:** `assembleRelease` gives `app-release-unsigned.apk` (1.10.1 / 11001). Its manifest has `allowBackup=false` and `usesCleartextTraffic=false`. The bundled web build points at `gol-ya-pooch-api.apps.omid.toys`, and its Capacitor config has `allowMixedContent: false`.

**Static:** lint shows 0 errors across 4 projects (warnings are pre-existing). Typecheck and build pass. The existing mobile specs pass (9).

**Fixes found during this verification:**

- Home could stay on "connecting" if the socket connected before the hook subscribed (`useSocket`).
- A restart lost the in-memory timers and never released the lease. Shutdown hooks now release it, and the gateway holds every seat and rebuilds timers on boot.
- Seat keys could expire before a long-lived room (their TTL is now refreshed on every save).
- Empty per-room timer maps were never dropped.
- `InstanceLease` was not registered as a provider, so the single-instance guard never ran. It is registered now; a second backend waits and takes over 2 s after the first stops, and shutdown releases the lease.
- Inline `eslint-disable` lines were replaced by a root override for CommonJS `*.config.js` files and `ignoreRestSiblings`.

## Release configuration

| Item           | State                                                                                                                                                                                                                                                                                                            |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mixed content  | Off                                                                                                                                                                                                                                                                                                              |
| Cleartext      | Debug manifest only                                                                                                                                                                                                                                                                                              |
| Backups        | Off                                                                                                                                                                                                                                                                                                              |
| Endpoints      | `.env.production`: API `https://gol-ya-pooch-api.apps.omid.toys`, share `https://gol-ya-pooch.apps.omid.toys`                                                                                                                                                                                                    |
| Signing        | Release config reads `android/keystore.properties` (gitignored); keystore missing                                                                                                                                                                                                                                |
| App Links      | Manifest filter present; `assetlinks.json` empty until the fingerprint exists; production serves HTML there                                                                                                                                                                                                      |
| Backend deploy | Must run as a single instance with stop-then-start deploys (see risks). Set `CORS_ORIGINS` if origins change, and `TRUSTED_PROXY_IPS` to the proxy's address                                                                                                                                                     |
| Privacy facts  | The app sends no analytics (Umami is only in the web `index.html`). The server keeps a random session token (30 days), a random player id and room state (Redis TTL). No names, accounts or contacts are collected. Local storage holds the session token and settings. Permissions are `INTERNET` and `VIBRATE` |

## Needs the owner

1. Create or provide the release keystore, add `android/keystore.properties`, and build a signed APK.
2. Put that certificate's SHA-256 in `assetlinks.json` and serve it as `application/json` on the web host.
3. Deploy the new backend before shipping the app, as a single replica with stop-then-start (no rolling or overlapping deploy), and confirm the proxy IP for `TRUSTED_PROXY_IPS`.
4. Write the privacy policy and the Cafe Bazaar listing (text, screenshots, age rating, contact), and host the policy at a real URL.
5. Test on at least two physical phones, with a signed build against production.

## Verdict

**CONDITIONAL GO.** All four P0 code issues and the network and concurrency P1s are verified on the protocol suite and the emulator. Release still depends on the owner items above: signing (QA-004), the backend deploy (QA-023), App Links (QA-005), store materials (QA-024) and a physical-device pass. Not checked: physical devices, accessibility (TalkBack, font scale), performance (QA-021), the legacy-toast silencing (QA-014), the scene background on short screens (QA-017), sticky-toast cleanup (QA-010) and long soaks.

## Manual verification procedure

1. Start Redis and the backend: `REDIS_HOST=127.0.0.1 REDIS_PORT=6379 REDIS_DB=0 node dist/apps/backend/main.js` after `npx nx build backend`.
2. Drive it with two or more socket.io clients (or `docs/qa/tools/`), repeating the 19 protocol checks above.
3. On two phones: play a 2-player match to 9, a rematch, a bot match; toggle airplane mode mid-match (pause banner, resume within 30 s, forfeit after); background the app during a bot match; kill and reopen the app mid-match (it returns to the table).
4. On four phones: the spread phase ends on its own when the master stops, and the guessers can play.

## Remaining regression risks

- No automated regression net; concurrency and reconnection rely on the manual procedure.
- Single backend instance is required (`InstanceLease`); a second replica waits 60 s and then exits. A rolling deploy that keeps the old container up until the new one is healthy would fail. The deployment setup (Coolify) is not in the repo, so this is unconfirmed.
- Timers live in memory; after a restart every player gets the 30 s grace to reconnect.
- The duplicate-coin-flip path re-sends the result to a late phone; worth watching on slow devices.
- Not verified on a physical device. QA-010, 014 and 017 are verified statically only.
- Deployment must set `CORS_ORIGINS` if the web origin changes, and `TRUSTED_PROXY_IPS` behind a proxy, or rate limits fall back to the proxy address.

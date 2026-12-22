# Gol Ya Pooch — QA report

Audit date: 2026-12-22. Code under test: `808d8c9` (HEAD, 2026-12-20) **plus 97 uncommitted changes** in the working tree, app version 1.10.1 (versionCode 11001).
Generated from `tools/issues.data.mjs` by `node docs/qa/tools/build-report.mjs`; edit the data file, not this page.

## Test environments

- **local**: Local NestJS backend built from the working tree (HEAD 808d8c9 + uncommitted changes), isolated Redis on :6390, driven by docs/qa/tools/ws-probe.mjs with independent Socket.IO clients
- **device**: Pixel 3a API 33 (arm64) emulator, 1080×2220 @440dpi, gesture nav; debug APK built from the working tree (1.10.1 / 11001) pointed at the local backend
- **static**: Static code inspection of the working tree

Nothing was run against production except two read-only GET requests (`/api` and `/.well-known/assetlinks.json`).

## Summary

| Severity | Count |
|---|---|
| P0 — release blocker | 4 |
| P1 — critical | 7 |
| P2 — important | 9 |
| P3 — polish | 5 |
| P4 — future | 0 |
| **Total** | **25** |

| ID | Sev | Category | Title | Blocks release |
|---|---|---|---|---|
| [QA-001](#qa-001--server-trusts-any-client-supplied-playerid-and-gameid-anyone-can-act-for-any-player-in-any-room) | P0 | Security risk | Server trusts any client-supplied playerId and gameId: anyone can act for any player in any room | Yes |
| [QA-002](#qa-002--no-server-side-turn-phase-or-input-validation-finished-matches-keep-scoring) | P0 | Confirmed bug | No server-side turn, phase or input validation; finished matches keep scoring | Yes |
| [QA-003](#qa-003--lost-updates-under-concurrency-simultaneous-ready-or-join-silently-drops-a-players-state) | P0 | Confirmed bug | Lost updates under concurrency: simultaneous ready or join silently drops a player's state | Yes |
| [QA-004](#qa-004--no-release-signing-the-apk-in-the-repo-is-unsigned-and-stale) | P0 | Missing requirement | No release signing; the APK in the repo is unsigned and stale | Yes |
| [QA-005](#qa-005--invite-links-cannot-be-verified-as-android-app-links) | P1 | Missing requirement | Invite links cannot be verified as Android App Links | No |
| [QA-006](#qa-006--offline-and-poor-network-starts-hang-forever-with-every-button-disabled-then-join-a-strangers-table) | P1 | Confirmed bug | Offline and poor-network starts hang forever with every button disabled, then join a stranger's table | No |
| [QA-007](#qa-007--mid-match-disconnects-are-unrecoverable-and-leave-a-one-sided-zombie-match) | P1 | Confirmed bug | Mid-match disconnects are unrecoverable and leave a one-sided "zombie" match | No |
| [QA-008](#qa-008--join-validation-trusts-the-client-a-2-seat-table-can-be-overfilled-and-started-matches-can-be-joined) | P1 | Confirmed bug | Join validation trusts the client: a 2-seat table can be overfilled and started matches can be joined | No |
| [QA-009](#qa-009--room-code-rate-limit-is-per-ip-address-so-users-behind-a-proxy-or-carrier-nat-share-one-bucket) | P1 | Suspected bug | Room-code rate limit is per IP address, so users behind a proxy or carrier NAT share one bucket | No |
| [QA-023](#qa-023--the-production-apis-room-code-support-is-unverified) | P1 | Missing requirement | The production API's room-code support is unverified | Yes |
| [QA-024](#qa-024--store-submission-materials-are-missing) | P1 | Missing requirement | Store submission materials are missing | Yes |
| [QA-010](#qa-010--sticky-you-must-play-empty-toast-outlives-its-round-and-match-and-covers-the-room-code-copy-button) | P2 | Confirmed bug | Sticky "you must play empty" toast outlives its round and match, and covers the room-code copy button | No |
| [QA-011](#qa-011--no-rematch-after-a-friend-match) | P2 | Missing requirement | No rematch after a friend match | No |
| [QA-012](#qa-012--no-rules-or-onboarding-in-the-app) | P2 | UX issue | No rules or onboarding in the app | No |
| [QA-013](#qa-013--bot-guesses-on-its-own-after-12-s-with-no-visible-timer-and-keeps-playing-while-the-app-is-in-the-background) | P2 | UX issue | Bot guesses on its own after 12 s with no visible timer, and keeps playing while the app is in the background | No |
| [QA-018](#qa-018--automated-coverage-is-minimal-and-the-existing-suites-are-broken) | P2 | Technical debt | Automated coverage is minimal and the existing suites are broken | No |
| [QA-019](#qa-019--production-hardening-gaps-cors--mixed-content-allowed-backups-on) | P2 | Security risk | Production hardening gaps: CORS *, mixed content allowed, backups on | No |
| [QA-020](#qa-020--matchmaking-and-cleanup-scan-every-key-with-redis-keys) | P2 | Performance issue | Matchmaking and cleanup scan every key with Redis KEYS | No |
| [QA-021](#qa-021--frame-pacing-below-60-fps-during-gameplay-on-the-emulator) | P2 | Performance issue | Frame pacing below 60 fps during gameplay on the emulator | No |
| [QA-022](#qa-022--team-spread-phase-46-players-advances-on-each-clients-local-timer) | P2 | Suspected bug | Team spread phase (4/6 players) advances on each client's local timer | No |
| [QA-014](#qa-014--mixed-voice-in-microcopy-legacy-formal-web-toasts-and-an-untranslated-server-message) | P3 | UX issue | Mixed voice in microcopy: legacy formal web toasts and an untranslated server message | No |
| [QA-015](#qa-015--players-have-no-names-in-multiplayer) | P3 | Product improvement | Players have no names in multiplayer | No |
| [QA-016](#qa-016--ready-stamp-covers-the-opponents-face) | P3 | Visual defect | Ready stamp covers the opponent's face | No |
| [QA-017](#qa-017--thin-red-band-above-the-table-scene-on-short-screens) | P3 | Visual defect | Thin red band above the table scene on short screens | No |
| [QA-025](#qa-025--keep-screen-awake-is-dropped-on-resume-until-the-next-state-change) | P3 | Suspected bug | Keep-screen-awake is dropped on resume until the next state change | No |

## Confirmed defects

### QA-001 — Server trusts any client-supplied playerId and gameId: anyone can act for any player in any room

| Field | Value |
|---|---|
| Category | Security risk |
| Severity | **P0** |
| Confidence | High |
| Platform | All (backend) |
| Screen / feature | Multiplayer authority / anti-cheat |
| Test environment | Local NestJS backend built from the working tree (HEAD 808d8c9 + uncommitted changes), isolated Redis on :6390, driven by docs/qa/tools/ws-probe.mjs with independent Socket.IO clients |
| Frequency | 100% (WS-002, WS-004, WS-013, WS-019) |
| Must fix before release | **Yes** |
| Estimated effort | M (1–2 days incl. tests) |
| Dependencies | QA-002 and QA-003 share the same handlers; do them together (WP-1). |

**Reproduction steps**
1. Create and start a 2-player match with clients A and B.
2. From a third socket X that never joined, emit game:object:guessLocation with the room id.
3. From A, emit game:object:changeLocation naming the current holder and a hand of A's choice, then guess that hand.
4. From A, emit game:player:ready with B's playerId; from X emit game:opponent:requestEmptyPlay for the room.

**Expected:** The server derives the actor from the socket, rejects actions from sockets not seated in the room, and only lets the current holder move the gol.

**Actual:** X changed the score (0:0 → 0:1). A moved the gol and forced correct guesses until winning 9:0. A readied B. X spent the team's empty-play budget.

**User impact:** A modified web or app client (the web build is public and the socket is reachable from devtools) can win every match, ruin strangers' quick matches, or disrupt any room whose UUID or 6-digit code it knows.

**Technical impact:** Game state is effectively client-authoritative. No handler compares client.id with the playerId in the payload or checks room membership.

**Evidence:** [evidence/ws/probe-results.json#WS-002](evidence/ws/probe-results.json) (WS-002), [evidence/ws/probe-results.json#WS-004](evidence/ws/probe-results.json) (WS-004), [evidence/ws/probe-results.json#WS-013](evidence/ws/probe-results.json) (WS-013), [evidence/ws/probe-results.json#WS-019](evidence/ws/probe-results.json) (WS-019), [tools/ws-probe.mjs](tools/ws-probe.mjs)

**Relevant files:** `apps/backend/src/modules/game/game.gateway.ts`, `apps/backend/src/modules/game/game.service.ts`, `apps/backend/src/modules/game/dto/*.ts`

**Root cause (confirmed):** Handlers take playerId/gameId from the message body. Seat ownership, room membership and holder identity are never checked against the socket.

**Recommended solution:** Resolve the actor as client.id (and its room via player:<id>) in every handler; ignore payload playerId for the actor. Reject when the socket is not seated in the room. Allow CHANGE_OBJECT_LOCATION only from the current holder (or the game master to a teammate during spread). Relay PLAYER_FILL_HAND only from the game master.

**Acceptance criteria:** WS-002, WS-004, WS-013 and WS-019 pass. A socket outside the room gets a typed error for every game event.

**Regression tests:** Probe scenarios WS-002/004/013/019 as backend integration tests; full-match WS-001 still passes.

---

### QA-002 — No server-side turn, phase or input validation; finished matches keep scoring

| Field | Value |
|---|---|
| Category | Confirmed bug |
| Severity | **P0** |
| Confidence | High |
| Platform | All (backend) |
| Screen / feature | Game rules / scoring / match completion |
| Test environment | Local NestJS backend built from the working tree (HEAD 808d8c9 + uncommitted changes), isolated Redis on :6390, driven by docs/qa/tools/ws-probe.mjs with independent Socket.IO clients |
| Frequency | 100% |
| Must fix before release | **Yes** |
| Estimated effort | M (1–2 days) |
| Dependencies | QA-001 (actor identity), QA-003 (atomic updates). |

**Reproduction steps**
1. Start a 2-player match. Let the hiding player emit a guess against its own gol (out of turn).
2. Emit a guess with hand "middle".
3. With both players ready but before the coin flip, emit a guess.
4. Play to 9 points, then keep emitting guesses and read the room info.
5. Ready only team A and emit coinFlip.

**Expected:** Only the guessing team may guess, only during play; hand must be left|right; the match is closed at 9 and later actions are rejected; the flip requires both teams ready.

**Actual:** Out-of-turn guess scored for the hider (WS-003). "middle" was accepted and scored (WS-010). Guess before flip → "Internal server error" (WS-022). After finishing at guess 8 the room accepted 25 guesses, score reached 25:0 and GAME_FINISHED fired 17 times (WS-006). Flip started with team B not ready (WS-012): areTeamsReady checks teamA twice.

**User impact:** Ordinary double taps or a late tap after the result can add points or fire a second victory/defeat. A modified client can end any match instantly.

**Technical impact:** GameState has no phase or finished flag; every handler mutates whatever is in Redis.

**Evidence:** [evidence/ws/probe-results.json#WS-003](evidence/ws/probe-results.json) (WS-003), [evidence/ws/probe-results.json#WS-006](evidence/ws/probe-results.json) (WS-006), [evidence/ws/probe-results.json#WS-010](evidence/ws/probe-results.json) (WS-010), [evidence/ws/probe-results.json#WS-012](evidence/ws/probe-results.json) (WS-012), [evidence/ws/probe-results-3.json#WS-022](evidence/ws/probe-results-3.json) (WS-022)

**Relevant files:** `apps/backend/src/modules/game/game.service.ts:342-397`, `apps/backend/src/modules/game/game.service.ts:446-461`, `apps/backend/src/modules/game/dto/guess-object-location.dto.ts`, `libs/shared/src/interfaces/game.interface.ts`

**Root cause (confirmed):** Rules live only in the client UI. The service lacks phase/finished state, turn checks, IsIn validators for hand/team, and areTeamsReady has a copy-paste bug (teamA twice).

**Recommended solution:** Add a server phase (waiting, ready, playing, finished) and a round number to GameState. Validate: guesser is on the non-current team, phase is playing, hand ∈ {left,right}, team ∈ {teamA,teamB}. Close the room at maxScores and reject later actions. Fix areTeamsReady to check teamB.

**Acceptance criteria:** WS-003/006/010/012/022 pass; exactly one GAME_FINISHED per match; no Internal server error from any probe.

**Regression tests:** Unit tests for guessObjectLocation transitions and areTeamsReady; probe suite.

---

### QA-003 — Lost updates under concurrency: simultaneous ready or join silently drops a player's state

| Field | Value |
|---|---|
| Category | Confirmed bug |
| Severity | **P0** |
| Confidence | High (mechanism); real-world rate unmeasured |
| Platform | All (backend) |
| Screen / feature | Room state / ready / join / guess |
| Test environment | Local NestJS backend built from the working tree (HEAD 808d8c9 + uncommitted changes), isolated Redis on :6390, driven by docs/qa/tools/ws-probe.mjs with independent Socket.IO clients |
| Frequency | 100% when requests overlap (20/20 local runs); production frequency unmeasured |
| Must fix before release | **Yes** |
| Estimated effort | M (1–2 days) |
| Dependencies | Pairs with QA-001/QA-002 (same functions). |

**Reproduction steps**
1. Seat two players in a 2-player room.
2. Have both emit game:player:ready in the same instant.
3. Read room info.
4. Separately: two different sockets join the same 4-seat room at once; a guesser sends the same guess twice.

**Expected:** Both ready flags are stored and the coin flip starts. Both joins are kept. A duplicate guess is processed once.

**Actual:** Simultaneous ready lost one flag in 20/20 runs, while both clients received PLAYER_READY_CONFIRMED (WS-023). The losing player sees "waiting for others" with no ready button, and the match never starts. Concurrent joins lost a player in 20/20 runs while both were told they joined (WS-021). A duplicate guess advanced two rounds (WS-005).

**User impact:** Permanently stuck lobbies, ghost players who think they are seated, double scoring on double taps.

**Technical impact:** Every handler does GET → mutate → SET on one JSON blob with no WATCH/MULTI, lock or version check. Bot timers (makeBotShuffle) also write concurrently with player guesses.

**Evidence:** [evidence/ws/probe-results-ready.json#WS-023](evidence/ws/probe-results-ready.json) (WS-023), [evidence/ws/probe-results-2.json#WS-021](evidence/ws/probe-results-2.json) (WS-021), [evidence/ws/probe-results.json#WS-005](evidence/ws/probe-results.json) (WS-005), [evidence/ws/probe-results.json#WS-008](evidence/ws/probe-results.json) (WS-008)

**Relevant files:** `apps/backend/src/modules/game/game.service.ts (updateGameStateOnRedis and all callers)`

**Root cause (confirmed):** Non-atomic read-modify-write on game:<id>.

**Recommended solution:** Serialize mutations per room: a small per-room async mutex in the gateway (single instance), or Redis WATCH/MULTI with retry or a Lua script (multi-instance). Add an idempotency key (round number) to guess, playing and move events, and drop events whose round is stale.

**Acceptance criteria:** WS-005, WS-021 and WS-023 pass 200/200 runs.

**Regression tests:** Concurrency probes in CI; a 4-player concurrent-join test.

---

### QA-004 — No release signing; the APK in the repo is unsigned and stale

| Field | Value |
|---|---|
| Category | Missing requirement |
| Severity | **P0** |
| Confidence | High |
| Platform | Android |
| Screen / feature | Release build |
| Test environment | Static code inspection of the working tree |
| Frequency | 100% |
| Must fix before release | **Yes** |
| Estimated effort | S (2–4 h) |
| Dependencies | Keystore owner decision; QA-005 needs the resulting SHA-256. |

**Reproduction steps**
1. apksigner verify golyapooch-1.10.1.apk
2. aapt2 dump badging golyapooch-1.10.1.apk
3. Inspect apps/mobile/android/app/build.gradle for signingConfigs.

**Expected:** A signed release APK/AAB whose version matches the source (1.10.1 / 11001) and declares INTERNET and VIBRATE.

**Actual:** apksigner: "DOES NOT VERIFY / Missing META-INF/MANIFEST.MF". The artifact reports versionCode 1, versionName 1.0 and no VIBRATE permission, while the source says 11001 / 1.10.1 with VIBRATE, so it was built from older code. build.gradle has no release signingConfig (keystore.properties.example only).

**User impact:** The build cannot be installed, updated or uploaded to Cafe Bazaar. Shipping the root APK would ship old code.

**Technical impact:** The `yarn apk` script also uploads every build to VirusTotal (a third party) with a local, git-ignored `.vt-key`; that is a release-process choice to confirm, not a leak.

**Evidence:** [evidence/android/apk-inspection.txt](evidence/android/apk-inspection.txt)

**Relevant files:** `apps/mobile/android/app/build.gradle`, `package.json (scripts.apk, scripts.vt)`, `golyapooch-1.10.1.apk`

**Root cause (confirmed):** Signing intentionally left as a manual step (docs/ANDROID.md); the artifact was not rebuilt after native changes.

**Recommended solution:** Create the upload keystore (outside the repo), add signingConfigs.release reading keystore.properties, rebuild with `yarn apk`, verify with apksigner, and delete or ignore stale APKs in the repo root.

**Acceptance criteria:** apksigner verifies; badging shows 11001/1.10.1 and INTERNET+VIBRATE; the APK installs over a previous signed build.

**Regression tests:** Release checklist items R-1…R-4.

---

### QA-005 — Invite links cannot be verified as Android App Links

| Field | Value |
|---|---|
| Category | Missing requirement |
| Severity | **P1** |
| Confidence | High |
| Platform | Android 12+ |
| Screen / feature | Invitations / deep links |
| Test environment | Pixel 3a API 33 (arm64) emulator, 1080×2220 @440dpi, gesture nav; debug APK built from the working tree (1.10.1 / 11001) pointed at the local backend |
| Frequency | 100% |
| Must fix before release | No |
| Estimated effort | S (2 h + deploy) |
| Dependencies | QA-004 |

**Reproduction steps**
1. GET https://gol-ya-pooch.apps.omid.toys/.well-known/assetlinks.json (read-only).
2. Inspect apps/frontend/public/.well-known/assetlinks.json.
3. adb shell pm get-app-links toys.omid.golyapooch

**Expected:** Production serves application/json with the release key SHA-256, and the domain verifies.

**Actual:** Production returns 200 text/html (the SPA index). The repo file has "sha256_cert_fingerprints": []. Domain verification state on the device: 1024 (unverified). Explicit-intent deep links work (cold start opened the invited table in 686 ms).

**User impact:** Tapping an invite on Android 12+ opens the browser (web game) or a chooser instead of the installed app. Joining still works on the web, but the native invite flow is lost.

**Technical impact:** The web host rewrites unknown paths to index.html; the dotfolder is not served as a static JSON file.

**Evidence:** [evidence/android/dl-01-coldstart-uuid.png](evidence/android/dl-01-coldstart-uuid.png), [evidence/android/applinks.txt](evidence/android/applinks.txt)

**Relevant files:** `apps/frontend/public/.well-known/assetlinks.json`, `apps/mobile/APP_LINKS.md`, `apps/mobile/android/app/src/main/AndroidManifest.xml`

**Root cause (confirmed):** Release key not created yet (QA-004); static hosting not configured for /.well-known.

**Recommended solution:** After QA-004, add the release SHA-256 (and the Cafe Bazaar re-signing key if Bazaar re-signs), serve the file as JSON, then confirm with `pm verify-app-links --re-verify`.

**Acceptance criteria:** curl shows application/json with the fingerprint; get-app-links reports "verified" on a release install.

**Regression tests:** Cold and warm invite-link tests on a release build.

---

### QA-006 — Offline and poor-network starts hang forever with every button disabled, then join a stranger's table

| Field | Value |
|---|---|
| Category | Confirmed bug |
| Severity | **P1** |
| Confidence | High |
| Platform | Android (and web) |
| Screen / feature | Network resilience / home |
| Test environment | Pixel 3a API 33 (arm64) emulator, 1080×2220 @440dpi, gesture nav; debug APK built from the working tree (1.10.1 / 11001) pointed at the local backend |
| Frequency | 100% |
| Must fix before release | No |
| Estimated effort | S–M (0.5–1 day) |
| Dependencies | None |

**Reproduction steps**
1. Enable airplane mode.
2. Launch the app.
3. Tap «بیا وسط ببینم!» (quick match).
4. Wait 50 s, then disable airplane mode.

**Expected:** An offline indicator on the home screen; actions explain there is no connection and stay retryable; no surprise action after reconnect.

**Actual:** No indicator. The button changes to «داریم جا پیدا می‌کنیم.» and all four actions stay disabled indefinitely (checked at 50 s). When the network returned, Socket.IO flushed the buffered request and the player was dropped into another player's table about a minute after tapping.

**User impact:** On flaky Iranian mobile networks the first experience can be a frozen screen; the only escape is killing the app.

**Technical impact:** socket.emit buffers while disconnected; Home has no timeout and no connection state; isLoading only resets on GAME_EXCEPTION.

**Evidence:** [evidence/android/offline-contact.png](evidence/android/offline-contact.png), [evidence/android/offline-recovery.png](evidence/android/offline-recovery.png)

**Relevant files:** `apps/mobile/src/pages/Home.tsx`, `apps/frontend/src/services/socketService.ts`, `apps/frontend/src/hooks/usePlayWithBot.ts`

**Root cause (confirmed):** No connection-aware UI on the home screen; buffered emits.

**Recommended solution:** Show a small connection badge on Home from useSocket().isConnected; block actions with a friendly message while offline; use emitWithAck/timeout (or socket.volatile) for create/join/bot and reset loading after ~8 s with a retry message.

**Acceptance criteria:** Offline: actions are not stuck, a Persian message explains it, and no join happens later without a new tap. Online: unchanged.

**Regression tests:** Device test T-NET-01…03.

---

### QA-007 — Mid-match disconnects are unrecoverable and leave a one-sided "zombie" match

| Field | Value |
|---|---|
| Category | Confirmed bug |
| Severity | **P1** |
| Confidence | High |
| Platform | All |
| Screen / feature | Reconnection / lifecycle |
| Test environment | Local NestJS backend built from the working tree (HEAD 808d8c9 + uncommitted changes), isolated Redis on :6390, driven by docs/qa/tools/ws-probe.mjs with independent Socket.IO clients |
| Frequency | 100% on any socket drop after the coin flip |
| Must fix before release | No |
| Estimated effort | S for end-match (0.5 day); L for true resume (3–5 days) |
| Dependencies | QA-001 (identity model) |

**Reproduction steps**
1. Start a 2-player match; close the holder's socket.
2. The remaining player keeps guessing.
3. Reconnect as a new socket and join the same table.
4. On the device: during a bot match, background the app and kill the process (am kill), then relaunch.

**Expected:** A short grace period with seat resume by a stable player token, or a clear "match ended" result for everyone.

**Actual:** The holder is removed at once (PLAYER_LEFT). The remaining player can keep guessing against an empty team and scoring (WS-014). The reconnecting player is admitted as a new player into the started match. After process death the app silently opens the home screen with no message.

**User impact:** Any network blip, Wi-Fi→LTE switch or Android killing the app ends the match for that player, and the opponent is left on a table that never resolves. This is common on Iranian mobile networks.

**Technical impact:** Player identity is socket.id; handleDisconnect removes the seat immediately; there is no session token or grace timer.

**Evidence:** [evidence/ws/probe-results.json#WS-014](evidence/ws/probe-results.json) (WS-014), [evidence/android/process-death.png](evidence/android/process-death.png)

**Relevant files:** `apps/backend/src/modules/game/game.gateway.ts:73-92`, `apps/mobile/src/components/ConnectionGuard.tsx`

**Root cause (confirmed):** Identity bound to the transport connection.

**Recommended solution:** Minimum for 1.0: when a seated player leaves after the flip, end the match for the room with a clear result («رفیقت از میز پاشد») instead of continuing. Next step: persistent playerId (localStorage) sent in the handshake, a 30–60 s grace before removal, and resume of state plus the private gol location.

**Acceptance criteria:** After a disconnect the remaining players see a terminal state within 2 s and cannot keep scoring; reconnecting players are not added to started matches.

**Regression tests:** WS-014 and WS-009 automated; device background/kill tests.

---

### QA-008 — Join validation trusts the client: a 2-seat table can be overfilled and started matches can be joined

| Field | Value |
|---|---|
| Category | Confirmed bug |
| Severity | **P1** |
| Confidence | High |
| Platform | All (backend) |
| Screen / feature | Room joining |
| Test environment | Local NestJS backend built from the working tree (HEAD 808d8c9 + uncommitted changes), isolated Redis on :6390, driven by docs/qa/tools/ws-probe.mjs with independent Socket.IO clients |
| Frequency | 100% |
| Must fix before release | No |
| Estimated effort | S (2–3 h) |
| Dependencies | QA-003 for atomicity. |

**Reproduction steps**
1. Seat A and B in a 2-player table.
2. A third client sends game:room:join with gameSize 6 and team teamA.
3. Separately, join a match that already flipped; send team "teamC".

**Expected:** Capacity comes from the stored room; started rooms reject joins; unknown teams get a typed error.

**Actual:** The third player was admitted: teamA had 2 members in a 2-player room (WS-007). Joining a started match succeeded (WS-009). "teamC" produced "Internal server error" (WS-010).

**User impact:** Broken tables with extra seats; strangers dropping into running matches through old links.

**Technical impact:** joinGameRoomWithId uses the payload gameSize for capacity; team only IsString-validated.

**Evidence:** [evidence/ws/probe-results.json#WS-007](evidence/ws/probe-results.json) (WS-007), [evidence/ws/probe-results.json#WS-009](evidence/ws/probe-results.json) (WS-009), [evidence/ws/probe-results.json#WS-010](evidence/ws/probe-results.json) (WS-010)

**Relevant files:** `apps/backend/src/modules/game/game.service.ts:186-217`, `apps/backend/src/modules/game/dto/join-game-room.dto.ts`

**Root cause (confirmed):** Capacity and phase checks use client data.

**Recommended solution:** Use gameState.gameSize; reject if currentTurn is set; IsIn(['teamA','teamB']); reject if the socket is already seated.

**Acceptance criteria:** WS-007, WS-009, WS-010 pass.

**Regression tests:** Join tests for full, started and unknown-team cases.

---

### QA-024 — Store submission materials are missing

| Field | Value |
|---|---|
| Category | Missing requirement |
| Severity | **P1** |
| Confidence | High |
| Platform | Cafe Bazaar / stores |
| Screen / feature | Release |
| Test environment | Static code inspection of the working tree |
| Frequency | — |
| Must fix before release | **Yes** |
| Estimated effort | S (0.5–1 day) |
| Dependencies | None |

**Reproduction steps**
1. Search the repo and docs for privacy policy, store listing, support contact.

**Expected:** Privacy policy URL, Persian short and full descriptions, 4–8 phone screenshots, support email or phone, content rating answers.

**Actual:** Only icons and design previews exist (docs/previews). No privacy policy, listing copy, support contact or rating notes. Current Cafe Bazaar requirements (target SDK, policy pages) were not checked online during this audit.

**User impact:** Submission will be rejected or delayed.

**Technical impact:** —

**Evidence:** `docs/previews/`

**Relevant files:** `docs/`

**Root cause (confirmed):** Not prepared yet.

**Recommended solution:** Write a one-page privacy policy (no accounts; socket id; optional analytics), the listing copy, 5 screenshots from evidence-quality captures, and confirm Bazaar's current target-SDK rule in the developer panel.

**Acceptance criteria:** All Bazaar listing fields filled; privacy URL live.

**Regression tests:** —

---

### QA-010 — Sticky "you must play empty" toast outlives its round and match, and covers the room-code copy button

| Field | Value |
|---|---|
| Category | Confirmed bug |
| Severity | **P2** |
| Confidence | High |
| Platform | Android (mobile UI) |
| Screen / feature | Toasts / invite panel / gameplay guidance |
| Test environment | Pixel 3a API 33 (arm64) emulator, 1080×2220 @440dpi, gesture nav; debug APK built from the working tree (1.10.1 / 11001) pointed at the local backend |
| Frequency | Reproduced 3/3 sessions |
| Must fix before release | No |
| Estimated effort | S (1–2 h) |
| Dependencies | None |

**Reproduction steps**
1. Play a bot match until the bot asks you to play empty.
2. Let the bot guess on its own (12 s) instead of acting.
3. Observe the next rounds; leave the table and create a new one.

**Expected:** The toast closes when the request ends, the round changes or the room is left.

**Actual:** «شما باید خالی بازی کنید» stayed on screen while the player was guessing in rounds 2–4. It then appeared over the new table's invite panel, hiding the «کپی» code button.

**User impact:** Wrong instruction during guessing; the copy-code action is hidden right when inviting a friend.

**Technical impact:** Toast is shown as persistent (showToast(..., true, REQUESTED_EMPTY_PLAY)) and only dismissed in handleEmitPlaying; ToastProvider lives above the routes.

**Evidence:** [evidence/android/bot-04-hid.png](evidence/android/bot-04-hid.png), [evidence/android/bot-reveal-contact.png](evidence/android/bot-reveal-contact.png), [evidence/android/mp-02-invite.png](evidence/android/mp-02-invite.png)

**Relevant files:** `apps/frontend/src/hooks/useGameControls.ts:169-179`, `apps/mobile/src/app.tsx:30`, `apps/mobile/src/pages/Home.tsx:46-52`

**Root cause (confirmed):** Sticky toast without lifecycle cleanup.

**Recommended solution:** Dismiss Toasts.REQUESTED_EMPTY_PLAY when round changes, on GUESS_LOCATION_RESULT, and when leaving the room (Home reset). Consider dropping the toast entirely in mobile, which already shows «گل رو کجا قایم می‌کنی؟».

**Acceptance criteria:** The toast never shows outside the round that requested it; the invite panel is never covered.

**Regression tests:** Device test: bot auto-guess, then new table.

---

### QA-013 — Bot guesses on its own after 12 s with no visible timer, and keeps playing while the app is in the background

| Field | Value |
|---|---|
| Category | UX issue |
| Severity | **P2** |
| Confidence | High |
| Platform | All |
| Screen / feature | Bot mode |
| Test environment | Pixel 3a API 33 (arm64) emulator, 1080×2220 @440dpi, gesture nav; debug APK built from the working tree (1.10.1 / 11001) pointed at the local backend |
| Frequency | 100% |
| Must fix before release | No |
| Estimated effort | S–M |
| Dependencies | None |

**Reproduction steps**
1. Start a bot match; when asked to hide, wait 12 s.
2. Background the app for 20 s mid-match.

**Expected:** A visible countdown before an automatic move, and the bot pauses while the player is away.

**Actual:** The bot guessed and scored with no warning (round advanced while the player was deciding). In the background the bot kept taking turns (round 3→4, score 1:2).

**User impact:** Feels unfair; free points for the bot.

**Technical impact:** BOT_GUESS_FALLBACK_DELAY 12 s in the gateway; no pause signal from the client.

**Evidence:** [evidence/android/bot-04-hid.png](evidence/android/bot-04-hid.png), [evidence/android/life-01-resume-20s.png](evidence/android/life-01-resume-20s.png)

**Relevant files:** `apps/backend/src/modules/game/game.gateway.ts:37-41,343-389`

**Root cause (confirmed):** Design choice without UI.

**Recommended solution:** Show a short countdown ring on the hide dock when the bot is waiting; extend the fallback (e.g. 20 s); stop the bot timers while the human is backgrounded (send a pause event on appStateChange).

**Acceptance criteria:** The player always sees time running out; no bot points accrue while the app is in the background.

**Regression tests:** Bot timing probe; device background test.

---

### QA-018 — Automated coverage is minimal and the existing suites are broken

| Field | Value |
|---|---|
| Category | Technical debt |
| Severity | **P2** |
| Confidence | High |
| Platform | Repo / CI |
| Screen / feature | Tests / lint |
| Test environment | Static code inspection of the working tree |
| Frequency | 100% |
| Must fix before release | No |
| Estimated effort | M (1–2 days for the core regression suite) |
| Dependencies | WP-1 changes |

**Reproduction steps**
1. npx nx run-many -t test
2. npx nx run-many -t lint
3. tsc --noEmit for each app

**Expected:** Green tests covering rules, scoring, rooms, codes, concurrency; lint passes.

**Actual:** backend: 0 tests ("No tests found", exit 1). frontend: 0 tests (exit 1). mobile: 9 tests pass, but roomCode.spec.ts imports vitest under Jest, so the suite fails. `nx lint mobile` hung for over 20 minutes (lints android/ build output). Lint errors in config files only (13). Typecheck passes for all apps.

**User impact:** Every defect in this report could regress unnoticed.

**Technical impact:** No CI safety net for the multiplayer server.

**Evidence:** [evidence/checks/test.log](evidence/checks/test.log), [evidence/checks/lint.log](evidence/checks/lint.log), [evidence/checks/lint-mobile-src.log](evidence/checks/lint-mobile-src.log), [evidence/checks/typecheck-mobile.log](evidence/checks/typecheck-mobile.log)

**Relevant files:** `apps/backend/jest.config.ts`, `apps/mobile/src/utils/roomCode.spec.ts`, `apps/mobile/eslint.config.js`

**Root cause (confirmed):** —

**Recommended solution:** Switch roomCode.spec to Jest globals; ignore android/ in mobile ESLint; add backend integration tests that start the gateway against an ephemeral Redis and port the probe scenarios.

**Acceptance criteria:** run-many test/lint/typecheck all green in under 2 minutes; probe scenarios in CI.

**Regression tests:** —

---

### QA-019 — Production hardening gaps: CORS *, mixed content allowed, backups on

| Field | Value |
|---|---|
| Category | Security risk |
| Severity | **P2** |
| Confidence | High |
| Platform | Android / backend |
| Screen / feature | Configuration |
| Test environment | Static code inspection of the working tree |
| Frequency | 100% |
| Must fix before release | No |
| Estimated effort | XS |
| Dependencies | None |

**Reproduction steps**
1. Read capacitor.config.ts, AndroidManifest.xml and game.gateway.ts.

**Expected:** Socket CORS limited to the web origin and https://localhost; allowMixedContent only in debug; allowBackup off or scoped.

**Actual:** Socket.IO cors origin "*". capacitor android.allowMixedContent: true in the shared config (its own comment says debug only). android:allowBackup="true".

**User impact:** Low today (no accounts or secrets), but it widens what a hostile page or network can do.

**Technical impact:** Mixed content lets an http:// resource load inside the https WebView.

**Evidence:** [evidence/android/apk-inspection.txt](evidence/android/apk-inspection.txt)

**Relevant files:** `apps/mobile/capacitor.config.ts`, `apps/mobile/android/app/src/main/AndroidManifest.xml`, `apps/backend/src/modules/game/game.gateway.ts:47-51`

**Root cause (confirmed):** Development defaults left in place.

**Recommended solution:** Set allowMixedContent from an env flag; restrict CORS origins; set allowBackup=false (nothing to back up).

**Acceptance criteria:** Release build config reviewed; WebView refuses http subresources.

**Regression tests:** Release smoke test.

---

### QA-014 — Mixed voice in microcopy: legacy formal web toasts and an untranslated server message

| Field | Value |
|---|---|
| Category | UX issue |
| Severity | **P3** |
| Confidence | High |
| Platform | Android |
| Screen / feature | Persian localization |
| Test environment | Pixel 3a API 33 (arm64) emulator, 1080×2220 @440dpi, gesture nav; debug APK built from the working tree (1.10.1 / 11001) pointed at the local backend |
| Frequency | 100% |
| Must fix before release | No |
| Estimated effort | S |
| Dependencies | None |

**Reproduction steps**
1. Play a bot match in Persian and in English.

**Expected:** One natural colloquial voice (as in the mobile.* strings); every server message localized.

**Actual:** Toasts from the shared web hook use a different, formal voice next to the poster copy: «شما باید خالی بازی کنید»، «حدس گل درست بود»، «دست گل نبود»، «اوستا گل رو پخش کن». They duplicate what the Reveal scene already says. The backend sends the hardcoded Persian «خالی بازی‌هاتون تموم شده.» to English users too.

**User impact:** The game's voice feels inconsistent; English players get Persian text.

**Technical impact:** Server strings are not keys.

**Evidence:** [evidence/android/bot-03-play.png](evidence/android/bot-03-play.png), [evidence/android/bot-guess-reveal-contact.png](evidence/android/bot-guess-reveal-contact.png)

**Relevant files:** `apps/frontend/src/hooks/useGameControls.ts`, `apps/backend/src/modules/game/game.gateway.ts:287-289`, `apps/frontend/public/locales/fa/translation.json`

**Root cause (confirmed):** Mobile reuses web hooks that raise their own toasts.

**Recommended solution:** Let mobile opt out of the web toasts (or map them to mobile.* keys in the same voice); send a type code from the server and translate on the client.

**Acceptance criteria:** No formal «شما … کنید» strings in the mobile UI; English shows English.

**Regression tests:** Copy review pass.

---

### QA-016 — Ready stamp covers the opponent's face

| Field | Value |
|---|---|
| Category | Visual defect |
| Severity | **P3** |
| Confidence | High |
| Platform | Android |
| Screen / feature | Table / ready state |
| Test environment | Pixel 3a API 33 (arm64) emulator, 1080×2220 @440dpi, gesture nav; debug APK built from the working tree (1.10.1 / 11001) pointed at the local backend |
| Frequency | 100% |
| Must fix before release | No |
| Estimated effort | XS |
| Dependencies | None |

**Reproduction steps**
1. Seat an opponent who is ready.

**Expected:** The «پایه‌ست» stamp sits on the table or shoulder, keeping the face and hands readable.

**Actual:** The stamp covers the mouth and moustache at every tested size (320×568 → 412×914 and 1080×2220).

**User impact:** The character's face, the strongest brand element on the table, is hidden at the moment players look at it.

**Technical impact:** —

**Evidence:** [evidence/android/bot-01-joined.png](evidence/android/bot-01-joined.png), [evidence/layout/layout-contact.png](evidence/layout/layout-contact.png)

**Relevant files:** `apps/mobile/src/components/Seat.tsx`, `apps/mobile/src/styles.css`

**Root cause (confirmed):** Stamp anchored to the rival portrait centre.

**Recommended solution:** Anchor the stamp to the chest/table edge.

**Acceptance criteria:** Face and hands fully visible with the stamp.

**Regression tests:** Screenshot check at the six target sizes.

---

### QA-017 — Thin red band above the table scene on short screens

| Field | Value |
|---|---|
| Category | Visual defect |
| Severity | **P3** |
| Confidence | Medium |
| Platform | Android |
| Screen / feature | Table layout |
| Test environment | Pixel 3a API 33 (arm64) emulator, 1080×2220 @440dpi, gesture nav; debug APK built from the working tree (1.10.1 / 11001) pointed at the local backend |
| Frequency | 2/2 short sizes; not seen at 412×914 or 1080×2220 |
| Must fix before release | No |
| Estimated effort | XS |
| Dependencies | None |

**Reproduction steps**
1. Set the display to 320×568 or 360×640 dp; open a table.

**Expected:** The scene covers the full screen.

**Actual:** A ~4–5 dp strip of the native #A63232 background shows above the wall.

**User impact:** Looks unfinished on small phones.

**Technical impact:** Likely the --vh based scene height rounding.

**Evidence:** [evidence/layout/table-360x640.png](evidence/layout/table-360x640.png), [evidence/layout/table-320x568.png](evidence/layout/table-320x568.png)

**Relevant files:** `apps/mobile/src/styles.css`

**Root cause (confirmed):** Suspected height calculation.

**Recommended solution:** Pin .table-scene to inset:0 (or 100dvh) and paint the wall colour behind it.

**Acceptance criteria:** No background strip at any target size.

**Regression tests:** Layout screenshots.


## Suspected problems and unverified requirements

### QA-009 — Room-code rate limit is per IP address, so users behind a proxy or carrier NAT share one bucket

| Field | Value |
|---|---|
| Category | Suspected bug |
| Severity | **P1** |
| Confidence | High locally; production topology unverified |
| Platform | All (backend) |
| Screen / feature | Joining by code |
| Test environment | Local NestJS backend built from the working tree (HEAD 808d8c9 + uncommitted changes), isolated Redis on :6390, driven by docs/qa/tools/ws-probe.mjs with independent Socket.IO clients |
| Frequency | 100% once 40 lookups/min are reached from the shared address |
| Must fix before release | No |
| Estimated effort | S (2–4 h) |
| Dependencies | Confirm the production proxy setup. |

**Reproduction steps**
1. From one IP, a client sends 41 code lookups within a minute.
2. A different client from the same IP looks up a valid code.

**Expected:** Only the abusive client is limited.

**Actual:** The innocent client gets {type:"rate_limited"} for a valid code (WS-017). The key is client.handshake.address, which behind Coolify/Traefik is the proxy's address for everyone; Iranian mobile carriers also use heavy CGNAT.

**User impact:** At modest launch traffic, every player could see «یه کم صبر کن، بعد دوباره کد رو بزن.» when joining by code or opening invites by code.

**Technical impact:** The limiter counts every 6-digit getInfo and join, including the app's own room-page loads.

**Evidence:** [evidence/ws/probe-results-2.json#WS-017](evidence/ws/probe-results-2.json) (WS-017)

**Relevant files:** `apps/backend/src/modules/game/game.service.ts:500-512`, `apps/backend/src/modules/game/game.gateway.ts:123-126,261-264`

**Root cause (suspected):** Wrong rate-limit key.

**Recommended solution:** Key primarily on socket id (and a session token once QA-007 lands), add a looser per-IP ceiling (e.g. 600/min) read from X-Forwarded-For only when behind a trusted proxy, and count only failed lookups.

**Acceptance criteria:** Two clients behind one IP: one hitting the limit does not block the other; WS-017 passes.

**Regression tests:** Rate-limit probe.

---

### QA-023 — The production API's room-code support is unverified

| Field | Value |
|---|---|
| Category | Missing requirement |
| Severity | **P1** |
| Confidence | Unverified |
| Platform | Backend (production) |
| Screen / feature | Invitations |
| Test environment | Static code inspection of the working tree |
| Frequency | — |
| Must fix before release | **Yes** |
| Estimated effort | S |
| Dependencies | WP-1 |

**Reproduction steps**
1. docs/ANDROID.md says production must be redeployed before a store build receives roomCode.

**Expected:** The deployed API returns roomCode on create, resolves codes, and includes the room-code/expiry changes (currently uncommitted in game.service.ts).

**Actual:** Not tested. The backend changes that add codes are uncommitted in the working tree, and checking production would mean creating rooms there. If the old server is live, the panel shows «فعلاً آماده نیست. با لینک دعوت کن.» and join-by-code always fails.

**User impact:** Join-by-code, a headline feature of this build, may not work at all in production.

**Technical impact:** Client and server must ship together.

**Evidence:** `docs/ANDROID.md#Invitations`

**Relevant files:** `apps/backend/src/modules/game/game.service.ts`

**Root cause (suspected):** Deployment step pending.

**Recommended solution:** Commit, deploy the backend with WP-1 fixes, then run probe WS-016 against a staging copy and one manual create/join on production.

**Acceptance criteria:** Production create returns a 6-digit roomCode; Persian-digit join works from the store build.

**Regression tests:** Post-deploy smoke test.

---

### QA-020 — Matchmaking and cleanup scan every key with Redis KEYS

| Field | Value |
|---|---|
| Category | Performance issue |
| Severity | **P2** |
| Confidence | Medium (architectural; not load-tested) |
| Platform | Backend |
| Screen / feature | Quick match / cleanup |
| Test environment | Static code inspection of the working tree |
| Frequency | Every quick match |
| Must fix before release | No |
| Estimated effort | S–M |
| Dependencies | QA-003 |

**Reproduction steps**
1. Read findRoomWithFewestRemainingPlayers and removeInActiveRooms.

**Expected:** O(1)–O(log n) lookup of open rooms; frequent cleanup.

**Actual:** Every quick match runs KEYS game:* and loads every room JSON; cleanup runs every 4 h. Abandoned rooms live up to ~4.5 h; KEYS blocks Redis as rooms grow.

**User impact:** Latency spikes and stalls for everyone at launch peaks.

**Technical impact:** Blocking command on the single Redis used for all state.

**Evidence:** [evidence/ws/probe-summary.txt](evidence/ws/probe-summary.txt)

**Relevant files:** `apps/backend/src/modules/game/game.service.ts:35-93,522-575`

**Root cause (suspected):** Simple implementation.

**Recommended solution:** Keep a Redis set or sorted set of open rooms per size; set EXPIRE on game keys (refresh on write); run cleanup every few minutes with SCAN.

**Acceptance criteria:** Quick match under 50 ms p95 with 10k stale rooms in Redis.

**Regression tests:** Small load script with seeded rooms.

---

### QA-021 — Frame pacing below 60 fps during gameplay on the emulator

| Field | Value |
|---|---|
| Category | Performance issue |
| Severity | **P2** |
| Confidence | Low–Medium (emulator GPU, needs a real mid-range phone) |
| Platform | Android |
| Screen / feature | Rendering |
| Test environment | Pixel 3a API 33 (arm64) emulator, 1080×2220 @440dpi, gesture nav; debug APK built from the working tree (1.10.1 / 11001) pointed at the local backend |
| Frequency | Continuous |
| Must fix before release | No |
| Estimated effort | S to measure; S–M to fix |
| Dependencies | Physical device |

**Reproduction steps**
1. 10-minute gameplay soak on the emulator; dumpsys gfxinfo.

**Expected:** Most frames under 16.7 ms on a mid-range device.

**Actual:** 35,675 frames: p50 20 ms, p90 24 ms, p95 26 ms, p99 48 ms, 20.4% janky (frame deadline missed). Memory flat at 99.4–101.2 MB PSS over 10 min (no leak trend).

**User impact:** Possible stutter on low-end phones common in Iran.

**Technical impact:** Full-screen grain overlay, idle hand animations and poster bursts repaint continuously.

**Evidence:** [evidence/perf/gfxinfo-soak.txt](evidence/perf/gfxinfo-soak.txt), [evidence/perf/soak-meminfo.txt](evidence/perf/soak-meminfo.txt)

**Relevant files:** `apps/mobile/src/styles.css`, `apps/mobile/src/app.tsx (.grain)`

**Root cause (suspected):** Unconfirmed; emulator rendering is not representative.

**Recommended solution:** Measure on a real low/mid device first; if confirmed, make the grain static (no animation) and pause idle animations off-screen.

**Acceptance criteria:** p90 ≤ 16.7 ms on the reference device.

**Regression tests:** gfxinfo capture in the release checklist.

---

### QA-022 — Team spread phase (4/6 players) advances on each client's local timer

| Field | Value |
|---|---|
| Category | Suspected bug |
| Severity | **P2** |
| Confidence | Medium (static inspection only) |
| Platform | All |
| Screen / feature | 4/6-player gameplay |
| Test environment | Static code inspection of the working tree |
| Frequency | Not executed |
| Must fix before release | No |
| Estimated effort | M |
| Dependencies | QA-002 |

**Reproduction steps**
1. Read useGameControls PLAYER_FILL_HAND handling.

**Expected:** The phase change from SPREADING to PLAYING is decided by the server and sent to all clients.

**Actual:** Each client sets PLAYING after a local 10 s timeout counted from the fill events it saw. The effect re-subscribes on every gameState change (off() removes all listeners). A client that misses an event, reconnects, or changes state mid-timer can stay in SPREADING or advance at a different time.

**User impact:** Possible desynced 4/6-player tables (one player cannot act).

**Technical impact:** Phase is client-derived.

**Evidence:** `apps/frontend/src/hooks/useGameControls.ts:282-304`

**Relevant files:** `apps/frontend/src/hooks/useGameControls.ts`

**Root cause (suspected):** No server phase (see QA-002).

**Recommended solution:** Server-driven phase transitions (part of WP-1); emit a phase event when the spread completes.

**Acceptance criteria:** A 4-player match over four independent clients completes with identical phases on all clients.

**Regression tests:** 4-player probe (to be written).

---

### QA-025 — Keep-screen-awake is dropped on resume until the next state change

| Field | Value |
|---|---|
| Category | Suspected bug |
| Severity | **P3** |
| Confidence | Medium (static) |
| Platform | Android |
| Screen / feature | Lifecycle |
| Test environment | Static code inspection of the working tree |
| Frequency | Not executed |
| Must fix before release | No |
| Estimated effort | XS |
| Dependencies | None |

**Reproduction steps**
1. Background the app mid-match and return; wait without any game event.

**Expected:** Keep-awake is restored on resume while a match is running.

**Actual:** appStateChange sets keep-awake false on pause, but resume never sets it back; GameRoom only re-applies it when gameState or phase changes.

**User impact:** The screen can dim while waiting for the opponent.

**Technical impact:** —

**Evidence:** `apps/mobile/src/native/index.ts:61-74`, `apps/mobile/src/pages/GameRoom.tsx:106-112`

**Relevant files:** `apps/mobile/src/native/index.ts`

**Root cause (suspected):** Missing resume branch.

**Recommended solution:** On resume, re-apply keep-awake if a match is in progress.

**Acceptance criteria:** Screen stays on after resume for 2+ minutes of opponent thinking.

**Regression tests:** Device test.


## Improvement opportunities

### QA-011 — No rematch after a friend match

| Field | Value |
|---|---|
| Category | Missing requirement |
| Severity | **P2** |
| Confidence | High |
| Platform | All |
| Screen / feature | Game over / replayability |
| Test environment | Pixel 3a API 33 (arm64) emulator, 1080×2220 @440dpi, gesture nav; debug APK built from the working tree (1.10.1 / 11001) pointed at the local backend |
| Frequency | 100% |
| Must fix before release | No |
| Estimated effort | M (1 day) |
| Dependencies | QA-002 (phase/finished state). |

**Reproduction steps**
1. Finish a match against an invited friend.

**Expected:** «یه دست دیگه!» keeps the same players at the same table.

**Actual:** Only «برگرد دم در». Rematch exists for bot matches only. Friends must create a new table and reshare a new code.

**User impact:** The strongest replay moment (just played with a friend) ends in friction.

**Technical impact:** The server has no reset for a room; the room is left with final scores.

**Evidence:** [evidence/android/mp-05-finished.png](evidence/android/mp-05-finished.png)

**Relevant files:** `apps/mobile/src/components/GameOver.tsx`, `apps/backend/src/modules/game/game.service.ts`

**Root cause (confirmed):** Not implemented.

**Recommended solution:** Server event to reset a finished room (scores, round, readiness, phase) keeping seats; GameOver shows rematch for everyone, starts when all are ready.

**Acceptance criteria:** Two friends can play three matches in a row without leaving the table; previous state never leaks.

**Regression tests:** Rematch probe: state reset, coin-flip lock key reset.

---

### QA-012 — No rules or onboarding in the app

| Field | Value |
|---|---|
| Category | UX issue |
| Severity | **P2** |
| Confidence | High |
| Platform | Android |
| Screen / feature | Onboarding |
| Test environment | Pixel 3a API 33 (arm64) emulator, 1080×2220 @440dpi, gesture nav; debug APK built from the working tree (1.10.1 / 11001) pointed at the local backend |
| Frequency | 100% |
| Must fix before release | No |
| Estimated effort | S–M (1 day incl. copy and art) |
| Dependencies | Art direction |

**Reproduction steps**
1. Fresh install, open the app, look for how to play.

**Expected:** A short, skippable "how to play" (hide, guess, پوچ, جفت پوچ, خالی بازی, team spread in 4/6).

**Actual:** None on mobile. The web keyboard-help modal is not used. Terms like «یه دور خالی بازی کن», «این پوچه», «جفت پوچ» and the 4/6-player spread phase are never explained; the empty-play limit (1 per round in 2-player) is invisible until «خالی بازی‌هاتون تموم شده.».

**User impact:** Players who know the street game still don't know the app's mechanics; confusion in the first match.

**Technical impact:** —

**Evidence:** [evidence/android/coldstart-6.png](evidence/android/coldstart-6.png), [evidence/android/bot-guess-reveal-contact.png](evidence/android/bot-guess-reveal-contact.png)

**Relevant files:** `apps/mobile/src/pages/Home.tsx`, `apps/mobile/src/components/ActionDock.tsx`

**Root cause (confirmed):** Not implemented.

**Recommended solution:** A 3-card poster-style "how to play" reachable from Home and Settings, shown once on first launch; show remaining empty plays on the button.

**Acceptance criteria:** A first-time tester can explain the guess/hide/empty-play rules after the cards.

**Regression tests:** First-run flag test.

---

### QA-015 — Players have no names in multiplayer

| Field | Value |
|---|---|
| Category | Product improvement |
| Severity | **P3** |
| Confidence | High |
| Platform | All |
| Screen / feature | Lobby / table |
| Test environment | Pixel 3a API 33 (arm64) emulator, 1080×2220 @440dpi, gesture nav; debug APK built from the working tree (1.10.1 / 11001) pointed at the local backend |
| Frequency | 100% |
| Must fix before release | No |
| Estimated effort | S–M |
| Dependencies | Server-side validation (QA-001 work package). |

**Reproduction steps**
1. Play an invited 2-player match.

**Expected:** Each seat shows a name (at least a chosen nickname).

**Actual:** Only «شما» under your hands; the human opponent has no label (bot shows «ربات»). The API accepts playerName but the app never sends one.

**User impact:** In 4/6-player tables you cannot tell who is who; weaker social feel.

**Technical impact:** —

**Evidence:** [evidence/android/mp-03-partner-joined.png](evidence/android/mp-03-partner-joined.png)

**Relevant files:** `apps/mobile/src/components/Seat.tsx`, `apps/backend/src/modules/game/dto/join-game-room.dto.ts`

**Root cause (confirmed):** Not implemented.

**Recommended solution:** Optional nickname on first launch (stored locally), sent on join, length-limited and sanitized server-side.

**Acceptance criteria:** Names appear on seats and in invite; invalid names are rejected.

**Regression tests:** Join with long/emoji/HTML names.


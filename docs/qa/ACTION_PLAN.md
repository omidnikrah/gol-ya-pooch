# Gol Ya Pooch — action plan

Prioritised remediation for the issues in [QA_REPORT.md](QA_REPORT.md) / [ISSUES.json](ISSUES.json). Effort is developer-days for one engineer who knows the codebase; uncertainty is roughly ±50%.

**Minimum to ship 1.0 safely: WP-1 → WP-4 (Phase 1), WP-5 → WP-8 (Phase 2), the QA-010 fix from WP-9, and Phase 4.** About **9–13 days** of work plus store review time.

The rule for every package: keep game rules, art direction and backend contracts as they are. The server enforces the rules the client already follows; nothing new is invented.

---

## Phase 1 — Release blockers

### WP-1 · Make the server authoritative

- **Objective:** only the right player, in the right room, in the right phase, can change game state, and every change is atomic and applied once.
- **Issues:** QA-001, QA-002, QA-003, QA-008 (and the server half of QA-022)
- **Priority:** P0
- **User impact:** stops cheating, double scoring, stuck lobbies, ghost players and post-game scoring.
- **Technical approach:**
  1. Actor = `client.id`. Look up the seat (`player:<id>` → room) in every handler. Ignore `playerId` in payloads as the actor; keep it only as the *target* (whose fist is guessed).
  2. Add `phase` (`waiting | ready | playing | spreading | finished`) to `GameState`. Transitions happen only on the server.
  3. Guard each event: guess requires phase `playing`, actor on the non-current team, target on the current team, `hand ∈ {left,right}`. Move requires actor = holder (or the game master giving to a teammate while spreading). Ready requires actor = that player. Flip requires both teams full and ready (fix `areTeamsReady` teamB). Join uses `gameState.gameSize`, rejects started rooms, already-seated sockets and unknown teams (`IsIn`).
  4. Serialise mutations per room. The backend runs as one process today, so use a per-room promise chain/mutex in `GameService`. If it scales out later, move to Redis `WATCH/MULTI` or a Lua script.
  5. Idempotency: include `round` in guess, playing and move payloads; drop stale ones. At `maxScores`, set `phase=finished`, emit `GAME_FINISHED` once, reject everything except leave and rematch.
  6. Replace generic `Error`/`TypeError` paths with typed `WsException({type})` so clients never see "Internal server error".
- **Estimated effort:** 3–5 days, including tests
- **Dependencies:** none. Do it before WP-3.
- **Scope:** `apps/backend/src/modules/game/*`, `libs/shared` (phase type, round on payloads), small client changes to send `round` and react to typed errors.
- **Acceptance criteria:** every FAIL among WS-002…WS-023 in [TEST_MATRIX.md](TEST_MATRIX.md) passes; WS-001, WS-015, WS-016, WS-018 and WS-020 still pass; concurrency probes pass 200/200.
- **Regression tests:** port [`tools/ws-probe.mjs`](tools/ws-probe.mjs) scenarios into Jest integration tests (gateway + ephemeral Redis), see WP-8.
- **Order:** 1

### WP-2 · Signed, correct release build

- **Objective:** a signed 1.10.1 (11001) APK/AAB built from the reviewed code.
- **Issues:** QA-004, QA-019, QA-005 (fingerprint part)
- **Priority:** P0
- **User impact:** the app can be installed and updated; invite links open the app.
- **Technical approach:** create the upload keystore outside the repo; add `signingConfigs.release` reading `keystore.properties`; make `allowMixedContent` debug-only; restrict Socket.IO CORS to the web origin and `https://localhost`; set `allowBackup=false`. Put the SHA-256 in `assetlinks.json` and configure the web host to serve `/.well-known/assetlinks.json` as `application/json`. Remove the stale root APK. Decide whether `yarn apk` should still auto-upload to VirusTotal.
- **Estimated effort:** 0.5–1 day + deploy
- **Dependencies:** keystore ownership decision. If Cafe Bazaar re-signs, add its certificate fingerprint as well.
- **Acceptance criteria:** `apksigner verify` passes; badging shows 11001/1.10.1 with INTERNET and VIBRATE; `curl -I …/assetlinks.json` returns JSON; `pm get-app-links` shows *verified* on a release install.
- **Regression tests:** RELEASE_CHECKLIST section R.
- **Order:** 2 (can run in parallel with WP-1)

### WP-3 · Deploy and verify the production backend

- **Objective:** production runs the same backend as the store build (room codes, expiry, WP-1 fixes).
- **Issues:** QA-023
- **Priority:** P1, release-blocking
- **Technical approach:** commit the working tree and deploy the backend. Run the probe suite against a staging copy with the production config, then do one manual create → code → join on production from two phones.
- **Estimated effort:** 0.5 day
- **Dependencies:** WP-1
- **Acceptance criteria:** production `game:room:created` contains a 6-digit `roomCode`; Persian-digit join works from the release APK.
- **Order:** 3

### WP-4 · Store submission materials

- **Objective:** a complete Cafe Bazaar listing.
- **Issues:** QA-024
- **Priority:** P1, release-blocking
- **Technical approach:** one-page Persian privacy policy (no accounts; socket ids; no personal data stored; contact); Persian short and long descriptions in the game's voice; 5 screenshots (home, team picker, invite, reveal, victory) captured from a release build; support email; content rating questionnaire; check Bazaar's current target-SDK and policy requirements in the developer panel.
- **Estimated effort:** 0.5–1 day
- **Dependencies:** WP-2 for the final screenshots
- **Acceptance criteria:** every required listing field filled; privacy URL live.
- **Order:** 4 (parallel)

---

## Phase 2 — Core reliability

### WP-5 · Handle disconnects honestly

- **Objective:** no match continues with an absent player, and nobody silently rejoins a running match.
- **Issues:** QA-007
- **Priority:** P1
- **Technical approach (1.0):** when a seated player disconnects after the flip, set `phase=finished` with reason `player_left` and broadcast it. The remaining players get a clear poster («رفیقت از میز پاشد») with *back home* and, when available, *new table*. After process death, show a one-line toast on Home («بازی قبلی تموم شد») instead of silence. **Post-release:** a persistent player token in the handshake, a 30–60 s grace period, and seat resume including the private gol.
- **Estimated effort:** 0.5–1 day (1.0 scope); 3–5 days for resume
- **Dependencies:** WP-1
- **Acceptance criteria:** WS-014 changes to "match ends for everyone within 2 s"; WS-009 rejected; device kill test shows the message.
- **Order:** 5

### WP-6 · Network-aware home and actions

- **Objective:** the app never freezes on bad networks.
- **Issues:** QA-006
- **Priority:** P1
- **Technical approach:** a connection badge on Home from `useSocket().isConnected`; create, join and bot use `emitWithAck` with an 8 s timeout (or `socket.volatile` plus a client timeout) and reset loading with a Persian retry message; no buffered actions fire after reconnect.
- **Estimated effort:** 0.5–1 day
- **Dependencies:** none
- **Acceptance criteria:** NET-02…NET-04 pass on the emulator and on one real phone on poor LTE.
- **Order:** 6

### WP-7 · Rate-limit key

- **Objective:** joining by code never locks out innocent players.
- **Issues:** QA-009
- **Priority:** P1
- **Technical approach:** limit per socket (later per player token); add a generous per-IP ceiling using `X-Forwarded-For` only from the trusted proxy; count only failed lookups.
- **Estimated effort:** 0.5 day
- **Dependencies:** confirm the production proxy headers
- **Acceptance criteria:** WS-017 passes.
- **Order:** 7

### WP-8 · Regression suite and working checks

- **Objective:** the fixes above stay fixed.
- **Issues:** QA-018
- **Priority:** P2 (required by the release gate)
- **Technical approach:** fix `roomCode.spec.ts` to use Jest globals; ignore `android/` in mobile ESLint; add a backend Jest integration project that boots the gateway on a random port with an ephemeral Redis (or ioredis-mock) and runs the WS scenarios: rules, scoring, rooms, codes, duplicate actions, concurrency, reconnect, match end, rematch. Wire `test`, `lint` and `typecheck` into the existing GitHub workflow.
- **Estimated effort:** 1–2 days
- **Dependencies:** WP-1 (tests assert the new behaviour)
- **Acceptance criteria:** `nx run-many -t test lint typecheck` green in CI under 3 minutes.
- **Order:** with WP-1

---

## Phase 3 — UX and production polish

### WP-9 · Gameplay UX fixes

| Issue | Change | Effort | Ship in 1.0? |
|---|---|---|---|
| QA-010 | Dismiss the "play empty" toast on round change, guess result and room exit | 1–2 h | **Yes** |
| QA-013 | Countdown ring while the bot waits for the hide; pause bot timers while backgrounded; fallback 20 s | 0.5 day | Should |
| QA-012 | Three poster cards «چطوری بازی کنیم؟» from Home and Settings, shown once; remaining empty plays on the button | 1 day | Should |
| QA-011 | Rematch for friend tables (server reset of a finished room) | 1 day | Should |
| QA-014 | Mobile opts out of the legacy web toasts; server sends type codes, not Persian text | 0.5 day | Should |
| QA-016 | Move the «پایه‌ست» stamp off the face | 1 h | Should |
| QA-017 | Fill the red strip on short screens | 1 h | Should |
| QA-025 | Re-apply keep-awake on resume | 30 min | Should |

- **Acceptance criteria:** the device tests in TEST_MATRIX (AND-06, AND-08, AND-09, MP-02, LAY-01/02) pass; copy review signed off against `docs/ART_DIRECTION.md`.

### WP-10 · Performance and scalability checks

- **Issues:** QA-021, QA-020
- **Technical approach:** profile a release build on a low/mid-range phone (gfxinfo, 30-min soak). If p90 > 16.7 ms, make the grain overlay static and pause idle animations off-screen. Replace `KEYS game:*` with an open-room set per size and give game keys a TTL.
- **Estimated effort:** 0.5 day measurement; 0.5–1 day fixes
- **Acceptance criteria:** p90 frame time ≤ 16.7 ms on the reference phone; quick match p95 < 50 ms with 10k stale rooms.

---

## Phase 4 — Final release verification

1. Re-run [`tools/ws-probe.mjs`](tools/ws-probe.mjs) against staging: all scenarios PASS.
2. Two physical phones (one low-end) on real mobile data: full 2-player match by code, by link (cold and warm), and quick match; one full bot match; one 4-player match with four clients.
3. Lifecycle on device: background 2 min, lock/unlock, Wi-Fi→LTE switch, process kill. Expected behaviour as in WP-5/WP-6.
4. Release APK: signature, version, permissions, App Links verified, no debug flags.
5. 30-minute soak on the reference phone: memory flat, no ANR, frame pacing measured.
6. Walk [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) and tick every box.

**Effort:** 1–1.5 days.

---

## Phase 5 — Post-release backlog

- Seat resume with a persistent player token and grace period (rest of QA-007).
- Player nicknames on seats (QA-015).
- Crash and error reporting for the Android build (none today).
- Smarter, non-random bot difficulty and bot "tells" for fun.
- Automated 4/6-player synchronisation probe and spread-phase server events (QA-022 full).
- Dependency audit and update policy.

# Gol Ya Pooch — test matrix

Audit date 2026-12-22 · code `808d8c9` + uncommitted working tree · app 1.10.1 (11001).

Environments:
- **LOCAL-WS**: local backend built from the working tree, isolated Redis (:6390), independent Socket.IO clients from [`tools/ws-probe.mjs`](tools/ws-probe.mjs) and [`tools/partner.mjs`](tools/partner.mjs).
- **EMU**: Pixel 3a API 33 arm64 emulator (1080×2220 @440, gesture nav, emulator audio disabled), debug APK built from the working tree, pointed at LOCAL-WS.
- **STATIC**: file and artifact inspection.

Statuses: PASS · FAIL · BLOCKED · NOT TESTED · NOT APPLICABLE. Nothing that was not executed is marked PASS.

## Result counts

| Status | Count |
|---|---|
| PASS | 38 |
| FAIL | 35 |
| BLOCKED | 2 |
| NOT TESTED | 22 |
| NOT APPLICABLE | 1 |
| **Total** | **98** |

## Multiplayer protocol and server authority (LOCAL-WS)

| ID | Category | Preconditions | Steps | Expected | Actual | Status | Evidence |
|---|---|---|---|---|---|---|---|
| WS-001 | Gameplay / sync | 2 clients seated, ready | Play a full match, random right/wrong guesses, compare both clients' payloads every round | Identical events on both; score follows rules; ends at 9 | 16 guesses, 7:9, no divergence, one finish | PASS | [ws/probe-results.json](evidence/ws/probe-results.json) |
| WS-002 | Security | Match running | Socket outside the room guesses | Rejected | Score changed 0:0→0:1 | FAIL (QA-001) | same |
| WS-003 | Rules | Match running | Hider guesses its own gol | Rejected (not its turn) | Accepted, hider scored | FAIL (QA-002) | same |
| WS-004 | Security | Match running | Guesser moves the gol, then guesses it; hides gol on a fake player | Rejected | Forced correct guess; won 9:0 | FAIL (QA-001) | same |
| WS-005 | Idempotency | Match running | Same guess emitted twice | Processed once | Two results, round +2 | FAIL (QA-003) | same |
| WS-006 | Match completion | Match running | Play past 9 points | Room closes at 9 | Score reached 25:0; 17 GAME_FINISHED | FAIL (QA-002) | same |
| WS-007 | Rooms | 2-seat table full | 3rd client joins with gameSize 6 | Rejected (full) | Admitted (teamA 2 in a 2-seat room) | FAIL (QA-008) | same |
| WS-008 | Rooms | 4-seat table | Same socket joins teamA and teamB at once | One seat | One seat (the first write was lost, not rejected) | PASS (see QA-003) | same |
| WS-009 | Rooms | Match started | New client joins | Rejected | Admitted | FAIL (QA-008) | same |
| WS-010 | Validation | — | Join team "teamC"; guess hand "middle" | Typed errors | "Internal server error"; "middle" scored | FAIL (QA-002, QA-008) | same |
| WS-011 | Rules | B not ready | Guess before flip | Rejected | "Teams are not ready!" | PASS | same |
| WS-012 | Rules | Only A ready | Coin flip | Rejected | Flip started with B not ready | FAIL (QA-002) | same |
| WS-013 | Security | Seated | A readies B | Rejected | B marked ready | FAIL (QA-001) | same |
| WS-014 | Reconnect | Match running | Holder disconnects; other keeps playing; holder rejoins | Match ends or resumes | Seat dropped; solo scoring continued; rejoined as new player | FAIL (QA-007) | same |
| WS-015 | Race | All ready | Both clients flip at once | One start | One start, one typed rejection | PASS | same |
| WS-016 | Room codes | — | Create; resolve code in Latin, Persian, Arabic digits, with spaces; unknown code | All resolve to the UUID; unknown → game_not_found | All resolved; UUID never used as code | PASS | same |
| WS-017 | Rate limit | — | 41 lookups from one IP, then a valid lookup from another client on that IP | Only the abuser limited | Innocent client rate_limited | FAIL (QA-009) | [ws/probe-results-2.json](evidence/ws/probe-results-2.json) |
| WS-018 | Hidden info | Match running | Record every event the guesser receives | No live gol location | None received | PASS | [ws/probe-results.json](evidence/ws/probe-results.json) |
| WS-019 | Security | Match running | Outsider spends empty-play budget | Rejected | Budget spent; guesser hit the limit | FAIL (QA-001) | same |
| WS-020 | Bot | — | Full match vs bot with scripted human | Finishes, no stalls | 18 rounds, 55 s, 8:9, no stalls | PASS | [ws/probe-results-bot.json](evidence/ws/probe-results-bot.json) |
| WS-021 | Race | 4-seat table | Two sockets join at once (20 runs) | Both kept | A player lost in 20/20 | FAIL (QA-003) | [ws/probe-results-2.json](evidence/ws/probe-results-2.json) |
| WS-022 | Validation | All ready, no flip | Guess | Typed error | "Internal server error" | FAIL (QA-002) | [ws/probe-results-3.json](evidence/ws/probe-results-3.json) |
| WS-023 | Race | 2 seated | Both ready at once (20 runs) | Both ready, flip starts | One flag lost 20/20 → stuck lobby | FAIL (QA-003) | [ws/probe-results-ready.json](evidence/ws/probe-results-ready.json) |
| WS-024 | 4/6 players | 4 or 6 clients | Full 4- and 6-player matches incl. spread phase | Converge | — | NOT TESTED | — |
| WS-025 | Expiry | Room idle 30 min | Join by code | game_expired | — | NOT TESTED | — |
| WS-026 | Backend restart | Match running | Restart backend mid-match | Clients recover or see a clear end | — | NOT TESTED | — |
| WS-027 | Load | — | Concurrent rooms / soak on server | Stable | — | NOT TESTED | — |

## Android app (EMU)

| ID | Category | Preconditions | Steps | Expected | Actual | Status | Evidence |
|---|---|---|---|---|---|---|---|
| AND-01 | Install | Fresh emulator | adb install debug APK | Installs | Installed | PASS | — |
| AND-02 | Startup | Installed | Cold start, frames at 0.3–6 s | Branded splash → home, no blank frames | Splash then home; TotalTime 1202 ms; no blank frame seen | PASS | [coldstart-0.3.png](evidence/android/coldstart-0.3.png), [coldstart-6.png](evidence/android/coldstart-6.png) |
| AND-03 | Launcher | Installed | Inspect launcher icon/name, adaptive masks | Matches brand | — | NOT TESTED | — |
| AND-04 | Home | Launched | Inspect home | All actions visible and labelled | OK; no rules entry | PASS (see QA-012) | [coldstart-6.png](evidence/android/coldstart-6.png) |
| AND-05 | Bot | Home | Tap «با ربات», ready | Table, ready stamp, countdown, toss | Worked; stamp covers face | PASS (see QA-016) | [bot-01-joined.png](evidence/android/bot-01-joined.png), [bot-toss-contact.png](evidence/android/bot-toss-contact.png) |
| AND-06 | Bot hide | Bot requests empty play | Wait / choose hand | Clear time limit | Bot guessed after 12 s with no timer | FAIL (QA-013) | [bot-04-hid.png](evidence/android/bot-04-hid.png) |
| AND-07 | Bot guess | Guess turn | Tap fist, «همینه، رو کن!» | Reveal, score | Reveal sequence and score correct | PASS | [bot-guess-reveal-contact2.png](evidence/android/bot-guess-reveal-contact2.png) |
| AND-08 | Toasts | After bot auto-guess | Watch rounds 2–4, then new table | Stale toast gone | Toast persisted and covered «کپی» | FAIL (QA-010) | [mp-02-invite.png](evidence/android/mp-02-invite.png) |
| AND-09 | Empty play | Guess turn | Request empty play twice | Clear limit | Second press → «خالی بازی‌هاتون تموم شده.»; button stays enabled | FAIL (QA-012) | [bot-guess-reveal-contact.png](evidence/android/bot-guess-reveal-contact.png) |
| AND-10 | Lifecycle | Mid bot match | HOME 20 s, resume | Same state, connected | Same match, connected; bot kept playing | PASS (see QA-013) | [life-01-resume-20s.png](evidence/android/life-01-resume-20s.png) |
| AND-11 | Back | Mid match | Hardware back | Leave confirm | «از میز پاشی؟» dialog | PASS | [life-02-back-confirm.png](evidence/android/life-02-back-confirm.png) |
| AND-12 | Back | Dialog open | «پاشو از میز» | Home, room left | Home | PASS | — |
| AND-13 | Lifecycle | Mid match | HOME, am kill, relaunch | Resume or explain | Home, no message | FAIL (QA-007) | [process-death.png](evidence/android/process-death.png) |
| AND-14 | Lifecycle | — | Lock/unlock, share sheet, keyboard → system bars | Immersive restored | — | NOT TESTED | — |
| AND-15 | Settings | — | Open settings, toggle music/effects/vibration/language | Persist and apply | — | NOT TESTED | — |
| AND-16 | Audio / haptics | — | Effects, music ducking, vibration | Fire once, pause in background | Emulator had audio off; no haptics | NOT TESTED | — |
| AND-17 | Accessibility | — | TalkBack, font scale 1.3, contrast | Usable | — | NOT TESTED | — |
| AND-18 | Reduced motion | — | Remove animations setting | Reduced motion honoured | — | NOT TESTED | — |

## Invitations, codes and deep links

| ID | Category | Preconditions | Steps | Expected | Actual | Status | Evidence |
|---|---|---|---|---|---|---|---|
| INV-01 | Create | Home (EMU) | «میز بچین» → team → «بشین پای میز» | Waiting panel with 6-digit code | 636960 shown in Persian digits | PASS | [mp-02-invite.png](evidence/android/mp-02-invite.png) |
| INV-02 | Copy | Fresh launch | Panel shows «کپی» | Visible and works | Visible on fresh launch; hidden after a bot match | FAIL (QA-010) | [offline-recovery.png](evidence/android/offline-recovery.png) |
| INV-03 | Copy result | — | Tap copy, paste elsewhere | Code in clipboard | — | NOT TESTED | — |
| INV-04 | Share | — | «رفیقتو صدا کن» → Android sheet; inspect message | Persian text + code + https link | — | NOT TESTED | — |
| INV-05 | Release share URL | STATIC | Build release bundle; grep share origin | https://gol-ya-pooch.apps.omid.toys | Correct | PASS | — |
| INV-06 | Join by code | Independent client | Join device's table with Persian digits «۶۳۶۹۶۰» | Seated on teamB | Seated; device updated | PASS | [partner-match.log](evidence/ws/partner-match.log) |
| INV-07 | Code dialog | Home | «کد دارم», type 123456 | Numeric keypad, 6 boxes, Persian digits | As expected | PASS | [code-contact.png](evidence/android/code-contact.png) |
| INV-08 | Unknown code | Dialog | Submit unknown code | Friendly error | «این کد جور درنیومد» | PASS | same |
| INV-09 | Paste / Arabic keyboard | Dialog | Paste "۱۲۳ ۴۵۶" | Normalised | Covered by unit test only | NOT TESTED | — |
| INV-10 | Deep link cold | App closed | VIEW https://…/game/<uuid> | Opens table | Team picker for that table, 686 ms | PASS | [dl-01-coldstart-uuid.png](evidence/android/dl-01-coldstart-uuid.png) |
| INV-11 | Deep link warm | App open in another table | VIEW link | Leaves old table, opens new | — | NOT TESTED | — |
| INV-12 | App Links | — | pm get-app-links; live assetlinks.json | verified; JSON | 1024 unverified; live file is HTML | FAIL (QA-005) | [applinks.txt](evidence/android/applinks.txt) |
| INV-13 | No app installed | Browser | Open invite link | Web game opens | Web root returns 200; flow not played | NOT TESTED | — |
| INV-14 | Production codes | Production | Create → code → join | Works | Would create production state | BLOCKED (QA-023) | — |

## Full matches

| ID | Category | Preconditions | Steps | Expected | Actual | Status | Evidence |
|---|---|---|---|---|---|---|---|
| MP-01 | Multiplayer | EMU + independent client | Full 2-player match, device guesses each turn | Both see the same result | 9:5, 15 rounds; device and client agree | PASS | [mp-05-finished.png](evidence/android/mp-05-finished.png), [partner-match.log](evidence/ws/partner-match.log) |
| MP-02 | Rematch | Friend match finished | Look for rematch | «یه دست دیگه!» | Only «برگرد دم در» | FAIL (QA-011) | same |
| MP-03 | Bot | EMU | Full match vs bot on device | Finishes | Played several rounds on device; full match verified at protocol level (WS-020) | PASS | [bot-guess-reveal-contact2.png](evidence/android/bot-guess-reveal-contact2.png) |
| MP-04 | Bot rematch | Bot match finished | «یه دست دیگه!» | New clean match | Soak loop tapped rematch; not inspected frame by frame | NOT TESTED | — |

## Network resilience (EMU)

| ID | Category | Preconditions | Steps | Expected | Actual | Status | Evidence |
|---|---|---|---|---|---|---|---|
| NET-01 | Offline start | Airplane mode | Launch | Home loads from bundle | Home in 718 ms | PASS | [offline-contact.png](evidence/android/offline-contact.png) |
| NET-02 | Offline indicator | Offline | Look at home | Offline state shown | None | FAIL (QA-006) | same |
| NET-03 | Offline action | Offline | Quick match | Error and retry | Stuck «داریم جا پیدا می‌کنیم.», all buttons disabled for 50 s+ | FAIL (QA-006) | same |
| NET-04 | Recovery | After NET-03 | Network back | No surprise action | Joined a stranger's table ~1 min after the tap | FAIL (QA-006) | [offline-recovery.png](evidence/android/offline-recovery.png) |
| NET-05 | Latency/loss | — | 300–800 ms RTT, 5% loss, Wi-Fi→LTE switch | Playable, recovers | — | NOT TESTED | — |
| NET-06 | External runtime deps | STATIC | Grep bundle and index.html for remote assets | None required at runtime | Mobile loads nothing remote except the API; fonts bundled (web build loads Umami from a remote host) | PASS | — |
| NET-07 | Server unavailable | Backend down | Launch and act | Clear message | — | NOT TESTED | — |

## Layout (EMU, resized display)

| ID | Category | Preconditions | Steps | Expected | Actual | Status | Evidence |
|---|---|---|---|---|---|---|---|
| LAY-01 | 320×568 | — | Home and table | Nothing clipped | OK; red strip above table | FAIL (QA-017, P3) | [layout-contact.png](evidence/layout/layout-contact.png) |
| LAY-02 | 360×640 | — | Home and table | Nothing clipped | OK; red strip above table | FAIL (QA-017, P3) | [table-360x640.png](evidence/layout/table-360x640.png) |
| LAY-03 | 412×914 | — | Home and table | Nothing clipped | OK | PASS | [layout-contact.png](evidence/layout/layout-contact.png) |
| LAY-04 | 393×807 (default emulator) | — | All screens visited | Nothing clipped | OK; stamp over face | PASS (see QA-016) | [bot-01-joined.png](evidence/android/bot-01-joined.png) |
| LAY-05 | 360×800, 393×852, 430×932, cutouts | — | — | — | — | NOT TESTED | — |
| LAY-06 | 4/6-player seat rows | — | — | — | — | NOT TESTED | — |

## Performance (EMU, debug build)

| ID | Category | Preconditions | Steps | Expected | Actual | Status | Evidence |
|---|---|---|---|---|---|---|---|
| PERF-01 | Cold start | — | am start -W | < 2 s to first frame | 686–1202 ms (Activity TotalTime) | PASS | — |
| PERF-02 | Memory | Bot match | 10-min play soak, PSS every minute | No upward trend | 99.4–101.2 MB, flat | PASS | [soak-meminfo.txt](evidence/perf/soak-meminfo.txt) |
| PERF-03 | Frame timing | Same | gfxinfo | p90 ≤ 16.7 ms | p50 20 / p90 24 / p99 48 ms, 20.4% janky (emulator) | FAIL (QA-021, unconfirmed) | [gfxinfo-soak.txt](evidence/perf/gfxinfo-soak.txt) |
| PERF-04 | APK size | — | Size | Small | Debug 7.7 MB; stale release 3.7 MB | PASS | — |
| PERF-05 | Long soak | — | 30–60 min | Stable | Only 10 min run | NOT TESTED | — |
| PERF-06 | Release-equivalent device | Signed release, physical phone | — | — | No signed build | BLOCKED (QA-004) | — |

## Release build and configuration (STATIC)

| ID | Category | Steps | Expected | Actual | Status | Evidence |
|---|---|---|---|---|---|---|
| REL-01 | Signing | apksigner verify | Verifies | Unsigned; no signingConfig | FAIL (QA-004) | [apk-inspection.txt](evidence/android/apk-inspection.txt) |
| REL-02 | Version | aapt2 badging | 11001 / 1.10.1 | Root APK 1 / 1.0; source 11001 / 1.10.1 | FAIL (QA-004) | same |
| REL-03 | Permissions | badging | INTERNET, VIBRATE only | Correct in working tree; VIBRATE missing in root APK | PASS (working tree) | same |
| REL-04 | Cleartext | Manifest | Off in release | usesCleartextTraffic=false (debug override only) | PASS | same |
| REL-05 | Mixed content / backup / CORS | Config | Hardened | allowMixedContent true, allowBackup true, CORS * | FAIL (QA-019) | same |
| REL-06 | Endpoints | grep release bundle | Production API only | Only gol-ya-pooch-api.apps.omid.toys | PASS | — |
| REL-07 | Native libs / 16 KB pages | unzip -l | — | No .so files | NOT APPLICABLE | — |
| REL-08 | Debug logs | grep | No sensitive logs | Server logs socket ids only; no secrets | PASS | — |
| REL-09 | Store materials | Search repo | Privacy policy, listing, screenshots, support | Icons/previews only | FAIL (QA-024) | — |
| REL-10 | Hidden gol in payloads | WS-018 | Not sent to opponents | Not sent | PASS | — |

## Automated checks (STATIC)

| ID | Category | Steps | Expected | Actual | Status | Evidence |
|---|---|---|---|---|---|---|
| AUTO-01 | Unit tests | nx run-many -t test | Green | backend 0 tests, frontend 0 tests (exit 1); mobile 9 pass, 1 suite fails (vitest import) | FAIL (QA-018) | [test.log](evidence/checks/test.log) |
| AUTO-02 | Typecheck | tsc --noEmit (mobile, frontend, backend) | Clean | Clean | PASS | [typecheck-mobile.log](evidence/checks/typecheck-mobile.log) |
| AUTO-03 | Lint | nx run-many -t lint; eslint apps/mobile/src | Clean | Config-file errors; mobile target hangs; 2 fixable errors in GameRoom.tsx | FAIL (QA-018) | [lint.log](evidence/checks/lint.log), [lint-mobile-src.log](evidence/checks/lint-mobile-src.log) |
| AUTO-04 | Production web build | vite build (mobile) | Builds | Built in ~2 s, 478 kB JS | PASS | — |
| AUTO-05 | Android build | cap sync + assembleDebug | Builds | Built | PASS | — |
| AUTO-06 | Dependency audit | yarn npm audit | Reviewed | — | NOT TESTED | — |

## Not tested at all and why

- Physical Android devices, release-signed build on device: no device attached, no signing key.
- Real network shaping (latency, loss, Wi-Fi→LTE): no shaping tool configured on the emulator in this session.
- Audio, music and haptics: emulator started with audio disabled; emulator has no vibrator.
- 4- and 6-player matches: needs 4–6 coordinated clients through the spread phase; not scripted yet.
- Production API behaviour: testing would create rooms on the live service.
- Accessibility with TalkBack, font scaling, reduced motion: time.
- Launcher icon masks, share sheet, clipboard, warm deep link, settings sheet: time.

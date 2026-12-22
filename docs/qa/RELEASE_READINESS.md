# Gol Ya Pooch — release readiness

> **Update after remediation (2026-12-22): CONDITIONAL GO.** The P0 code issues are fixed and verified on the protocol suite and the emulator. The remaining release gates are owner items (signing, backend deploy, App Links, store materials, physical devices). See [REMEDIATION_PROGRESS.md](REMEDIATION_PROGRESS.md). The audit below is kept as it was.

**Verdict: NO-GO** for a public Cafe Bazaar release of the current build.
**Release confidence: low.** The core game loop works and looks great, but the multiplayer server isn't authoritative, its state isn't safe under concurrent actions, and there's no signed release build.

Audit date 2026-12-22 · code `808d8c9` + 97 uncommitted changes · app 1.10.1 (11001).
Details: [QA_REPORT.md](QA_REPORT.md) · [TEST_MATRIX.md](TEST_MATRIX.md) · [ACTION_PLAN.md](ACTION_PLAN.md) · [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) · [ISSUES.json](ISSUES.json) · [evidence/](evidence/)

## Issues by severity

| P0 | P1 | P2 | P3 | P4 | Total |
|---|---|---|---|---|---|
| 4 | 7 | 9 | 5 | 0 | 25 |

Release-blocking: QA-001, QA-002, QA-003, QA-004 (P0) and QA-023, QA-024 (P1 release requirements).

## Tests

98 scenarios: **38 PASS, 35 FAIL, 2 BLOCKED, 22 NOT TESTED, 1 NOT APPLICABLE** (73 executed).

## Most important risks

1. **The server takes the client's word for everything (QA-001, QA-002).** Any socket can guess for any room, move the hidden gol, ready other players, act out of turn, and keep scoring after the match ends. With a modified client a player can force a 9:0 win, and the web build makes that a devtools exercise.
2. **Lost updates (QA-003).** When both players tap "ready" at the same moment, one flag is lost and the lobby never starts (20/20 runs). Concurrent joins drop a player who still believes they're seated. A double-tapped guess counts twice.
3. **No signed build (QA-004).** The APK in the repo is unsigned and stale (versionCode 1, no VIBRATE), and the project has no release signing config.
4. **Fragile on real networks (QA-006, QA-007, QA-009).** Offline taps freeze the home screen with no way out. Any disconnect after the coin flip ends that player's match while the opponent can keep scoring alone. The code-lookup rate limit is keyed per IP, so behind a proxy or carrier NAT everyone could be locked out together.
5. **Invitations aren't production-verified (QA-005, QA-023).** App Links can't verify because production serves HTML for `assetlinks.json`, and the deployed API's room-code support is unconfirmed.

## Verified as working

- **Normal flows:** a full 2-player match between independent clients converged on identical events every round (WS-001), and a device vs independent-client match ended 9:5 with matching results (MP-01).
- **Bot:** a full bot match finished in 55 s with no stalls (WS-020). The bot's random choices don't leak the hidden gol.
- **Hidden information:** the guessing client never receives the live gol location (WS-018).
- **Room codes:** a 6-digit code is issued and resolves from Latin, Persian and Arabic digits, and with spaces. The UUID is never shown as the code (WS-016, INV-01, INV-06…08). The release bundle shares `https://gol-ya-pooch.apps.omid.toys` links.
- **Coin flip:** simultaneous requests produce exactly one start (WS-015).
- **Android shell:** branded cold start in 0.7–1.2 s with no blank frames. Back-button flow, leave confirmation, explicit-intent deep link cold start, offline launch, and a flat memory profile over a 10-minute soak (~100 MB PSS).
- **Visuals:** layouts hold at 320×568, 360×640 and 412×914. The art direction is consistent and strong across home, team picker, toss, reveal and victory.
- **Checks:** typecheck is clean for all apps, and production web and Android debug builds succeed.

## Not verified

Physical devices and a signed release build on a device, real network shaping, audio, music and haptics (the emulator had audio off), 4- and 6-player matches, production API behaviour, warm deep links and the share sheet, settings, accessibility (TalkBack, font scale, reduced motion), launcher icon masks, and 30–60 minute soaks. Reasons are listed at the end of [TEST_MATRIX.md](TEST_MATRIX.md).

## Scorecard

| Category | Score | Why |
|---|---|---|
| Core gameplay correctness | 4 | Legitimate play scores correctly (WS-001, MP-01), but rules are enforced only in the UI (QA-002) |
| Multiplayer reliability | 3 | Lost updates (QA-003) and unrecoverable disconnects (QA-007) |
| Bot gameplay | 6 | Always finishes and is fair; random guessing, silent 12 s auto-move, keeps playing in background (QA-013) |
| Room invitations and joining | 5 | Codes work end to end locally; App Links unverified, production unverified, rate-limit risk, copy button can be hidden |
| Native Android experience | 7 | Seamless startup, good back handling; silent process-death reset; many native paths untested |
| Network resilience | 3 | Offline actions hang (QA-006); no reconnection after the flip |
| Performance | 6 (emulator only) | Fast cold start, flat memory; frame pacing p90 24 ms on the emulator, real device unmeasured |
| Visual quality | 8 | Polished posters, hands grounded on the table; stamp over face and red strip on short screens |
| Brand consistency | 8 | Strong coffeehouse identity everywhere; legacy web toasts break the voice |
| Motion and game feel | 7 | Toss, iris reveal and victory feel good; audio and haptics not evaluated |
| Persian localization | 7 | Natural colloquial mobile copy; formal legacy toasts and an untranslated server string |
| Usability and onboarding | 5 | Clear primary actions; no rules or onboarding, unexplained "خالی بازی", no friend rematch |
| Security | 2 | Client-authoritative state, impersonation, CORS * (QA-001, QA-019) |
| Automated testing | 2 | 0 backend and 0 frontend tests; mobile suite fails; lint hangs (QA-018) |
| Store readiness | 2 | Unsigned, no privacy policy or listing (QA-004, QA-024) |

**Overall: about 5/10.** That average hides four P0 blockers, so treat it as NO-GO regardless of the score.

## Release gates

| Gate | Status |
|---|---|
| No unresolved P0 | ❌ 4 open |
| No P1 threatening essential journeys | ❌ QA-006, QA-007, QA-009 |
| Complete multiplayer match with independent clients | ✅ WS-001, MP-01 |
| Complete bot match | ✅ WS-020 (protocol), partial on device |
| Room creation, short-code join, invitations end to end | ⚠️ local yes; App Links and production not |
| Core rules and scoring verified | ⚠️ correct for honest clients, not enforced |
| Critical reconnection and lifecycle scenarios tested | ✅ tested, ❌ failing |
| Android release-equivalent build tested | ❌ no signed build |
| No critical security vulnerabilities | ❌ QA-001 |
| Essential release configuration complete | ❌ QA-004, QA-005, QA-024 |
| No critical crashes or unrecoverable states | ❌ stuck lobby (QA-003) |

## Recommended decision and remaining work

Don't publish this build. Do Phase 1 and Phase 2 of the [action plan](ACTION_PLAN.md) first: authoritative and atomic server, signed build with App Links, production deploy, store materials, honest disconnect handling, network-aware home, rate-limit fix, and a regression suite. Add the one-hour toast fix, then run Phase 4 on two physical phones. The estimate is **9–13 developer-days** (±50%) plus Bazaar review time. The visual and game-feel work is release quality today and needs no redesign.

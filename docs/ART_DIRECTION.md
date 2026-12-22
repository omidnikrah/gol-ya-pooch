# Gol Ya Pooch (گل یا پوچ) — Art Direction

## Creative north star

Old-school Tehran × Persian Street Culture × Premium Mobile Game.

**حس لاتی داشته باشه، نه ظاهر لاتی کلیشه‌ای.**

Imagine friends around a wooden table in an old Tehran coffeehouse, drinking tea, teasing each other, bluffing and playing Gol Ya Pooch. Translate that atmosphere into a cohesive, recognizable Iranian indie mobile game, not a conventional application.

Draw inspiration from Tehran coffeehouses and gathering places, Luti culture, hand-painted shop signs, vintage Iranian matchbox packaging, Persian commercial graphics and friendly rivalry. The personality is bold, cheeky, warm, nostalgic, playful, confident, culturally authentic and premium.

## Visual identity

Starting palette (not a rigid limitation):

| Color | Hex |
|---|---|
| Charcoal black | #211E1A |
| Warm cream | #F2E4C9 |
| Saffron yellow | #FFBF00 |
| Deep Persian red | #A63232 |
| Vintage teal | #28635B |
| Dark walnut brown | #493326 |

Use subtle paper grain, vintage printing textures, warm environmental lighting, hand-painted graphic details, bold poster-like compositions and tactile UI. Cultural identity must emerge through composition, typography, illustration, interaction and sound, not superficial decoration. Keep visual hierarchy strong and mobile usability modern.

## Typography

Use expressive Persian display typography inspired by old Tehran signage for major headings, clean readable Persian typography for secondary information, and custom poster-like typographic compositions for important moments. Ensure proper RTL, Persian numerals and natural Persian spacing.

## Screen direction

Apply a cohesive game-specific design system across splash, main menu, create/join game, room/lobby, team selection, ready states, gameplay, scoreboard, round results, victory/defeat, settings, dialogs, notifications and loading states.

### Main menu

Feel like the entrance to a lively Iranian coffeehouse. Use a strong illustrated hero composition with the logo, expressive hands and carefully selected cultural elements. Primary actions should be large, tactile and immediately recognizable. Avoid dashboards, generic cards and unnecessary containers.

### Gameplay

The most important screen. Make players feel seated at a table facing opponents. Hands are the central visual focus. Preserve existing hand-selection mechanics. Distinguish hiding and guessing phases visually. Present scores like a custom physical scoreboard. Make the active player and turn immediately recognizable. Use restrained environmental details. Build anticipation before revealing the Gol. Give successful guesses, failed guesses and round victories distinct emotional and visual treatments. Never distract from gameplay.

### Lobby and teams

Give teams distinct personalities through color, badges, typography and composition. Players should feel like competing groups, not entries in a user list. Joining, sharing invitations, team selection and readiness should feel like part of the game.

## Persian microcopy

Natural, colloquial, playful and context-aware. Examples:

- گل کدوم دسته؟
- بیا وسط ببینم!
- دستتو رو کن!
- خوب اومدی!
- عجب گلی قایم کردی!
- این دست مال ماست!
- خالی بود حاجی!
- ایول به این حدس!
- کری نخون، بازی کن!
- دست بعدی جبران کن!

Avoid forced slang, repetitive catchphrases, profanity, offensive stereotypes, aggression and childish humor.

## Motion and game feel

Use tactile press feedback, expressive hand movements, subtle idle motion, anticipation before reveals, punchy typography, satisfying score transitions, distinct victory/defeat sequences, printed-graphic-inspired transitions and appropriate haptics. Keep animations responsive and purposeful. Support reduced motion.

For the current polish phase, preserve the existing visual design. Refine the circular countdown reveal, easing, masking, timing and continuity; eliminate clipping, flicker and abrupt resets. Make countdown-to-gameplay seamless without changing authoritative multiplayer timing. Refine selection, readiness, turns, scores and dialog transitions. Avoid excessive bounce or decorative delay. Prevent unrelated state updates from replaying animations. Handle reconnects, interruptions and unmounting. Aim for smooth mobile performance and compositor-friendly animation.

## Custom assets

Create original assets as needed: Persian logo, expressive hands, tea glasses and saucers, matchbox-inspired graphics, table textures, team emblems, hand-painted arrows, typographic stickers and game-specific icons. Inspect and reuse suitable existing assets. Maintain a consistent illustration style; do not mix stock art, random emoji, generic icon packs and unrelated 3D assets.

## Avoid

- Generic SaaS, shadcn or default Material Design aesthetics
- Conventional mobile application layouts and excessive rounded cards
- Glassmorphism, generic gradients and neon gaming aesthetics
- Casino-style gold and black interfaces
- Generic Arabic or Middle Eastern fantasy aesthetics
- Historical museum or traditional restaurant website aesthetics
- Excessive Persian ornamentation or purposeless cultural decorations
- Childish cartoon visuals, visual clutter and inconsistent illustration styles
- Simple reskins instead of meaningful design improvements

## Technical and execution requirements

Inspect the codebase before changes. Preserve game mechanics, multiplayer functionality, room management, networking, state management, scoring, backend contracts and localization. Build reusable game-specific components. Optimize assets and animations for mobile. Support different screen sizes, safe areas, accessible touch targets, contrast and RTL. Test major screens and gameplay states. Implement requested changes in the actual codebase rather than stopping at mockups or recommendations. Review results visually and iterate within the requested scope.

## Quality bar and long-term vision

Treat this as a commercial indie mobile game with a recognizable brand. Iranian players should recognize its atmosphere even before reading the title. Extend the identity consistently into logo, app icon, illustration, characters, hands, motion, sound, music, copy, onboarding, store screenshots, marketing and future content. Prioritize originality, authenticity and production-ready execution.

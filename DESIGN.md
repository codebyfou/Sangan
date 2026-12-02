# Sangan Design Rules

The single source of truth for how Sangan looks and feels. Every screen, the web app today and native apps later, follows these rules. When code and this file disagree, this file wins and the code gets fixed.

## 1. Mood

- **Frutiger Aero / Dark Aero, "liquid chrome".** Optimistic early-2000s tech, but calm and grown-up, not candy.
- **Materials:** translucent chrome, water glass and milk glass. Surfaces feel like layered glass you could touch, with soft highlights on the top edge.
- **Silberner Schleier (silver veil).** A soft, translucent silver haze that drifts over the whole interface. It sits between background and content, softens edges, and makes things appear out of mist instead of popping in. It is the signature of Sangan.
- **Grainy fades.** Gradients always carry a fine film grain so they never look flat or digital.
- **Character.** Sangan has a presence: a spherical chrome and milk-glass being wrapped in the silver veil. It breathes slowly, reacts to sound and speaks in short, warm sentences.

## 2. Color

Desaturated silver and blue, anthracite and cream, with muted purple as the only accent.

| Token | Hex | Use |
|---|---|---|
| `--off-black` | `#131418` | deepest background |
| `--anthracite` | `#1F2126` | main background |
| `--graphite` | `#33373E` | raised surfaces |
| `--chrome` | `#B8BFC7` | chrome highlights, icons |
| `--mist` | `#9FB2C4` | silver-blue accent, active states |
| `--steel` | `#6E8299` | secondary accent, borders |
| `--dusk` | `#8B80A6` | muted purple accent (sparingly) |
| `--violet` | `#2E2940` | deep purple shade for gradients |
| `--cream` | `#EDE8DC` | main text |
| `--offwhite` | `#F2F1EC` | brightest highlight |
| `--ok` | `#9FC4B2` | success |
| `--warn` | `#D9C08A` | warning |

Glass: `rgba(232,236,240,.07)` fill, `rgba(232,236,240,.16)` edge, `rgba(242,241,236,.10)` highlight.
Silver veil: a full-screen layer of `rgba(200,206,214,.06–.12)` with blur and grain, slowly drifting.

Hard rules:
- **Never pure black `#000` or pure white `#FFF`.** Use off-black/anthracite and cream/off-white.
- Colors stay desaturated. No neon, no saturated primaries.
- Purple is an accent, never a large fill.
- **No purple or magenta lines in the session (lyrics) view.** Lyrics, progress and beat markers there use cream, mist and chrome only.

## 3. Typography

- **Unbounded** for headers, the logo and big numbers (BPM).
- **Exo 2** for body text, buttons and lyrics.
- Fallbacks: `"Arial Rounded MT Bold", "Trebuchet MS", system-ui` for headers, `"Segoe UI", system-ui, -apple-system, sans-serif` for body.
- Alternates if needed: Michroma, Audiowide, Zen Dots, Syncopate.
- Sentence case. Short, friendly copy. Sangan talks like a person ("Hey, how's your morning?"), not like a settings menu.

## 4. Shapes and components

- **Corner radius** 22px for cards and panels; fully round for pills and orbs.
- **Buttons:** glass or chrome pills with a top highlight and a soft inner shadow. Disabled buttons are grey and visibly asleep, not hidden.
- **Orbs:** main choices are chrome or milk-glass spheres with a reflection, like water drops.
- **Sliders:** PS1/PS2 style. Chrome track, glass-bubble knob, slight bevel. No flat default browser sliders.
- **Icons:** simple line or chrome-embossed, never colorful emoji in the UI chrome.

## 5. Motion

- Slow and liquid: ease-in-out, 300–600 ms for screens, 150–250 ms for taps.
- Things emerge from the silver veil (fade + blur to sharp), they don't slide in hard.
- The character and the beat pulse breathe in time with the music when a beat is detected.
- Respect `prefers-reduced-motion`: keep fades, drop drifting and breathing.

## 6. Layout

- iPhone and iPad first, then Mac and desktop.
- One clear action per screen. The home screen starts with a single button.
- Big touch targets (at least 44 px), thumb-reachable main actions.
- The session view is full screen and distraction-free: lyrics, beat pulse, voice light, nothing else.

## 7. Voice of the app

- Warm, short, a little playful. English first, German welcome.
- Ask one question at a time, offer a few clear buttons as answers.
- Never blame the user. "Didn't catch that, try a bit louder" instead of "Error".

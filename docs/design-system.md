# Design system

Style: warm, playful, illustrated, for parents of young children. Light and dark themes.
Colours live in [`src/styles/global.css`](../src/styles/global.css) (`:root` and `[data-theme='dark']`).
`npm test` runs `tests/contrast.test.ts`, which checks every text/background pair below against WCAG 2.1 AA (4.5:1 text, 3:1 focus ring) in **both** themes.

## Colour tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | #fffaf0 | #16151d | Page background |
| `card` | #ffffff | #22212c | Cards, panels |
| `ink` | #2b2a35 | #f4f1ea | Body text |
| `muted` | #5c596b | #b9b5c8 | Secondary text |
| `brand` | #2358c9 | #9bb8ff | Links, outlines, headings accents |
| `brand-solid` + `on-brand` | #2358c9 + #fff | #3a63d6 + #fff | Filled bands/buttons |
| `accent` + `on-accent` | #ff8a3d + #1d1300 | same | Primary call to action |
| `green` + `on-green` | #33b679 + #052b17 | same | Badges, success |
| `yellow` + `on-yellow` | #ffd23f + #2b2a35 | same | Highlights |
| `pink` | #ff6fa5 | same | Decorative only (never carries text) |
| `focus` | #b34700 | #ffd23f | Focus ring |

## Typography

- Font stack: Nunito (if installed) → system UI. No webfont is loaded yet (performance, no third-party request); self-host Nunito in task 8.2 if wanted.
- Headings 800 weight, body 400, line-height 1.6. Fluid hero size `clamp(2rem, 5vw, 3.4rem)`.

## Shape and spacing

- Cards: 22px radius, soft tinted shadow. Buttons: pill, 3D "press" shadow.
- Page width 1140px, 20px gutters. Breakpoints 360 / 768 / 1280.

## Components (in `src/components`)

`Header`, `Footer`, `MobileMenu`, `ThemeToggle`, `LangSwitch`, `Banner`, `Card`/`.card`, `.btn`, `.btn-ghost`, `.prose-school` for CMS body text.

## Accessibility rules

- Visible focus ring everywhere; skip link on every page.
- Pink and decorative colours never carry text.
- `prefers-reduced-motion` disables animation globally.
- Images need alt text (the CMS requires it).

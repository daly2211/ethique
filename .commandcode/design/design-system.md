# Plagiarism Checker Design System

**Register:** Product. A single-purpose checking tool: calm, readable, instrument-like.

**Concept:** Paper, ink, and highlighter. A warm paper surface, ink text, serif display headings, and one highlighter yellow reserved for matched passages (plus text selection and the brand mark). Structure comes from hairline dividers and whitespace, not cards or shadows.

**Theme:** Light only (`color-scheme: light`). No dark mode, no token swap.

---

## Color system

All colors are OKLCH custom properties in `static/styles.css`; hex is the sRGB equivalent.

| Token | Role | OKLCH | Hex | Used by |
| --- | --- | --- | --- | --- |
| `--paper` | Page background | `oklch(0.972 0.006 85)` | `#f8f5f1` | `body`, header |
| `--surface` | Raised resting surface | `oklch(0.995 0.003 85)` | `#fefdfb` | inputs, textareas, source quote, empty state, primary button text |
| `--ink` | Primary text, primary fill | `oklch(0.23 0.012 70)` | `#211c17` | body text, primary button, active tab, focus border |
| `--ink-hover` | Primary button hover | `oklch(0.31 0.012 70)` | `#342f2a` | `.btn-primary:hover` |
| `--ink-soft` | Secondary text | `oklch(0.36 0.012 70)` | `#413c36` | intro copy, verdict notes, notes, empty state |
| `--muted` | Meta and placeholder text | `oklch(0.45 0.012 75)` | `#59544e` | meta, placeholders, tags, source parts, inactive tabs |
| `--line` | Hairline dividers | `oklch(0.885 0.008 82)` | `#dcd9d3` | section rules, row borders, header border |
| `--line-strong` | Strong border | `oklch(0.79 0.012 80)` | `#bfbab2` | input borders, secondary button, dashed empty state |
| `--track` | Bar and meter track | `oklch(0.925 0.006 82)` | `#e8e6e2` | source bars |
| `--row-hover` | Text button hover wash | `oklch(0.945 0.006 85)` | `#efece8` | `.btn-text:hover` |
| `--highlight` | Highlighter accent | `oklch(0.925 0.115 95)` | `#fee68a` | matched submitted passage, `::selection`, brand mark |
| `--accent` | Links and inline actions | `oklch(0.44 0.1 70)` | `#754700` | file load link, inline link buttons |
| `--focus` | Focus ring color | `oklch(0.35 0.09 70)` | `#573000` | `--focus-ring` |
| `--low` | Low similarity, success | `oklch(0.45 0.115 150)` | `#126630` | low verdict score, low bars, status text |
| `--low-wash` | Low verdict background | `oklch(0.955 0.035 150)` | `#e0f7e4` | `.verdict--low` |
| `--medium` | Partial similarity | `oklch(0.46 0.12 70)` | `#814900` | medium verdict score, medium bars |
| `--medium-wash` | Partial verdict background | `oklch(0.955 0.045 85)` | `#feefcf` | `.verdict--medium` |
| `--high` | High similarity | `oklch(0.5 0.19 28)` | `#b71a18` | high verdict score, high bars |
| `--high-wash` | High verdict background | `oklch(0.955 0.032 28)` | `#ffe9e4` | `.verdict--high` |
| `--danger` | Error text, destructive hover | `oklch(0.5 0.19 28)` | `#b71a18` | `.error`, `.btn-text--danger:hover` |

Derived color: the meter track uses `color-mix(in oklch, var(--state) 16%, var(--surface))`.

Contrast measured on the rendered page: lowest text pair is the verdict score on its wash at 5.67:1; labels and notes are 9.3:1 or higher; `--muted` on `--paper` is 6.87:1; `--accent` 7.32:1; `--danger` 6.11:1.

---

## Typography

| Token | Family | Role |
| --- | --- | --- |
| `--font-serif` | `Georgia, "Iowan Old Style", "Palatino Linotype", "Book Antiqua", serif` | Page titles, section headings, brand |
| `--font-sans` | `system-ui, -apple-system, "Segoe UI", sans-serif` | Body, UI controls, numbers |

| Token | Size | Where |
| --- | --- | --- |
| `--text-xs` | `0.8125rem` (13px) | meta, file link, text button, match tags, source parts, doc meta |
| `--text-sm` | `0.875rem` (14px) | form labels, errors, status messages |
| `--text-base` | `0.9375rem` (15px) | body, tabs, buttons, quotes, tabs |
| `--text-md` | `1rem` (16px) | inputs and textareas (keeps iOS from zooming) |
| `--text-lg` | `1.0625rem` (17px) | verdict label |
| `--text-brand` | `1.1875rem` (19px) | header brand |
| `--text-xl` | `1.25rem` (20px) | section headings |
| `--text-2xl` | `clamp(1.75rem, 1.4rem + 1.4vw, 2.1rem)` | page title |
| `--text-score` | `clamp(2.75rem, 2rem + 3vw, 3.5rem)` | verdict score |

Weights: 400 body, 500 tabs and small controls, 600 labels and buttons and strong text, 700 headings and verdict score.

Line heights: `--leading-tight: 1.2` (titles), `--leading-base: 1.55` (body), `--leading-relaxed: 1.6` (inputs, quotes).

Tracking: `-0.01em` on page titles and brand, `-0.03em` on the verdict score. All scores, counts, and bars use `font-variant-numeric: tabular-nums`.

---

## Spacing scale

Base unit 4px, tokens `--space-1` (4px), `--space-2` (8px), `--space-3` (12px), `--space-4` (16px), `--space-5` (20px), `--space-6` (24px), `--space-8` (32px), `--space-10` (40px), `--space-12` (48px), `--space-16` (64px).

Measure tokens: `--measure: 860px` (content column), `--measure-prose: 62ch`, `--measure-note: 48ch`, `--measure-empty: 56ch`.

---

## Component tokens

- **Radius:** `--radius: 6px` (inputs, buttons, verdict, empty state), `--radius-sm: 4px` (quotes, text buttons), `--radius-xs: 3px` (brand mark, meter, bars).
- **Stroke:** `--stroke: 2px` (tab underline, spinner). Hairline borders are 1px.
- **Controls:** `--control-height: 44px` (all buttons and mobile tabs), `--header-height: 64px`.
- **Focus ring:** `--focus-ring: 2px solid var(--focus)` with `--focus-offset: 2px`, applied on `:focus-visible` and `.file-load:focus-within`. Never removed.
- **Depth:** no box shadows. Elevation is expressed with hairlines, surface color, and state washes.
- **Meter and bars:** `--meter-height: 6px`, `--bar-height: 4px`.

---

## Button system

| Variant | Class | Resting | Hover | Notes |
| --- | --- | --- | --- | --- |
| Primary | `.btn.btn-primary` | `--ink` fill, `--surface` text | `--ink-hover` fill | Main action per form: "Check text", "Add to library" |
| Secondary | `.btn.btn-secondary` | `--surface` fill, `--ink` text, `--line-strong` border | border `--ink-soft` | "Load sample documents" |
| Text | `.btn-text` | `--ink-soft` text, no fill | `--ink` text, `--row-hover` fill | Row actions ("Remove") |
| Text destructive | `.btn-text.btn-text--danger` | same as text | `--danger` text | Remove on document rows |
| Inline link | `.inline-link` | `--accent`, underlined | `--ink` | Recovery actions inside error messages |

Disabled: 60% opacity, default cursor. Loading: `.is-loading` adds a 14px rotating ring and keeps the action label as a progress word ("Checking...", "Adding..."). Press: 1px downward nudge.

---

## Motion

| Token | Value | Use |
| --- | --- | --- |
| `--duration-fast` | `150ms` | hover, focus, border transitions |
| `--duration-enter` | `220ms` | result block entrance (`rise`) |
| `--duration-move` | `420ms` | meter and source bar width transitions |
| `--duration-spin` | `700ms` | loading spinner |
| `--ease-standard` | `ease` | control transitions |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | result entrance and bar fills |

Only `transform`, `opacity`, and `width` (inside clipped bar tracks) are animated. `prefers-reduced-motion: reduce` collapses all durations to 0.01ms.

---

## Anti-references

- No gradients, glass panels, glow, or drop shadows.
- No card grids or nested cards. One verdict wash and one dashed empty state only.
- No pill buttons or pill inputs.
- No icon library; controls are labeled text.
- No uppercase tracked eyebrow labels or decorative badges.
- No purple or blue branding; the accent is highlighter ochre on warm paper.
- No marketing hero on the tool: the working form is the first thing on the page.

---

## Not yet tokenized

Small optical values that stay literal: brand mark padding (`1px 5px`), tab underline overlap (`-1px`, `padding: 0 1px`), percent sign scale (`0.45em`, `margin-left: 2px`), pressed-button nudge (`1px`), textarea min-height (`168px`), underline offsets (`3px`), tracking values, the `640px` responsive breakpoint, and the `.sr-only` clip pattern.

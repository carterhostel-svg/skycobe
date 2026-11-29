# Skycobe design rules

Use tokens from `src/styles/tokens.css` and primitives from `src/index.css`. No one-off values.

| Thing | Rule |
|---|---|
| Page padding | `px-[var(--page-gutter)]` (16 → 24 → 32px by breakpoint) |
| Section gap | `gap-6` (24px); gap inside a card `gap-3` (12px) |
| Card | `.sk-card` / `rounded-[var(--radius-card)]` (40px, the tray corner), padding 20px |
| Modal / sheet / hero card | `rounded-[var(--radius-xl)]` (40px, same as cards) |
| Inputs, inner tiles | `rounded-[var(--radius-input)]` (12px), height 48px (`.sk-input`) |
| Buttons | `.sk-btn` (48px) or `.sk-btn sk-btn-sm` (40px). Never hand-roll a button |
| Icon buttons | `.sk-iconbtn` (40px) |
| Chips | `.sk-chip` (36px) |
| Shadows | `--shadow-card-val` (cards), `--shadow-float-val` (floating), `--shadow-button` |
| Colours | CSS variables only (`--color-*`). No hex, no `slate-*`/`gray-*`/`bg-white` |
| Type scale (px) | 11 · 12 · 13 · 14 · 15 · 16 · 17 · 20 · 24 — nothing below 11px |
| Weights | 400 body, 500 labels, 600 buttons/titles, 700 headings |

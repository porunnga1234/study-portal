# Study Portal Design System (`DESIGN.md`)

> Aesthetic Direction: **Atmospheric Glass × Editorial Academic**
> Inspired by Google Atmospheric Glass `DESIGN.md`, `gemini-frontend-design`, `modern-web-guidance`, `a11y-debugging`, `ui-ux-pro-max`, `taste-skill`, and `jakubkrehel/skills`.

## 1. Design Philosophy
- **Quiet Craft, Zero Clutter**: Every surface, border, and shadow earns its place. Avoid generic dashboard clutter, neon glows, or decorative grid overlays.
- **Atmospheric Depth**: Translucent frosted glass layers (`rgba(255, 255, 255, 0.78)` + `backdrop-filter: blur(18px) saturate(180%)`) over a soft, diffused radial light canvas (`#F7F9FC` with subtle cool-mint and sky ambient washes).
- **Precision Typography**: `Inter` + `Noto Sans JP` + `JetBrains Mono` with `font-feature-settings: "palt"` for Japanese optical kerning, `tabular-nums` on all scores/counters/ranks, and tight display tracking (`-0.025em`).
- **Tactile Micro-Interactions**: Spring-eased transitions (`cubic-bezier(0.22, 1, 0.36, 1)`), subtle `1px` specular inner top-edge highlights (`inset 0 1px 0 rgba(255,255,255,0.75)`), and crisp active press feedback (`scale(0.985)`).
- **Accessible by Default**: `44px` minimum touch targets on interactive controls, WCAG AA+ text contrast, clear `:focus-visible` outlines, and full `@media (prefers-reduced-motion: reduce)` support.

## 2. Color Tokens
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--portal-bg` | `#F4F7FB` | Ambient canvas background |
| `--portal-surface` | `rgba(255, 255, 255, 0.84)` | Primary glass card surface |
| `--portal-surface-solid` | `#FFFFFF` | High-contrast input/modal surface |
| `--portal-border` | `rgba(15, 23, 42, 0.08)` | Hairline structural border |
| `--portal-text` | `#0F172A` | Primary ink |
| `--portal-muted` | `#475569` | Secondary ink (AA+ contrast) |
| `--portal-accent` | Subject-specific | Active focus, primary actions, topbar accent |

### Subject Accent Palette
- **英単語 (`english-word`)**: `#0D9488` (Teal)
- **英文法 (`english-grammar`)**: `#0284C7` (Sky)
- **数学 (`math`)**: `#EA580C` (Amber-Orange)
- **古典 (`classics`)**: `#B83B2A` (Vermilion)
- **公共 (`civics`)**: `#7C3AED` (Indigo-Violet)
- **地理 (`geography`)**: `#059669` (Emerald)
- **保健 (`health`)**: `#E11D48` (Rose)
- **化学 (`chemistry`)**: `#0891B2` (Cyan)
- **チェックリスト (`checklist`)**: `#0D9488` (Teal)

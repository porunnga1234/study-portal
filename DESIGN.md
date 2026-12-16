# Study Portal Design System (`DESIGN.md`)

> Aesthetic Direction: **Editorial Bento × D3 Motion Physics × Atmospheric Glass**
> Synthesized from: `anthropics/skills` (`frontend-design`), `ui-ux-pro-max`, `VoltAgent/awesome-design-md`, `Leonxlnx/taste-skill`, `pbakaus/impeccable`, `vercel-labs/agent-skills`, `magicui`, `google-labs-code/stitch-skills`, and `d3motion-pro`.

## 1. Visual Foundation & Anti-Slop Principles
- **Warm Neutral Canvas**: `--portal-bg: #F7F7F5` (editorial paper ivory) with crisp `#FFFFFF` elevated surfaces and zero muddy blue-gray tint.
- **Concentric Radii Rule**: `innerRadius = max(4px, outerRadius - padding)`.
  - `--r-card: 24px` (outer bento/stage cards)
  - `--r-sheet: 20px` (modals, banners)
  - `--r-panel: 16px` (inner tiles, KPI boxes)
  - `--r-row: 12px` (list items, subject badges)
  - `--r-sm: 10px` (buttons, inputs)
- **Typography & Numeric Discipline**:
  - Display & UI: `'Plus Jakarta Sans', 'Inter', 'Noto Sans JP', sans-serif` with `font-feature-settings: "palt" 1`.
  - Tracking: `-0.025em` to `-0.03em` on display headings.
  - Numerals: `font-variant-numeric: tabular-nums; font-feature-settings: "tnum" 1, "cv11" 1;` on all counters, timers, percentages, and rankings.
- **Motion Language (D3 Motion Spring Physics)**:
  - Tactile spring easing: `cubic-bezier(0.22, 1, 0.36, 1)` + active press feedback (`scale(0.98)`).
  - MagicUI-inspired cursor spotlight (`--mx`, `--my`) on interactive cards.
  - Full `@media (prefers-reduced-motion: reduce)` compliance.

## 2. Subject Accent Palette
| Subject | Accent | Soft Surface |
| :--- | :--- | :--- |
| 英単語 (`english-word`) | `#0D9488` | `#F0FDFA` |
| 英文法 (`english-grammar`) | `#0284C7` | `#F0F9FF` |
| 数学 (`math`) | `#EA580C` | `#FFF7ED` |
| 古典 (`classics`) | `#B83B2A` | `#FDF4F2` |
| 公共 (`civics`) | `#7C3AED` | `#F5F3FF` |
| 地理 (`geography`) | `#059669` | `#ECFDF5` |
| 保健 (`health`) | `#E11D48` | `#FFF1F2` |
| 化学 (`chemistry`) | `#0891B2` | `#ECFEFF` |
| チェックリスト (`checklist`) | `#0D9488` | `#F0FDFA` |

---
name: data-mining-kmeans-web
description: Visual design system, tokens, typography, and component craft guardrails for data-mining-kmeans-web.
---

# Design System — data-mining-kmeans-web

## Aesthetic Direction

Synthesizes three proven data-mining interfaces into one daylight research workbench:
1. **ClustVis**: Left conditional configuration rail + top staged navigation (`1. Data & Validation`, `2. Elbow & Silhouette`, `3. Profiles & Visuals`, `4. Members & Export`) + effortless CSV import.
2. **Orange Data Mining**: Fixed-K vs Range-K optimization controls, `K-Means++` / `Random` initialization, Z-score preprocessing, and Multi-K Silhouette ranking table paired with Elbow WCSS curve.
3. **Dataiku DSS**: Summary distribution ribbon with inline cluster renaming, diverging feature-deviation Heatmap (vs global mean), multi-cluster bar/radar profile comparisons, and categorical metadata breakdown.

- **Core Posture**: Precision and restraint (Operate mode) with 1px structural hairlines (`#DDE3EA`), zero nested rounded cards, zero gratuitous gradients, and tabular numeric discipline.
- **Iconography**: Crisp `lucide-react` stroke icons exclusively (no emoji glyphs in UI controls).

## Design Tokens

| Token | Role | Value |
| :--- | :--- | :--- |
| `--color-bg` | Primary viewport ground | `#F4F6F8` |
| `--color-surface` | Analytical panels & tables | `#FFFFFF` |
| `--color-sidebar` | ClustVis-style left parameter rail | `#F8FAFC` |
| `--color-border` | Hairline structural dividers | `#DDE3EA` |
| `--color-text` | Primary foreground ink | `#0F172A` |
| `--color-text-muted` | Secondary labels & metadata | `#475569` / `#64748B` |
| `--color-accent` | Primary actions & active tab indicator | `#1D4ED8` |
| `--color-brand-dark` | Secondary primary CTA & active pills | `#162447` |
| `--color-heatmap-low` | Below global mean (`-2σ`) | `#1D4ED8` |
| `--color-heatmap-high` | Above global mean (`+2σ`) | `#C2410C` |

## Typography

- **UI Font**: `@fontsource/inter` (self-hosted, weights `400`, `500`, `600`, `700`)
- **Numeric / Data Font**: `@fontsource/jetbrains-mono` (self-hosted, weights `400`, `600`) with `font-variant-numeric: tabular-nums` on all metrics, tables, and axis ticks.

## Qualitative Cluster Palette

Colorblind-aware 12-hue series (`CLUSTER_COLORS` in `src/constants/palette.ts`):
`#2563EB`, `#0D9488`, `#D97706`, `#DC2626`, `#7C3AED`, `#059669`, `#DB2777`, `#0284C7`, `#EA580C`, `#4F46E5`, `#65A30D`, `#0F766E`.

## Layout, Motion & Accessibility

- **Shell**: Persistent `56px` header + staged tab bar (`role="tablist"`), `316px` desktop sidebar (collapses to drawer on `< lg`), independent scrollable analytical workspace.
- **Motion**: Fast state transitions (`150ms`), zero decorative page-load choreography.
- **Accessibility**: WCAG AA text contrast (`>= 4.5:1`), visible `:focus-visible` outlines, keyboard-accessible tabs and dropzones.

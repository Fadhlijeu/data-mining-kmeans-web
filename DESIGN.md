---
name: data-mining-kmeans-web
description: Visual design system, tokens, typography, and component craft guardrails for data-mining-kmeans-web.
---

# Design System — data-mining-kmeans-web

## Aesthetic Direction

Calm, beginner-friendly, casual analytics workbench synthesizing:
1. **ClustVis**: Left parameter rail + sequential staged navigation + clean CSV upload & validation.
2. **Orange Data Mining**: Airy hollow-ring scatter plot with floating legend, clean `K` selector, and horizontal Silhouette score bars (`bigger is better`) beside the Elbow curve.
3. **Dataiku DSS**: Plain-language **Cluster Identity Card** (`% higher / lower than average`), soft diverging blue-to-coral score Heatmap, and grouped bar/radar cluster profile views.

- **Core Posture**: Generous whitespace (`#F9FAFB` canvas, `#FFFFFF` panels, `1px solid #E5E7EB` borders), progressive disclosure for technical metrics (`Info Teknis`, `Opsi Lanjutan`, `Detail Statistik`), and tabular numerals.
- **Iconography**: Crisp `lucide-react` icons exclusively.

## Design Tokens

| Token | Role | Value |
| :--- | :--- | :--- |
| `--color-bg` | Primary viewport ground | `#F9FAFB` |
| `--color-surface` | Panels & tables | `#FFFFFF` |
| `--color-border` | Subtle dividers | `#E5E7EB` |
| `--color-text` | Primary foreground ink | `#111827` |
| `--color-text-muted` | Secondary labels & captions | `#6B7280` |
| `--color-accent` | Primary actions & active step pills | `#2563EB` |
| `--color-heatmap-low` | Below global mean (`-2σ`) | `#2563EB` |
| `--color-heatmap-high` | Above global mean (`+2σ`) | `#EA580C` |

## Typography

- **UI Font**: `@fontsource/inter` (self-hosted, weights `400`, `500`, `600`, `700`)
- **Numeric / Data Font**: `@fontsource/jetbrains-mono` (self-hosted, weights `400`, `600`) with `font-variant-numeric: tabular-nums`.

## Qualitative Cluster Palette

Colorblind-aware 12-hue series (`CLUSTER_COLORS` in `src/constants/palette.ts`):
`#2563EB`, `#EA580C`, `#65A30D`, `#7C3AED`, `#0D9488`, `#DB2777`, `#D97706`, `#0284C7`, `#059669`, `#4F46E5`, `#DC2626`, `#0F766E`.

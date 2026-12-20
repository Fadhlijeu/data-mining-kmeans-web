---
name: data-mining-kmeans-web
description: Visual design system, tokens, typography, and component craft guardrails for data-mining-kmeans-web.
---

# Design System — data-mining-kmeans-web

## Aesthetic Direction

Clean, flat, beginner-friendly scientific workbench modeled after **ClustVis**, paired with **Orange Data Mining** and **Dataiku DSS** analytical views:
1. **ClustVis**: Cool light-gray sidebar parameter rail (`#F3F4F6`), crisp white content cards (`#FFFFFF` on `#F8FAFC` ground) with clean `1px solid #E2E8F0` dividers, flat Bootstrap/Shiny tabs, and CSV validation.
2. **Orange Data Mining**: Airy hollow-ring scatter plot on pure white `#FFFFFF` with floating legend, clean `K` selector, and horizontal Silhouette score bars (`bigger is better`) beside the Elbow curve.
3. **Dataiku DSS + Research Conclusion Panel**: Plain-language **Cluster Identity Card**, diverging blue-to-coral score Heatmap, grouped profile views, and **Post-Clustering Conclusion & Action Panel** (`ConclusionPanel.tsx`) grounded in Fauji & Farokhah (2025).

- **Core Posture**: Clean light workspace (`#F8FAFC` viewport, `#F3F4F6` sidebar rail, `#FFFFFF` cards, flat `1px solid #E2E8F0` borders, no skeuomorphic shadows/bevels), progressive disclosure (`Opsi Lanjutan`, `Detail Statistik`, `Lihat / Salin Teks Presentasi`), and tabular numerals.
- **Iconography**: Crisp `lucide-react` icons exclusively.

## Design Tokens

| Token / Usage | Role | Value |
| :--- | :--- | :--- |
| App Ground | Main canvas & table hover | `#F8FAFC` |
| Sidebar Panel | ClustVis-style left parameter rail | `#F3F4F6` |
| Surface Cards | White panels, plots & tables | `#FFFFFF` |
| Card Border | Hairline container & table dividers | `#E2E8F0` |
| Primary Ink | High-contrast headings & values | `#111827` |
| Muted Ink | Labels, hints & axes | `#475569` / `#64748B` |
| Primary Accent | Primary actions, active step & buttons | `#2563EB` |
| Heatmap Divergence | Below (`-2σ`) / Above (`+2σ`) mean | `#2563EB` / `#EA580C` |

## Typography

- **UI Font**: `@fontsource/inter` (self-hosted, weights `400`, `500`, `600`, `700`)
- **Numeric / Data Font**: `@fontsource/jetbrains-mono` (self-hosted, weights `400`, `600`) with `font-variant-numeric: tabular-nums`.

## Qualitative Cluster Palette

Colorblind-aware 12-hue series (`CLUSTER_COLORS` in `src/constants/palette.ts`):
`#2563EB`, `#EA580C`, `#65A30D`, `#7C3AED`, `#0D9488`, `#DB2777`, `#D97706`, `#0284C7`, `#059669`, `#4F46E5`, `#DC2626`, `#0F766E`.

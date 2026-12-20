---
name: data-mining-kmeans-web
description: Visual design system, tokens, typography, and component craft guardrails for data-mining-kmeans-web.
---

# Design System — data-mining-kmeans-web

## Aesthetic Direction

Warm, beginner-friendly **Tactile Skeuomorphic Lab Notebook & Instrument Console** synthesizing:
1. **ClustVis**: Left conditional parameter deck + sequential segmented workflow bar + CSV upload tray.
2. **Orange Data Mining**: Airy hollow-ring scatter plot inside a millimeter-grid recessed optical plate, clean `K` selector, and recessed horizontal Silhouette gauge bars (`bigger is better`) beside the Elbow curve.
3. **Dataiku DSS + Research Conclusion Sheet**: Plain-language **Cluster Identity Card**, soft diverging score Heatmap, grouped profile views, and a dedicated **Post-Clustering Conclusion & Action Panel** (`ConclusionPanel.tsx`) grounded in Fauji & Farokhah (2025).

- **Core Posture**: Warm alabaster-linen workspace (`#EAE4D7`), raised ivory cardstock (`#FFFFFF` -> `#F7F3EA` with specular top highlights and bevel borders `#CFC6B4`), carved stoneware wells (`#E5DEC9` -> `#EFE9DC`), tactile 3D enameled pushbuttons (`.skeuo-btn`, `.skeuo-btn-primary`, `.skeuo-btn-emerald`), physical studio slider faders (`.skeuo-slider`), high-contrast ink (`>= 4.5:1`), and tabular numerals.
- **Iconography**: Crisp `lucide-react` icons exclusively.

## Design Tokens

| Token / Class | Role | Value |
| :--- | :--- | :--- |
| `--desk-bg` | Primary linen desk ground | `#EAE4D7` |
| `--paper-top` / `--paper-bottom` | Raised cardstock gradient | `#FFFFFF` → `#F7F3EA` |
| `--well-top` / `--well-bottom` | Recessed metric & tab tray | `#E6DFD0` → `#EFEAE0` |
| `--border-bevel` | Bevel divider & trim | `#CFC6B4` |
| `--ink-primary` | Primary ink (high contrast) | `#1F242D` |
| `--ink-secondary` | Secondary labels & captions | `#534D42` |
| `.skeuo-btn-primary` | Sapphire enameled primary CTA | `#2E60C8` → `#1B449E` |
| `.skeuo-btn-emerald` | Forest emerald sample/confirm CTA | `#147A58` → `#0D5D42` |
| `--color-heatmap-low` | Below global mean (`-2σ`) | `#2563EB` |
| `--color-heatmap-high` | Above global mean (`+2σ`) | `#EA580C` |

## Typography

- **UI Font**: `@fontsource/inter` (self-hosted, weights `400`, `500`, `600`, `700`)
- **Numeric / Data Font**: `@fontsource/jetbrains-mono` (self-hosted, weights `400`, `600`) with `font-variant-numeric: tabular-nums`.

## Qualitative Cluster Palette

Colorblind-aware 12-hue series (`CLUSTER_COLORS` in `src/constants/palette.ts`):
`#2563EB`, `#EA580C`, `#65A30D`, `#7C3AED`, `#0D9488`, `#DB2777`, `#D97706`, `#0284C7`, `#059669`, `#4F46E5`, `#DC2626`, `#0F766E`.

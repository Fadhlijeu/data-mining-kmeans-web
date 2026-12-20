---
name: data-mining-kmeans-web
description: Visual design system, tokens, typography, and component craft guardrails for data-mining-kmeans-web.
---

# Design System — data-mining-kmeans-web

## Aesthetic Direction

- **Core Posture**: Functional, calm, high-contrast clarity over decorative ornament (no gratuitous gradients or generic card sprawl).
- **Iconography**: Crisp vector icons / Material Symbols Outlined (avoid mixed emoji glyphs in interactive controls).

## Design Tokens

| Token | Role | Value |
| :--- | :--- | :--- |
| `--color-bg` | Primary canvas | `<!-- e.g. #F8FAFC / #0B0F17 -->` |
| `--color-surface` | Card / elevated container | `<!-- e.g. #FFFFFF / #111827 -->` |
| `--color-text` | Primary foreground | `<!-- e.g. #0F172A / #F9FAFB -->` |
| `--color-accent` | Primary interactive action | `<!-- e.g. #2563EB -->` |
| `--radius-md` | Standard control radius | `8px` |

## Layout, Motion & Accessibility

- **Spacing Grid**: 4px / 8px base rhythm.
- **Motion**: Composite-only (`transform`, `opacity`), fast (`150–250ms` `ease-out`), honor `prefers-reduced-motion`.
- **Accessibility**: Minimum `4.5:1` text contrast, visible `:focus-visible` rings, semantic landmarks, and >= `44x44px` touch targets on mobile.

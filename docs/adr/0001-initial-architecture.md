# ADR-0001: Client-Side Web Worker Architecture & Custom Canvas/SVG Visualization

- **Date**: 2026-12-20
- **Status**: Accepted

## Context

The application must support live academic demonstrations for educational Data Mining research (`student_scores.csv`, 1,990 student rows × 7 subject scores) with real K-Means++, Elbow Method, Silhouette Score, Davies-Bouldin Index, PCA visualization, and Dataiku-style cluster profile interpretation.

## Decision

1. **Client-Side Web Worker Engine**: Implement RFC 4180 CSV parsing, Z-score standardization, K-Means++ / Lloyd's algorithm, exact Silhouette / DBI metrics, and Jacobi PCA directly in pure TypeScript (`src/core/`) executed inside a dedicated Web Worker (`src/workers/clustering.worker.ts`), avoiding Python/Flask/FastAPI runtime setup friction during lecturer demos.
2. **HiDPI Canvas Scatter + Custom SVG Diagnostics**: Render the 1,990-point scatter plot on HiDPI HTML5 `<canvas>` with spatial hit-testing and PNG export, and render Elbow, Silhouette, Heatmap, and Radar visuals with crisp custom SVG/HTML tables for 60fps interaction and exact styling control.
3. **Self-Hosted Typography**: Bundle `@fontsource/inter` and `@fontsource/jetbrains-mono` alongside `public/datasets/student_scores.csv` so the app works reliably even offline.

## Consequences

- **Positive**: Zero server setup, ~500ms full 1,990-row clustering + exact Silhouette + PCA, instant interactive responsiveness, deterministic unit testing via Vitest.
- **Trade-offs**: Exact `O(N^2)` Silhouette switches to deterministic stratified sampling above 3,500 rows to bound browser memory/time.

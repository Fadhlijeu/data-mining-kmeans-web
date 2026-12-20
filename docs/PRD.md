# Product Requirements Document (PRD) — data-mining-kmeans-web

- **Status**: Implemented (v0.1.0)
- **Updated**: 2026-12-20
- **Stack**: React 19, TypeScript, Vite, Tailwind CSS v4, Web Workers, Vitest

---

## 1. Problem & Vision

Web-based K-Means Clustering analysis platform supporting educational Data Mining research on student academic performance profiling (`student_scores.csv` / SC dataset: 1,990 preprocessed student rows, 7 subject score attributes). Replaces static/manual notebook workflows during live lecturer demonstrations with a transparent, reproducible, zero-backend browser workbench.

## 2. Target Users & Core Jobs

- **Primary Users**: Educational Data Mining students/researchers and academic evaluators (lecturers).
- **Core Outcome**: Upload/validate CSV data, select numeric attributes, determine optimal `K` via real Elbow WCSS + Silhouette sweep, execute real K-Means++ clustering, interpret Dataiku-style cluster profiles & centroids, and export annotated results.

## 3. Scope (MoSCoW)

### Must Have (MVP)
- [x] CSV/TSV drag-and-drop upload, delimiter auto-detection, and one-click loading of `student_scores.csv` (1,990 rows × 17 cols).
- [x] Column validation & statistical profiling (type inference, missing counts, duplicates, Min/Max/Mean/Std/Median/Q1/Q3, IQR 1.5x outliers) + raw data preview.
- [x] Interactive numeric feature selector (`identifier` columns excluded from clustering coordinates) with one-click academic score preset (`math_score`, `history_score`, `physics_score`, `chemistry_score`, `biology_score`, `english_score`, `geography_score`).
- [x] Orange-style K-Means configuration (`K = 2..10`): Fixed `K` vs Range Sweep (`K_min..K_max`), `K-Means++` vs `Random`, Z-score standardization, missing-value handling (`drop` / `mean`), `n_init`, `maxIterations`, deterministic `seed`, plus stale-configuration detection.
- [x] Real Elbow Method (WCSS curve + knee detector) & Multi-K Silhouette Score + Davies-Bouldin Index comparison.
- [x] Non-blocking Web Worker clustering execution + 2D/3D Jacobi PCA projection.
- [x] Results workspace: unified evaluation strip, cluster proportion ribbon with inline renaming, HiDPI Canvas scatter plot (PCA or custom X/Y axes, convex hulls, centroids, PNG export), Dataiku deviation heatmap, grouped bar / radar profile charts, categorical metadata breakdowns.
- [x] Searchable/sortable/filterable cluster member table and CSV/JSON exports.
- [x] Bilingual UI (`ID` / `EN` toggle).

### Non-Goals (Out of Scope)
- Backend database persistence or user accounts.
- Non-centroid clustering algorithms (DBSCAN / Agglomerative) in v0.1.0.

## 4. Non-Functional Requirements & Acceptance Criteria

- **Performance**: 1,990-row × 7-feature full K-Means++ + exact Silhouette + PCA completes under 500ms; multi-K sweep (`K=2..10`) runs off main thread in ~1.2s.
- **Reliability**: 100% client-side execution with self-hosted `@fontsource` fonts and bundled benchmark CSV for offline classroom demo reliability.

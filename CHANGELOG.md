# Changelog — data-mining-kmeans-web

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Initial project scaffold (`AGENTS.md`, `HANDOFF.md`, `CHANGELOG.md`, `DESIGN.md`, `PRODUCT.md`, `docs/`).
- Real client-side K-Means clustering engine in TypeScript + Web Worker (`src/core/` & `src/workers/clustering.worker.ts`):
  - RFC 4180 CSV parser with delimiter auto-detection (`,`, `;`, `\t`), type profiling, missing/duplicate diagnostics, and `1.5×IQR` outlier counting.
  - Z-score standardization (`StandardScaler`), `K-Means++` and `Random` initialization, multi-restart (`n_init`), deterministic `seed`, and empty-cluster safeguard.
  - Exact Silhouette Score (overall, per-cluster, per-sample), Davies-Bouldin Index (DBI), Elbow Method (WCSS + geometric knee detector), and symmetric Jacobi 2D/3D PCA projection.
- Bundled preprocessed `SC` benchmark dataset (`public/datasets/student_scores.csv`: 1,990 preprocessed synthetic student rows × 17 columns from `D:\DOWNLOAD\student_scores.csv` / Sling Academy, 7 academic score features, 0 nulls).
- Beginner-friendly ClustVis + Orange Data Mining + Dataiku workbench UI (`src/components/`) with bilingual `ID` / `EN` toggle, hollow-ring Orange-style HiDPI Canvas scatter plot, Dataiku Cluster Identity Card, diverging heatmap, grouped bar/radar/centroid views, searchable/sortable student table, and CSV/JSON exports.
- Stale-results banner when attributes or K-Means settings change after an analysis run.
- Manual GitHub Pages static deployment workflow (`.github/workflows/deploy.yml`) and subpath-safe relative base (`base: './'`).
- Dataset attribution & synthetic data disclosure in UI, `README.md`, and `PRODUCT.md`, plus privacy toggle hiding `email` columns by default in raw data preview.
- Vitest unit and integration test suite (`src/core/clustering.test.ts`), including identical-point empty-cluster recovery, identifier guard, and Silhouette sampling verification.

### Changed
- Streamlined UI toward a calm, beginner-friendly Orange + Dataiku layout with progressive disclosure toggles.
- Unified `K` range limit to `2..10` consistently across pipeline, UI controls, and docs.
- Replaced generic `Number(val)` average parsing in `MembersExportStage.tsx` with `parseNumericValue(val)` and restricted `avgScore` to academic score attributes when present.

### Fixed
- Excluded `identifier` columns (`id`) from clustering feature selection in `SidebarConfig.tsx`, `DataStage.tsx`, and `preprocessing.ts`.
- Decoupled Web Worker lifecycle from language (`ID`/`EN`) state in `App.tsx` so toggling language never terminates an active computation.
- Fixed empty-cluster re-seeding in `kmeans.ts` to only steal points from clusters with `> 1` member and always maintain exact centroid sums/counts.
- Stopped exporting cluster-mean estimates as individual student `silhouette_score` values on sampled datasets; added `silhouette_status` (`exact` vs `not_sampled`) and sampling metadata.
- Defaulted K-Means initial workflow to Elbow & Silhouette range sweep (`kMode: 'range'`, `K = 2..10`) so users inspect optimal `K` before picking a final cluster count.
- Fixed asset fetch path (`${import.meta.env.BASE_URL}datasets/student_scores.csv`) for subpath static hosting and added inline SVG favicon in `index.html`.

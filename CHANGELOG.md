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
  - Exact Silhouette Score (overall, per-cluster, per-sample), Davies-Bouldin Index (DBI), Elbow Method (WCSS + knee detector), and symmetric Jacobi 2D/3D PCA projection.
- Bundled preprocessed `SC` benchmark dataset (`public/datasets/student-scores.csv`: 2,000 student rows × 17 columns, 7 academic score features, 0 nulls).
- Beginner-friendly, casual ClustVis + Orange Data Mining + Dataiku workbench UI (`src/components/`) with bilingual Indonesian/English (`ID` / `EN`) toggle, hollow-ring Orange-style HiDPI Canvas scatter plot, Dataiku Cluster Identity Card (`%` differences vs overall average), diverging heatmap, grouped bar/radar/centroid views, searchable/sortable student table, and CSV/JSON exports.
- Vitest unit and integration test suite (`src/core/clustering.test.ts`).

### Changed
- Streamlined the entire UI toward a calmer, beginner-friendly layout modeled directly on Orange Data Mining (step pills, horizontal Silhouette bars, hollow translucent scatter rings) and Dataiku (Cluster Identity Card, soft deviation heatmap), tucking technical stats behind progressive disclosure toggles.

### Fixed
- Adjusted Silhouette comparison spacing and Cluster Identity Card label wrapping so no chart ticks or pills collide.
- Added inline SVG favicon in `index.html` to eliminate `/favicon.ico` 404 console errors.

### Removed
- —

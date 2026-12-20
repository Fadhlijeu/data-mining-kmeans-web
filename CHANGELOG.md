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
- Unified ClustVis + Orange Data Mining + Dataiku workbench UI (`src/components/`) with bilingual Indonesian/English (`ID` / `EN`) toggle, HiDPI Canvas scatter plot (hulls, centroids, PNG export), Dataiku deviation heatmap, grouped bar/radar cluster profile inspector with inline renaming, searchable/sortable cluster member table, and CSV/JSON exports.
- Vitest unit and integration test suite (`src/core/clustering.test.ts`) verifying math invariants and full 2,000-row execution on `student-scores.csv`.

### Changed
- —

### Fixed
- Adjusted Silhouette comparison bar X-axis spacing so the leftmost bar does not overlap Y-axis tick labels.
- Added inline SVG favicon in `index.html` to prevent `/favicon.ico` 404 errors during browser sessions.

### Removed
- —

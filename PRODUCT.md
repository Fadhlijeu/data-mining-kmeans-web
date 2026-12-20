# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + TypeScript + Vite (client-side real K-Means++, Elbow Method, Silhouette Score, Davies-Bouldin Index, and 2D PCA projection running inside a Web Worker with zero backend dependency).

## Users

- **Primary Users:** Data Mining students/researchers (specifically educational data mining thesis/coursework) and university lecturers evaluating live research demonstrations.
- **Situation & Job:** Upload student academic performance CSV datasets (primarily the preprocessed 1,990-row `student_scores.csv` / SC dataset), validate and inspect attributes, explore optimal `K` via Elbow & Silhouette sweeps, run real K-Means clustering, interpret cluster profiles & centroids, and export reproducible results.

## Product Purpose

Deliver a reliable, transparent, web-based K-Means clustering workbench for educational Data Mining research—turning raw/preprocessed academic grade CSVs into verifiable cluster profiles, diagnostic metrics, and exportable tables without static/simulated output or Python notebook friction during live lecturer demos.

## Positioning

Combines ClustVis-style sidebar configuration + multi-stage workspace, Orange Data Mining's parameter rigor (K-Means++, multi-K Silhouette comparison, scatter projection, centroid inspection), and Dataiku-style cluster profile interpretation (member summaries, mean score comparisons, radar/parallel profile charts) in one self-contained browser tool.

## Operating Context

- Live academic demonstration on desktop browsers (with responsive fallback) in both **Bahasa Indonesia** and **English** (bilingual ID / EN toggle).
- Supports custom CSV drag-and-drop upload plus one-click loading of the bundled 1,990-row `student_scores.csv` (SC) benchmark dataset.

## Capabilities and Constraints

- **Confirmed Capabilities:**
  1. CSV upload, parsing, type inference (numeric vs categorical/ID), missing-value/duplicate diagnostics, and interactive data preview.
  2. Numeric attribute selector (only valid `numeric` columns; `identifier` columns such as `id` are excluded from distance calculations and kept as metadata; defaults to the 7 academic score columns when present: `math_score`, `history_score`, `physics_score`, `chemistry_score`, `biology_score`, `english_score`, `geography_score`).
  3. K-Means configuration: `K` (`2..10`), initialization (`K-Means++` or `Random`), optional Z-score standardization (`StandardScaler`), `maxIterations`, `nInit` (best inertia across restarts), and deterministic random seed for reproducibility.
  4. Elbow Method (WCSS / Inertia curve across `K = 2..10` with automatic knee suggestion) + Multi-K Silhouette Score comparison.
  5. Real K-Means clustering executed in a Web Worker (non-blocking UI), reporting iteration count, convergence status, inertia (WCSS), Silhouette Score, and Davies-Bouldin Index.
  6. Results & interpretation: cluster size distribution, centroid matrix (both standardized and original score scale), 2D scatter plot (2D PCA or user-chosen X/Y subject axes) with cluster coloring & centroid markers, per-cluster subject mean profile comparison, searchable/filterable cluster member table, and CSV/JSON export.
- **Constraints:**
  - Zero dummy/hardcoded clustering results; all calculations execute on the actual loaded dataset.
  - Avoid generic dashboard card-grid clutter; keep controls anchored in a dedicated analysis sidebar and staged results workspace.

## Evidence on Hand

- `public/datasets/student_scores.csv` (copied from `D:\DOWNLOAD\student_scores.csv`, originally sourced from [Sling Academy — Student Scores Sample Data](https://www.slingacademy.com/article/student-scores-sample-data-csv-json-xlsx-xml/)): 1,990 **synthetic/fictional** student rows (preprocessed with 10 incomplete/outlier rows removed), 17 columns, 0 missing values, 7 academic score attributes (`math_score`, `history_score`, `physics_score`, `chemistry_score`, `biology_score`, `english_score`, `geography_score`). Used for algorithm demonstration and profiling validation rather than empirical claims about real student populations.

## Product Principles

1. **Methodological Transparency:** Every clustering metric (WCSS, Silhouette, DBI, PCA explained variance, iteration convergence, standardization state) is real and inspectable for academic defense.
2. **Guided Analytical Flow:** Follow a clear progression from Data & Validation → Optimal K Diagnostics (Elbow & Silhouette) → Cluster Interpretation & Members → Export.
3. **Bilingual Clarity (ID / EN):** Seamless Indonesian/English switching without losing active dataset or clustering state.
4. **Zero-Friction Demo Reliability:** Runs entirely client-side with Web Worker responsiveness and one-click sample loading of `student_scores.csv`.

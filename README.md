# data-mining-kmeans-web

Web-based K-Means Clustering analysis platform for educational Data Mining research (student academic performance profiling).

Synthesizes:
- **ClustVis**: Left conditional configuration rail + sequential staged workflow + CSV upload & validation.
- **Orange Data Mining**: `K-Means++` / `Random` initialization, Z-score standardization, Multi-K optimization sweep (`From K_min to K_max`), and comparative Silhouette Score ranking alongside the Elbow Method.
- **Dataiku DSS + Research Conclusion Panel**: Summary distribution, one-click semantic tier auto-labeling, feature-deviation Heatmap, grouped bar/radar cluster profiles, plus post-clustering pedagogical conclusions & cohort subject difficulty ranking inspired by Fauji & Farokhah (JOSH, Vol. 6 No. 3, 2025).

## Quick Start

```powershell
npm install
npm run dev
```

Or run the unit tests and production build:

```powershell
npm test
npm run build
npm run preview
```

## Bundled Benchmark Dataset & Methodological Notes

- `public/datasets/student_scores.csv` (1,990 preprocessed student rows × 17 columns, 0 missing values, 7 numeric subject attributes: `math_score`, `history_score`, `physics_score`, `chemistry_score`, `biology_score`, `english_score`, `geography_score`).
- **Dataset Source & Scope**: Sourced from [Sling Academy — Student Scores Sample Data](https://www.slingacademy.com/article/student-scores-sample-data-csv-json-xlsx-xml/). This dataset contains **synthetic/fictional** student records intended for algorithm demonstration, validation, and exploratory profiling—not empirical claims about a real student population.
- **Standardization Note**: Z-score standardization (`StandardScaler`) is enabled by default so subjects with different variances carry equal weight in Euclidean distance calculations even when all share a `0–100` score range. You can toggle standardization off in the sidebar to compare unstandardized vs standardized clustering results.
- **K Range & Silhouettes**: Supports `K = 2..10` (defaulting to Elbow & Silhouette sweep first). Datasets up to 3,500 rows (including `student_scores.csv`) compute exact individual Silhouette scores; larger datasets use deterministic stratified sampling and explicitly mark non-sampled rows rather than exporting cluster averages as individual scores.

## Deployment

- Run locally via `npm run dev` or `npm run preview`, or deploy the `dist/` bundle to any static host (`base: './'` is configured in `vite.config.ts`).
- A manual GitHub Pages workflow is included at [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

## Documentation

- [`AGENTS.md`](AGENTS.md) — Agent rules, guardrails, and build/test commands
- [`HANDOFF.md`](HANDOFF.md) — Active session status, blockers, and verification results
- [`CHANGELOG.md`](CHANGELOG.md) — Notable changes ([Keep a Changelog](https://keepachangelog.com/))
- [`DESIGN.md`](DESIGN.md) — Visual design system, tokens, and typography
- [`PRODUCT.md`](PRODUCT.md) — Product scope and user workflows
- [`docs/PRD.md`](docs/PRD.md) — Product requirements & acceptance criteria
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — System topology and Web Worker seams
- [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) — Data schemas and export contracts
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — Milestones and Definition of Done
- [`docs/adr/`](docs/adr/) — Architecture Decision Records

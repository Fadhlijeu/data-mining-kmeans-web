# data-mining-kmeans-web

Web-based K-Means Clustering analysis platform for educational Data Mining research (student academic performance profiling).

Synthesizes:
- **ClustVis**: Left conditional configuration rail + sequential staged workflow + CSV upload & validation.
- **Orange Data Mining**: `K-Means++` / `Random` initialization, Z-score standardization, Multi-K optimization sweep (`From K_min to K_max`), and comparative Silhouette Score ranking alongside the Elbow Method.
- **Dataiku DSS**: Summary distribution & inline cluster renaming, feature-deviation Heatmap (vs global mean), grouped bar & radar cluster profiles, and categorical metadata breakdowns.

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

## Bundled Benchmark Dataset

- `public/datasets/student-scores.csv` (2,000 student rows × 17 columns, 0 missing values, 7 numeric subject attributes: `math_score`, `history_score`, `physics_score`, `chemistry_score`, `biology_score`, `english_score`, `geography_score`).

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

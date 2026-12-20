# System Architecture — data-mining-kmeans-web

- **Type**: web (client-side SPA + Web Worker compute engine)
- **Tech Stack**: React 19, TypeScript, Vite, Tailwind CSS v4, Web Workers, Vitest

---

## 1. High-Level Topology

```mermaid
flowchart LR
  UI["React UI Shell (ClustVis / Orange / Dataiku)"] --> Worker["Web Worker (clustering.worker.ts)"]
  Worker --> Pipeline["Pure Pipeline (pipeline.ts)"]
  Pipeline --> Parser["CSV & Profiler (csvParser.ts)"]
  Pipeline --> Prep["Preprocessing & Z-Score (preprocessing.ts)"]
  Pipeline --> KM["K-Means++ / Lloyd (kmeans.ts)"]
  Pipeline --> Metrics["Silhouette / DBI / Elbow (metrics.ts)"]
  Pipeline --> PCA["Jacobi PCA (pca.ts)"]
  Pipeline --> Interp["Cluster Profiles (interpreter.ts)"]
```

## 2. Module Boundaries & Seams

| Module | Responsibility | Allowed Dependencies |
| :--- | :--- | :--- |
| `src/core/*` | Pure mathematical algorithms, CSV parsing, validation, PCA, metrics, exports | `src/types/clustering.ts` only (no DOM/React) |
| `src/workers/clustering.worker.ts` | Asynchronous off-thread execution and progress messaging | `src/core/pipeline.ts` |
| `src/components/*` | Staged UI views, HiDPI Canvas scatter, SVG charts, bilingual controls | `src/core/exporter.ts`, `src/constants/*`, `src/i18n/*` |

## 3. Key Technical Constraints

- Pure domain logic in `src/core/` enables fast headless Vitest verification against the real `public/datasets/student_scores.csv` file without browser mocks.
- Exact `O(N^2)` Silhouette computation is used up to 3,500 rows (`1,990` rows in `SC` runs exact); larger uploads automatically switch to deterministic stratified sampling while disclosing sample size.
- See [`DATA_MODEL.md`](DATA_MODEL.md) and [`adr/0001-initial-architecture.md`](adr/0001-initial-architecture.md).

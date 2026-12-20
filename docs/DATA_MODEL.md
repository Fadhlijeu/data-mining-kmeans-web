# Data Model & Contracts — data-mining-kmeans-web

## 1. In-Memory Analytical State

Because all CSV parsing and clustering execute client-side without external backend storage, state contracts are strongly typed in [`src/types/clustering.ts`](../../src/types/clustering.ts):

- **`ParsedDataset`**: Stores filename, delimiter (`',' | ';' | '\t'`), headers, raw string row records, duplicate count, missing count, and per-column `ColumnProfile` (`kind`, `isScoreColumn`, `min`, `max`, `mean`, `median`, `std`, `q1`, `q3`, `outlierCount`).
- **`KMeansConfig`**: Stores `kMode` (`'fixed' | 'range'`), `k`, `kMin`, `kMax`, `initMethod` (`'kmeans++' | 'random'`), `standardize`, `nInit`, `maxIterations`, `seed`, `missingStrategy` (`'drop' | 'mean'`).
- **`SweepResult`**: Stores `KSweepPoint[]` (`k`, `inertia`, `silhouette`, `dbi`, `iterations`, `converged`), `elbowK`, `bestSilhouetteK`.
- **`ClusteringResult`**: Stores `assignments`, `distancesToCentroid`, `sampleSilhouettes`, `centroidsOriginal`, `centroidsScaled`, `inertia`, `silhouetteScore`, `dbi`, `pca` (`PcaResult`), and `profiles` (`ClusterProfile[]`).

## 2. Export Formats

1. **Annotated Clustered CSV**: All original CSV columns + `cluster_id`, `cluster_label`, `distance_to_centroid`, `silhouette_score`.
2. **Centroids & Deviation CSV**: Per-cluster size, percentage, mean silhouette, feature means, and standardized Z-deviations.
3. **JSON Research Summary**: Full `AnalysisReportPayload` including dataset metadata, K-Means configuration, quality metrics, PCA explained variance ratios, cluster centroids, and sweep curves.

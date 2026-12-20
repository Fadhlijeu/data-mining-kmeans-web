import { buildClusterProfiles } from './interpreter';
import { runKMeans } from './kmeans';
import { computeDaviesBouldinIndex, computeSilhouetteScores, detectElbowKneeK } from './metrics';
import { computePca } from './pca';
import { prepareFeatureMatrix, unscaleCentroid } from './preprocessing';
import type {
  ClusteringResult,
  KMeansConfig,
  KSweepPoint,
  ParsedDataset,
  SweepResult,
} from '../types/clustering';

export function executeClusteringPipeline(
  dataset: ParsedDataset,
  selectedFeatures: string[],
  config: KMeansConfig
): ClusteringResult {
  const start = performance.now();
  const matrix = prepareFeatureMatrix(
    dataset,
    selectedFeatures,
    config.standardize,
    config.missingStrategy
  );

  const safeK = Math.max(2, Math.min(config.k, 10, matrix.scaledValues.length - 1));
  const effectiveConfig: KMeansConfig = { ...config, k: safeK };

  const km = runKMeans(matrix.scaledValues, {
    k: safeK,
    initMethod: effectiveConfig.initMethod,
    nInit: effectiveConfig.nInit,
    maxIterations: effectiveConfig.maxIterations,
    seed: effectiveConfig.seed,
  });

  const silhouette = computeSilhouetteScores(
    matrix.scaledValues,
    km.assignments,
    safeK,
    effectiveConfig.seed
  );

  const dbi = computeDaviesBouldinIndex(matrix.scaledValues, km.assignments, km.centroids);
  const pca = computePca(matrix.scaledValues, km.centroids, 3);

  const centroidsOriginal = km.centroids.map((c) =>
    unscaleCentroid(c, matrix.means, matrix.stds, effectiveConfig.standardize)
  );

  const profiles = buildClusterProfiles(
    dataset,
    matrix,
    km.assignments,
    km.distancesToCentroid,
    silhouette.sampleScores,
    silhouette.clusterScores,
    safeK
  );

  return {
    config: effectiveConfig,
    features: matrix.features,
    rowIndices: matrix.rowIndices,
    droppedRowCount: matrix.droppedRowCount,
    imputedCellCount: matrix.imputedCellCount,
    means: matrix.means,
    stds: matrix.stds,
    assignments: km.assignments,
    distancesToCentroid: km.distancesToCentroid,
    sampleSilhouettes: silhouette.sampleScores,
    centroidsOriginal,
    centroidsScaled: km.centroids,
    inertia: km.inertia,
    silhouetteScore: silhouette.meanScore,
    silhouetteSampled: silhouette.sampled,
    silhouetteEvaluatedCount: silhouette.evaluatedCount,
    dbi,
    iterations: km.iterations,
    converged: km.converged,
    durationMs: performance.now() - start,
    pca,
    profiles,
  };
}

export function executeKSweepPipeline(
  dataset: ParsedDataset,
  selectedFeatures: string[],
  config: KMeansConfig,
  onProgress?: (currentK: number, minK: number, maxK: number) => void
): SweepResult {
  const start = performance.now();
  const matrix = prepareFeatureMatrix(
    dataset,
    selectedFeatures,
    config.standardize,
    config.missingStrategy
  );

  const maxAllowed = Math.min(10, matrix.scaledValues.length - 1);
  const minK = Math.max(2, Math.min(config.kMin, maxAllowed));
  const maxK = Math.max(minK, Math.min(config.kMax, maxAllowed));

  const points: KSweepPoint[] = [];
  let silhouetteSampled = false;
  let silhouetteSampleSize = matrix.scaledValues.length;

  for (let k = minK; k <= maxK; k++) {
    onProgress?.(k, minK, maxK);
    const km = runKMeans(matrix.scaledValues, {
      k,
      initMethod: config.initMethod,
      nInit: Math.min(config.nInit, 8),
      maxIterations: config.maxIterations,
      seed: config.seed,
    });

    const sil = computeSilhouetteScores(
      matrix.scaledValues,
      km.assignments,
      k,
      config.seed,
      2500
    );
    silhouetteSampled = silhouetteSampled || sil.sampled;
    silhouetteSampleSize = sil.evaluatedCount;

    const dbi = computeDaviesBouldinIndex(matrix.scaledValues, km.assignments, km.centroids);

    points.push({
      k,
      inertia: km.inertia,
      silhouette: sil.meanScore,
      dbi,
      iterations: km.iterations,
      converged: km.converged,
    });
  }

  const elbowK = detectElbowKneeK(points);
  const bestSilhouetteK = points.reduce(
    (best, pt) => (pt.silhouette > best.silhouette ? pt : best),
    points[0]
  ).k;

  return {
    points,
    elbowK,
    bestSilhouetteK,
    silhouetteSampled,
    silhouetteSampleSize,
    durationMs: performance.now() - start,
  };
}

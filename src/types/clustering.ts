export type Language = 'id' | 'en';

export type ColumnKind = 'numeric' | 'categorical' | 'boolean' | 'identifier';

export interface ColumnProfile {
  name: string;
  index: number;
  kind: ColumnKind;
  isScoreColumn: boolean;
  nonNullCount: number;
  missingCount: number;
  uniqueCount: number;
  // Numeric statistics (present when numeric or identifier with numbers)
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  std?: number;
  q1?: number;
  q3?: number;
  outlierCount?: number;
  topCategories?: Array<{ value: string; count: number }>;
}

export interface ParsedDataset {
  fingerprint: string;
  fileName: string;
  fileSizeBytes: number;
  delimiter: ',' | ';' | '\t';
  headers: string[];
  rows: Record<string, string>[];
  rowCount: number;
  columnCount: number;
  duplicateRowCount: number;
  totalMissingCells: number;
  columns: ColumnProfile[];
}

export type InitMethod = 'kmeans++' | 'random';
export type MissingStrategy = 'drop' | 'mean';

export interface KMeansConfig {
  kMode: 'fixed' | 'range';
  k: number;
  kMin: number;
  kMax: number;
  initMethod: InitMethod;
  standardize: boolean;
  nInit: number;
  maxIterations: number;
  seed: number;
  missingStrategy: MissingStrategy;
}

export interface PreparedMatrix {
  features: string[];
  rowIndices: number[]; // Original row index in ParsedDataset.rows
  rawValues: number[][]; // N x D original scale
  scaledValues: number[][]; // N x D standardized (or same as rawValues if standardize=false)
  means: number[];
  stds: number[];
  droppedRowCount: number;
  imputedCellCount: number;
}

export interface KSweepPoint {
  k: number;
  inertia: number; // WCSS
  silhouette: number;
  dbi: number;
  iterations: number;
  converged: boolean;
}

export interface SweepResult {
  points: KSweepPoint[];
  elbowK: number;
  bestSilhouetteK: number;
  silhouetteSampled: boolean;
  silhouetteSampleSize: number;
  durationMs: number;
}

export interface PcaResult {
  componentsCount: number;
  explainedVarianceRatio: number[]; // Length = componentsCount
  projectedPoints: number[][]; // N x componentsCount
  projectedCentroids: number[][]; // K x componentsCount
  loadings: number[][]; // D x componentsCount (contribution of each feature)
}

export interface ClusterFeatureStat {
  feature: string;
  clusterMean: number;
  clusterStd: number;
  globalMean: number;
  globalStd: number;
  deltaFromGlobal: number;
  zDeviation: number; // (clusterMean - globalMean) / globalStd
}

export interface CategoricalBreakdown {
  column: string;
  distribution: Array<{
    value: string;
    count: number;
    percent: number;
    globalPercent: number;
  }>;
}

export interface ClusterProfile {
  clusterId: number;
  defaultLabel: string;
  customLabel?: string;
  size: number;
  percentage: number;
  meanSilhouette: number;
  meanDistance: number;
  overallMeanScore: number;
  globalMeanScore: number;
  featureStats: ClusterFeatureStat[];
  topStrengths: ClusterFeatureStat[];
  topWeaknesses: ClusterFeatureStat[];
  categoricalBreakdowns: CategoricalBreakdown[];
}

export interface ClusteringResult {
  config: KMeansConfig;
  features: string[];
  rowIndices: number[];
  droppedRowCount: number;
  imputedCellCount: number;
  means: number[];
  stds: number[];
  assignments: number[]; // Length = N (0..K-1)
  distancesToCentroid: number[]; // Length = N (Euclidean distance in active clustering space)
  sampleSilhouettes: Array<number | null>; // Length = N (null when row excluded from stratified sampling)
  centroidsOriginal: number[][]; // K x D
  centroidsScaled: number[][]; // K x D
  inertia: number;
  silhouetteScore: number;
  silhouetteSampled: boolean;
  silhouetteEvaluatedCount: number;
  dbi: number;
  iterations: number;
  converged: boolean;
  durationMs: number;
  pca: PcaResult;
  profiles: ClusterProfile[];
}

export interface AnalysisReportPayload {
  dataset: {
    fileName: string;
    rowCount: number;
    columnCount: number;
    selectedFeatures: string[];
  };
  config: KMeansConfig;
  metrics: {
    k: number;
    inertiaWCSS: number;
    silhouetteScore: number;
    silhouetteSampled: boolean;
    silhouetteEvaluatedCount: number;
    daviesBouldinIndex: number;
    iterations: number;
    converged: boolean;
  };
  pcaExplainedVariance: number[];
  clusters: Array<{
    clusterId: number;
    label: string;
    size: number;
    percentage: number;
    meanSilhouette: number;
    centroidsOriginal: Record<string, number>;
    centroidsStandardized: Record<string, number>;
  }>;
  sweep?: SweepResult | null;
}

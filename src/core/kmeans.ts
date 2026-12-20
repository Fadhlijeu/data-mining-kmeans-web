import type { InitMethod } from '../types/clustering';

export interface KMeansSingleRunOptions {
  k: number;
  initMethod: InitMethod;
  nInit: number;
  maxIterations: number;
  seed: number;
  tolerance?: number;
}

export interface KMeansRunOutput {
  k: number;
  assignments: number[];
  centroids: number[][];
  inertia: number;
  iterations: number;
  converged: boolean;
  distancesToCentroid: number[];
}

export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function squaredEuclideanDistance(a: number[], b: number[]): number {
  let sum = 0;
  for (let d = 0; d < a.length; d++) {
    const diff = a[d] - b[d];
    sum += diff * diff;
  }
  return sum;
}

function initCentroidsRandom(data: number[][], k: number, rng: () => number): number[][] {
  const n = data.length;
  const indices = Array.from({ length: n }, (_, i) => i);
  // Fisher-Yates partial shuffle for k distinct points
  for (let i = 0; i < k; i++) {
    const j = i + Math.floor(rng() * (n - i));
    const tmp = indices[i];
    indices[i] = indices[j];
    indices[j] = tmp;
  }
  return indices.slice(0, k).map((idx) => [...data[idx]]);
}

function initCentroidsKMeansPlusPlus(data: number[][], k: number, rng: () => number): number[][] {
  const n = data.length;
  const centroids: number[][] = [];
  const firstIdx = Math.floor(rng() * n);
  centroids.push([...data[firstIdx]]);

  const minSqDist = new Float64Array(n);
  minSqDist.fill(Infinity);

  for (let c = 1; c < k; c++) {
    const lastCentroid = centroids[c - 1];
    let totalDist = 0;

    for (let i = 0; i < n; i++) {
      const sqDist = squaredEuclideanDistance(data[i], lastCentroid);
      if (sqDist < minSqDist[i]) {
        minSqDist[i] = sqDist;
      }
      totalDist += minSqDist[i];
    }

    if (totalDist <= 1e-15) {
      // All remaining points coincide with existing centroids
      const fallbackIdx = Math.floor(rng() * n);
      centroids.push([...data[fallbackIdx]]);
      continue;
    }

    const target = rng() * totalDist;
    let cumulative = 0;
    let chosenIdx = n - 1;
    for (let i = 0; i < n; i++) {
      cumulative += minSqDist[i];
      if (cumulative >= target) {
        chosenIdx = i;
        break;
      }
    }
    centroids.push([...data[chosenIdx]]);
  }

  return centroids;
}

function runSingleLloyd(
  data: number[][],
  k: number,
  initMethod: InitMethod,
  maxIterations: number,
  tolerance: number,
  rng: () => number
): KMeansRunOutput {
  const n = data.length;
  const dims = data[0].length;

  let centroids =
    initMethod === 'kmeans++'
      ? initCentroidsKMeansPlusPlus(data, k, rng)
      : initCentroidsRandom(data, k, rng);

  const assignments = new Array<number>(n).fill(-1);
  const pointSqDists = new Float64Array(n);
  let iterations = 0;
  let converged = false;

  for (let iter = 1; iter <= maxIterations; iter++) {
    iterations = iter;
    let changed = false;

    // Assignment step
    for (let i = 0; i < n; i++) {
      const point = data[i];
      let bestCluster = 0;
      let bestSqDist = squaredEuclideanDistance(point, centroids[0]);
      for (let c = 1; c < k; c++) {
        const sqDist = squaredEuclideanDistance(point, centroids[c]);
        if (sqDist < bestSqDist) {
          bestSqDist = sqDist;
          bestCluster = c;
        }
      }
      if (assignments[i] !== bestCluster) {
        assignments[i] = bestCluster;
        changed = true;
      }
      pointSqDists[i] = bestSqDist;
    }

    // Update step
    const nextCentroids = Array.from({ length: k }, () => new Array<number>(dims).fill(0));
    const counts = new Array<number>(k).fill(0);

    for (let i = 0; i < n; i++) {
      const c = assignments[i];
      counts[c]++;
      const point = data[i];
      const target = nextCentroids[c];
      for (let d = 0; d < dims; d++) {
        target[d] += point[d];
      }
    }

    // Re-seed any empty cluster using the farthest point from a cluster with > 1 member
    for (let c = 0; c < k; c++) {
      if (counts[c] === 0) {
        let farthestIdx = -1;
        let maxSq = -1;
        for (let i = 0; i < n; i++) {
          if (counts[assignments[i]] <= 1) continue;
          if (pointSqDists[i] > maxSq) {
            maxSq = pointSqDists[i];
            farthestIdx = i;
          }
        }
        if (farthestIdx === -1) {
          break;
        }
        const prevCluster = assignments[farthestIdx];
        counts[prevCluster]--;
        for (let d = 0; d < dims; d++) {
          nextCentroids[prevCluster][d] -= data[farthestIdx][d];
        }
        assignments[farthestIdx] = c;
        counts[c] = 1;
        nextCentroids[c] = [...data[farthestIdx]];
        pointSqDists[farthestIdx] = 0;
        changed = true;
      }
    }

    let maxCentroidShiftSq = 0;
    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        for (let d = 0; d < dims; d++) {
          nextCentroids[c][d] /= counts[c];
        }
      }
      const shiftSq = squaredEuclideanDistance(centroids[c], nextCentroids[c]);
      if (shiftSq > maxCentroidShiftSq) {
        maxCentroidShiftSq = shiftSq;
      }
    }

    centroids = nextCentroids;

    if (!changed || maxCentroidShiftSq <= tolerance * tolerance) {
      converged = true;
      break;
    }
  }

  // Final exact inertia and distances
  let inertia = 0;
  const distancesToCentroid = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const sq = squaredEuclideanDistance(data[i], centroids[assignments[i]]);
    inertia += sq;
    distancesToCentroid[i] = Math.sqrt(sq);
  }

  return {
    k,
    assignments,
    centroids,
    inertia,
    iterations,
    converged,
    distancesToCentroid,
  };
}

export function runKMeans(data: number[][], options: KMeansSingleRunOptions): KMeansRunOutput {
  const n = data.length;
  const k = Math.max(2, Math.min(options.k, n - 1));
  const nInit = Math.max(1, options.nInit);
  const maxIterations = Math.max(1, options.maxIterations);
  const tolerance = options.tolerance ?? 1e-4;

  let bestResult: KMeansRunOutput | null = null;
  for (let run = 0; run < nInit; run++) {
    const rng = createSeededRng(options.seed + run * 9973);
    const candidate = runSingleLloyd(
      data,
      k,
      options.initMethod,
      maxIterations,
      tolerance,
      rng
    );
    if (!bestResult || candidate.inertia < bestResult.inertia) {
      bestResult = candidate;
    }
  }

  return bestResult!;
}

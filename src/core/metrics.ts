import { createSeededRng, squaredEuclideanDistance } from './kmeans';

export interface SilhouetteOutput {
  meanScore: number;
  sampleScores: number[]; // Length = N (approximated for non-sampled points if N > maxExactSamples)
  clusterScores: number[]; // Length = K
  sampled: boolean;
  evaluatedCount: number;
}

function euclideanDistance(a: number[], b: number[]): number {
  return Math.sqrt(squaredEuclideanDistance(a, b));
}

export function computeSilhouetteScores(
  data: number[][],
  assignments: number[],
  k: number,
  seed = 42,
  maxExactSamples = 3500
): SilhouetteOutput {
  const n = data.length;
  const sampled = n > maxExactSamples;

  let evalIndices: number[];
  if (!sampled) {
    evalIndices = Array.from({ length: n }, (_, i) => i);
  } else {
    // Stratified deterministic sample preserving cluster proportions
    const rng = createSeededRng(seed + 1337);
    const byCluster: number[][] = Array.from({ length: k }, () => []);
    for (let i = 0; i < n; i++) {
      byCluster[assignments[i]].push(i);
    }
    evalIndices = [];
    for (let c = 0; c < k; c++) {
      const members = byCluster[c];
      const quota = Math.max(1, Math.round((members.length / n) * maxExactSamples));
      for (let i = 0; i < Math.min(quota, members.length); i++) {
        const j = i + Math.floor(rng() * (members.length - i));
        const tmp = members[i];
        members[i] = members[j];
        members[j] = tmp;
        evalIndices.push(members[i]);
      }
    }
  }

  const m = evalIndices.length;
  const clusterTotals = new Array<number>(k).fill(0);
  const clusterCounts = new Array<number>(k).fill(0);
  for (let idx = 0; idx < m; idx++) {
    clusterCounts[assignments[evalIndices[idx]]]++;
  }

  const evalScores = new Float64Array(m);
  const dims = data[0].length;
  const sumDists = new Float64Array(k);

  for (let idxA = 0; idxA < m; idxA++) {
    const i = evalIndices[idxA];
    const ownCluster = assignments[i];

    if (clusterCounts[ownCluster] <= 1) {
      evalScores[idxA] = 0;
      continue;
    }

    sumDists.fill(0);
    const ptA = data[i];

    for (let idxB = 0; idxB < m; idxB++) {
      if (idxA === idxB) continue;
      const j = evalIndices[idxB];
      const ptB = data[j];
      let sq = 0;
      for (let d = 0; d < dims; d++) {
        const diff = ptA[d] - ptB[d];
        sq += diff * diff;
      }
      sumDists[assignments[j]] += Math.sqrt(sq);
    }

    const a = sumDists[ownCluster] / (clusterCounts[ownCluster] - 1);
    let b = Infinity;
    for (let c = 0; c < k; c++) {
      if (c === ownCluster || clusterCounts[c] === 0) continue;
      const meanInter = sumDists[c] / clusterCounts[c];
      if (meanInter < b) b = meanInter;
    }

    if (!Number.isFinite(b)) {
      evalScores[idxA] = 0;
    } else {
      const denom = Math.max(a, b);
      evalScores[idxA] = denom > 1e-12 ? (b - a) / denom : 0;
    }
    clusterTotals[ownCluster] += evalScores[idxA];
  }

  const sampleScores = new Array<number>(n).fill(0);
  if (!sampled) {
    for (let i = 0; i < n; i++) {
      sampleScores[i] = evalScores[i];
    }
  } else {
    const clusterMean = clusterTotals.map((t, c) => (clusterCounts[c] > 0 ? t / clusterCounts[c] : 0));
    for (let i = 0; i < n; i++) {
      sampleScores[i] = clusterMean[assignments[i]];
    }
    for (let idx = 0; idx < m; idx++) {
      sampleScores[evalIndices[idx]] = evalScores[idx];
    }
  }

  let totalScore = 0;
  for (let idx = 0; idx < m; idx++) {
    totalScore += evalScores[idx];
  }

  const clusterScores = clusterTotals.map((total, c) =>
    clusterCounts[c] > 0 ? total / clusterCounts[c] : 0
  );

  return {
    meanScore: m > 0 ? totalScore / m : 0,
    sampleScores,
    clusterScores,
    sampled,
    evaluatedCount: m,
  };
}

export function computeDaviesBouldinIndex(
  data: number[][],
  assignments: number[],
  centroids: number[][]
): number {
  const k = centroids.length;
  if (k < 2) return 0;

  const scatters = new Array<number>(k).fill(0);
  const counts = new Array<number>(k).fill(0);

  for (let i = 0; i < data.length; i++) {
    const c = assignments[i];
    scatters[c] += euclideanDistance(data[i], centroids[c]);
    counts[c]++;
  }

  for (let c = 0; c < k; c++) {
    scatters[c] = counts[c] > 0 ? scatters[c] / counts[c] : 0;
  }

  let dbSum = 0;
  for (let i = 0; i < k; i++) {
    let maxRatio = 0;
    for (let j = 0; j < k; j++) {
      if (i === j) continue;
      const dist = euclideanDistance(centroids[i], centroids[j]);
      if (dist <= 1e-12) continue;
      const ratio = (scatters[i] + scatters[j]) / dist;
      if (ratio > maxRatio) maxRatio = ratio;
    }
    dbSum += maxRatio;
  }

  return dbSum / k;
}

export function detectElbowKneeK(points: Array<{ k: number; inertia: number }>): number {
  if (points.length === 0) return 2;
  if (points.length <= 2) return points[0].k;

  const first = points[0];
  const last = points[points.length - 1];
  const xRange = last.k - first.k || 1;
  const yRange = first.inertia - last.inertia || 1;

  // Normalize x and y to [0, 1] so axis scales match cleanly, then compute perpendicular distance
  const x1 = 0;
  const y1 = 1;
  const x2 = 1;
  const y2 = 0;
  const lineLen = Math.hypot(x2 - x1, y2 - y1);

  let bestK = points[Math.floor(points.length / 2)].k;
  let maxDistance = -1;

  for (let i = 1; i < points.length - 1; i++) {
    const nx = (points[i].k - first.k) / xRange;
    const ny = (points[i].inertia - last.inertia) / yRange;
    const dist = Math.abs((y2 - y1) * nx - (x2 - x1) * ny + x2 * y1 - y2 * x1) / lineLen;
    if (dist > maxDistance) {
      maxDistance = dist;
      bestK = points[i].k;
    }
  }

  return bestK;
}

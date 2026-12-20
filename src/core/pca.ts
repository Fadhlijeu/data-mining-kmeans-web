import type { PcaResult } from '../types/clustering';

/**
 * Computes exact Principal Component Analysis (PCA) using covariance matrix
 * eigendecomposition via the symmetric Jacobi rotation algorithm.
 */
export function computePca(
  data: number[][],
  centroids: number[][],
  maxComponents = 3
): PcaResult {
  const n = data.length;
  const dims = data[0].length;
  const componentsCount = Math.min(dims, maxComponents);

  // 1. Center features on column means
  const means = new Array<number>(dims).fill(0);
  for (let i = 0; i < n; i++) {
    for (let d = 0; d < dims; d++) {
      means[d] += data[i][d];
    }
  }
  for (let d = 0; d < dims; d++) {
    means[d] /= n;
  }

  // 2. Build symmetric D x D covariance matrix
  const cov: number[][] = Array.from({ length: dims }, () => new Array<number>(dims).fill(0));
  const denom = Math.max(1, n - 1);

  for (let i = 0; i < n; i++) {
    const row = data[i];
    for (let a = 0; a < dims; a++) {
      const da = row[a] - means[a];
      for (let b = a; b < dims; b++) {
        cov[a][b] += da * (row[b] - means[b]);
      }
    }
  }
  for (let a = 0; a < dims; a++) {
    for (let b = a; b < dims; b++) {
      cov[a][b] /= denom;
      cov[b][a] = cov[a][b];
    }
  }

  // 3. Symmetric Jacobi eigendecomposition
  const A = cov.map((r) => [...r]);
  const V: number[][] = Array.from({ length: dims }, (_, i) =>
    Array.from({ length: dims }, (__, j) => (i === j ? 1 : 0))
  );

  const maxSweeps = Math.max(50, dims * dims * 12);
  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let p = 0;
    let q = 1;
    let maxOffDiag = 0;

    for (let i = 0; i < dims; i++) {
      for (let j = i + 1; j < dims; j++) {
        const val = Math.abs(A[i][j]);
        if (val > maxOffDiag) {
          maxOffDiag = val;
          p = i;
          q = j;
        }
      }
    }

    if (maxOffDiag < 1e-12) break;

    const app = A[p][p];
    const aqq = A[q][q];
    const apq = A[p][q];
    const tau = (aqq - app) / (2 * apq);
    const t =
      tau >= 0
        ? 1 / (tau + Math.sqrt(1 + tau * tau))
        : -1 / (-tau + Math.sqrt(1 + tau * tau));
    const c = 1 / Math.sqrt(1 + t * t);
    const s = t * c;

    A[p][p] = app - t * apq;
    A[q][q] = aqq + t * apq;
    A[p][q] = 0;
    A[q][p] = 0;

    for (let r = 0; r < dims; r++) {
      if (r === p || r === q) continue;
      const arp = A[r][p];
      const arq = A[r][q];
      A[r][p] = c * arp - s * arq;
      A[p][r] = A[r][p];
      A[r][q] = s * arp + c * arq;
      A[q][r] = A[r][q];
    }

    for (let r = 0; r < dims; r++) {
      const vrp = V[r][p];
      const vrq = V[r][q];
      V[r][p] = c * vrp - s * vrq;
      V[r][q] = s * vrp + c * vrq;
    }
  }

  // 4. Sort eigenpairs descending by eigenvalue
  const eigenPairs = Array.from({ length: dims }, (_, idx) => ({
    value: Math.max(0, A[idx][idx]),
    vector: V.map((row) => row[idx]),
  })).sort((a, b) => b.value - a.value);

  const totalVariance = eigenPairs.reduce((acc, p) => acc + p.value, 0) || 1;
  const topPairs = eigenPairs.slice(0, componentsCount);

  // Deterministic sign convention: make largest-magnitude loading positive
  for (const pair of topPairs) {
    let maxAbsIdx = 0;
    for (let d = 1; d < dims; d++) {
      if (Math.abs(pair.vector[d]) > Math.abs(pair.vector[maxAbsIdx])) {
        maxAbsIdx = d;
      }
    }
    if (pair.vector[maxAbsIdx] < 0) {
      for (let d = 0; d < dims; d++) {
        pair.vector[d] *= -1;
      }
    }
  }

  const explainedVarianceRatio = topPairs.map((p) => p.value / totalVariance);

  const loadings: number[][] = Array.from({ length: dims }, (_, d) =>
    topPairs.map((pair) => pair.vector[d])
  );

  const projectVector = (vec: number[]): number[] =>
    topPairs.map((pair) => {
      let dot = 0;
      for (let d = 0; d < dims; d++) {
        dot += (vec[d] - means[d]) * pair.vector[d];
      }
      return dot;
    });

  const projectedPoints = data.map(projectVector);
  const projectedCentroids = centroids.map(projectVector);

  return {
    componentsCount,
    explainedVarianceRatio,
    projectedPoints,
    projectedCentroids,
    loadings,
  };
}

import { isMissingCell } from './csvParser';
import type {
  CategoricalBreakdown,
  ClusterFeatureStat,
  ClusterProfile,
  ParsedDataset,
  PreparedMatrix,
} from '../types/clustering';

export function buildClusterProfiles(
  dataset: ParsedDataset,
  matrix: PreparedMatrix,
  assignments: number[],
  distancesToCentroid: number[],
  sampleSilhouettes: Array<number | null>,
  clusterSilhouettes: number[],
  k: number
): ClusterProfile[] {
  const n = matrix.rawValues.length;
  const dims = matrix.features.length;

  const memberIndicesByCluster: number[][] = Array.from({ length: k }, () => []);
  for (let i = 0; i < n; i++) {
    memberIndicesByCluster[assignments[i]].push(i);
  }

  const globalMeanScore =
    matrix.means.reduce((acc, m) => acc + m, 0) / Math.max(1, matrix.means.length);

  // Identify up to 4 informative categorical/boolean columns (e.g. gender, career_aspiration)
  const categoricalColumns = dataset.columns
    .filter(
      (col) =>
        (col.kind === 'categorical' || col.kind === 'boolean') &&
        col.uniqueCount >= 2 &&
        col.uniqueCount <= 20
    )
    .slice(0, 4);

  const globalCategoryShares = new Map<string, Map<string, number>>();
  for (const col of categoricalColumns) {
    const counts = new Map<string, number>();
    let valid = 0;
    for (const rIdx of matrix.rowIndices) {
      const val = dataset.rows[rIdx][col.name];
      if (isMissingCell(val)) continue;
      const trimmed = val.trim();
      counts.set(trimmed, (counts.get(trimmed) ?? 0) + 1);
      valid++;
    }
    const shares = new Map<string, number>();
    for (const [kVal, cnt] of counts.entries()) {
      shares.set(kVal, valid > 0 ? (cnt / valid) * 100 : 0);
    }
    globalCategoryShares.set(col.name, shares);
  }

  const profiles: ClusterProfile[] = [];

  for (let c = 0; c < k; c++) {
    const members = memberIndicesByCluster[c];
    const size = members.length;
    const percentage = n > 0 ? (size / n) * 100 : 0;

    let distSum = 0;
    let silSum = 0;
    let silCount = 0;
    for (const i of members) {
      distSum += distancesToCentroid[i];
      const silVal = sampleSilhouettes[i];
      if (silVal !== null) {
        silSum += silVal;
        silCount++;
      }
    }

    const featureStats: ClusterFeatureStat[] = matrix.features.map((feat, d) => {
      const gMean = matrix.means[d];
      const gStd = matrix.stds[d];
      if (size === 0) {
        return {
          feature: feat,
          clusterMean: gMean,
          clusterStd: 0,
          globalMean: gMean,
          globalStd: gStd,
          deltaFromGlobal: 0,
          zDeviation: 0,
        };
      }

      let sum = 0;
      for (const i of members) {
        sum += matrix.rawValues[i][d];
      }
      const cMean = sum / size;
      let varSum = 0;
      for (const i of members) {
        const diff = matrix.rawValues[i][d] - cMean;
        varSum += diff * diff;
      }
      const cStd = Math.sqrt(varSum / size);
      const deltaFromGlobal = cMean - gMean;
      const zDeviation = gStd > 1e-12 ? deltaFromGlobal / gStd : 0;

      return {
        feature: feat,
        clusterMean: cMean,
        clusterStd: cStd,
        globalMean: gMean,
        globalStd: gStd,
        deltaFromGlobal,
        zDeviation,
      };
    });

    const overallMeanScore =
      featureStats.reduce((acc, s) => acc + s.clusterMean, 0) / Math.max(1, dims);

    const topStrengths = [...featureStats]
      .filter((s) => s.zDeviation > 0.08)
      .sort((a, b) => b.zDeviation - a.zDeviation)
      .slice(0, 3);

    const topWeaknesses = [...featureStats]
      .filter((s) => s.zDeviation < -0.08)
      .sort((a, b) => a.zDeviation - b.zDeviation)
      .slice(0, 3);

    const categoricalBreakdowns: CategoricalBreakdown[] = categoricalColumns.map((col) => {
      const counts = new Map<string, number>();
      let valid = 0;
      for (const i of members) {
        const rIdx = matrix.rowIndices[i];
        const raw = dataset.rows[rIdx][col.name];
        if (isMissingCell(raw)) continue;
        const val = raw.trim();
        counts.set(val, (counts.get(val) ?? 0) + 1);
        valid++;
      }
      const gShares = globalCategoryShares.get(col.name)!;
      const distribution = [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([value, count]) => ({
          value,
          count,
          percent: valid > 0 ? (count / valid) * 100 : 0,
          globalPercent: gShares.get(value) ?? 0,
        }));

      return { column: col.name, distribution };
    });

    profiles.push({
      clusterId: c,
      defaultLabel: `Cluster ${c + 1}`,
      size,
      percentage,
      meanSilhouette: clusterSilhouettes[c] ?? (silCount > 0 ? silSum / silCount : 0),
      meanDistance: size > 0 ? distSum / size : 0,
      overallMeanScore,
      globalMeanScore,
      featureStats,
      topStrengths,
      topWeaknesses,
      categoricalBreakdowns,
    });
  }

  return profiles;
}

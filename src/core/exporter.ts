import { isSensitiveColumnName } from './csvParser';
import type { AnalysisReportPayload, ClusteringResult, ParsedDataset, SweepResult } from '../types/clustering';

function escapeCsvField(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildClusteredDatasetCsv(
  dataset: ParsedDataset,
  result: ClusteringResult,
  clusterNames: Record<number, string>,
  includeSensitive = false
): string {
  const exportHeaders = includeSensitive
    ? dataset.headers
    : dataset.headers.filter((h) => !isSensitiveColumnName(h));

  const headers = [
    ...exportHeaders,
    'cluster_id',
    'cluster_label',
    'distance_to_centroid',
    'silhouette_score',
    'silhouette_status',
  ];

  const rowAssignmentMap = new Map<
    number,
    { clusterId: number; label: string; dist: number; sil: number | null }
  >();

  for (let i = 0; i < result.rowIndices.length; i++) {
    const origIdx = result.rowIndices[i];
    const cId = result.assignments[i];
    rowAssignmentMap.set(origIdx, {
      clusterId: cId + 1,
      label: clusterNames[cId] || `Cluster ${cId + 1}`,
      dist: result.distancesToCentroid[i],
      sil: result.sampleSilhouettes[i],
    });
  }

  const lines: string[] = [headers.map(escapeCsvField).join(',')];

  for (let rIdx = 0; rIdx < dataset.rows.length; rIdx++) {
    const row = dataset.rows[rIdx];
    const assigned = rowAssignmentMap.get(rIdx);
    const baseValues = exportHeaders.map((h) => escapeCsvField(row[h]));
    if (assigned) {
      baseValues.push(
        escapeCsvField(assigned.clusterId),
        escapeCsvField(assigned.label),
        escapeCsvField(assigned.dist.toFixed(6)),
        escapeCsvField(assigned.sil !== null ? assigned.sil.toFixed(6) : ''),
        escapeCsvField(assigned.sil !== null ? 'exact' : 'not_sampled')
      );
    } else {
      baseValues.push('', 'EXCLUDED_MISSING', '', '', 'excluded');
    }
    lines.push(baseValues.join(','));
  }

  return lines.join('\r\n');
}

export function buildCentroidsCsv(
  result: ClusteringResult,
  clusterNames: Record<number, string>
): string {
  const headers = [
    'cluster_id',
    'cluster_label',
    'size',
    'percentage',
    'mean_silhouette',
    ...result.features.map((f) => `${f}_mean`),
    ...result.features.map((f) => `${f}_z_dev`),
  ];

  const lines: string[] = [headers.map(escapeCsvField).join(',')];
  for (const profile of result.profiles) {
    const row: Array<string | number> = [
      profile.clusterId + 1,
      clusterNames[profile.clusterId] || profile.defaultLabel,
      profile.size,
      profile.percentage.toFixed(2),
      profile.meanSilhouette.toFixed(4),
      ...profile.featureStats.map((s) => s.clusterMean.toFixed(4)),
      ...profile.featureStats.map((s) => s.zDeviation.toFixed(4)),
    ];
    lines.push(row.map(escapeCsvField).join(','));
  }

  return lines.join('\r\n');
}

export function buildJsonReport(
  dataset: ParsedDataset,
  result: ClusteringResult,
  sweep: SweepResult | null,
  clusterNames: Record<number, string>
): AnalysisReportPayload {
  return {
    dataset: {
      fileName: dataset.fileName,
      rowCount: dataset.rowCount,
      columnCount: dataset.columnCount,
      selectedFeatures: result.features,
    },
    config: result.config,
    metrics: {
      k: result.config.k,
      inertiaWCSS: Number(result.inertia.toFixed(4)),
      silhouetteScore: Number(result.silhouetteScore.toFixed(4)),
      silhouetteSampled: result.silhouetteSampled,
      silhouetteEvaluatedCount: result.silhouetteEvaluatedCount,
      daviesBouldinIndex: Number(result.dbi.toFixed(4)),
      iterations: result.iterations,
      converged: result.converged,
    },
    pcaExplainedVariance: result.pca.explainedVarianceRatio.map((v) => Number(v.toFixed(4))),
    clusters: result.profiles.map((p, idx) => {
      const centroidsOriginal: Record<string, number> = {};
      const centroidsStandardized: Record<string, number> = {};
      result.features.forEach((feat, d) => {
        centroidsOriginal[feat] = Number(result.centroidsOriginal[idx][d].toFixed(4));
        centroidsStandardized[feat] = Number(result.centroidsScaled[idx][d].toFixed(4));
      });
      return {
        clusterId: p.clusterId + 1,
        label: clusterNames[p.clusterId] || p.defaultLabel,
        size: p.size,
        percentage: Number(p.percentage.toFixed(2)),
        meanSilhouette: Number(p.meanSilhouette.toFixed(4)),
        centroidsOriginal,
        centroidsStandardized,
      };
    }),
    sweep,
  };
}

export function triggerDownload(content: string | Blob, fileName: string, mimeType: string): void {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

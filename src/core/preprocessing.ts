import { parseNumericValue } from './csvParser';
import type { MissingStrategy, ParsedDataset, PreparedMatrix } from '../types/clustering';

export function prepareFeatureMatrix(
  dataset: ParsedDataset,
  selectedFeatures: string[],
  standardize: boolean,
  missingStrategy: MissingStrategy = 'drop'
): PreparedMatrix {
  if (selectedFeatures.length < 2) {
    throw new Error('Select at least 2 numeric features for K-Means clustering.');
  }

  for (const feat of selectedFeatures) {
    const col = dataset.columns.find((c) => c.name === feat);
    if (!col || col.kind !== 'numeric') {
      throw new Error(`Column "${feat}" is not a valid numeric clustering feature.`);
    }
  }

  const featureCount = selectedFeatures.length;
  const parsedRows: Array<{ index: number; values: Array<number | null> }> = [];

  for (let i = 0; i < dataset.rows.length; i++) {
    const row = dataset.rows[i];
    const values = selectedFeatures.map((feat) => parseNumericValue(row[feat]));
    parsedRows.push({ index: i, values });
  }

  // Compute column means from non-null values for optional mean imputation
  const colSums = new Array<number>(featureCount).fill(0);
  const colCounts = new Array<number>(featureCount).fill(0);
  for (const r of parsedRows) {
    for (let d = 0; d < featureCount; d++) {
      const v = r.values[d];
      if (v !== null) {
        colSums[d] += v;
        colCounts[d]++;
      }
    }
  }
  const colImputeMeans = colSums.map((s, d) => (colCounts[d] > 0 ? s / colCounts[d] : 0));

  const rowIndices: number[] = [];
  const rawValues: number[][] = [];
  let droppedRowCount = 0;
  let imputedCellCount = 0;

  for (const r of parsedRows) {
    const hasMissing = r.values.some((v) => v === null);
    if (hasMissing && missingStrategy === 'drop') {
      droppedRowCount++;
      continue;
    }

    const cleanRow: number[] = new Array<number>(featureCount);
    for (let d = 0; d < featureCount; d++) {
      const v = r.values[d];
      if (v === null) {
        cleanRow[d] = colImputeMeans[d];
        imputedCellCount++;
      } else {
        cleanRow[d] = v;
      }
    }
    rowIndices.push(r.index);
    rawValues.push(cleanRow);
  }

  if (rawValues.length < 3) {
    throw new Error('At least 3 valid rows are required after handling missing values.');
  }

  const n = rawValues.length;
  const means = new Array<number>(featureCount).fill(0);
  for (let i = 0; i < n; i++) {
    for (let d = 0; d < featureCount; d++) {
      means[d] += rawValues[i][d];
    }
  }
  for (let d = 0; d < featureCount; d++) {
    means[d] /= n;
  }

  const stds = new Array<number>(featureCount).fill(0);
  for (let i = 0; i < n; i++) {
    for (let d = 0; d < featureCount; d++) {
      const diff = rawValues[i][d] - means[d];
      stds[d] += diff * diff;
    }
  }
  for (let d = 0; d < featureCount; d++) {
    stds[d] = Math.sqrt(stds[d] / n);
  }

  const scaledValues: number[][] = rawValues.map((row) => {
    if (!standardize) return [...row];
    return row.map((v, d) => (stds[d] > 1e-12 ? (v - means[d]) / stds[d] : 0));
  });

  return {
    features: [...selectedFeatures],
    rowIndices,
    rawValues,
    scaledValues,
    means,
    stds,
    droppedRowCount,
    imputedCellCount,
  };
}

export function unscaleCentroid(
  centroidScaled: number[],
  means: number[],
  stds: number[],
  standardized: boolean
): number[] {
  if (!standardized) return [...centroidScaled];
  return centroidScaled.map((val, d) => (stds[d] > 1e-12 ? val * stds[d] + means[d] : means[d]));
}

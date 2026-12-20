import type { ColumnKind, ColumnProfile, ParsedDataset } from '../types/clustering';

const MISSING_TOKENS = new Set(['', 'na', 'n/a', 'nan', 'null', 'none', 'undefined', '-']);

export function isSensitiveColumnName(name: string): boolean {
  const lower = name.toLowerCase().trim();
  return (
    lower.includes('email') ||
    lower.includes('e-mail') ||
    lower.includes('phone') ||
    lower.includes('telepon') ||
    lower.includes('mobile') ||
    lower === 'nik' ||
    lower.includes('address') ||
    lower.includes('alamat')
  );
}

function computeContentFingerprint(text: string, fileName: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `${fileName}:${text.length}:${(hash >>> 0).toString(16)}`;
}

export function detectDelimiter(sampleText: string): ',' | ';' | '\t' {
  const firstLines = sampleText.split(/\r?\n/).slice(0, 5).filter((line) => line.trim().length > 0);
  if (firstLines.length === 0) return ',';
  const candidates: Array<',' | ';' | '\t'> = [',', ';', '\t'];
  let best: ',' | ';' | '\t' = ',';
  let bestScore = -1;

  for (const delim of candidates) {
    const counts = firstLines.map((line) => splitCsvLine(line, delim).length);
    const first = counts[0];
    if (first <= 1) continue;
    const consistent = counts.every((c) => c === first) ? 1 : 0;
    const score = consistent * 1000 + first;
    if (score > bestScore) {
      bestScore = score;
      best = delim;
    }
  }
  return best;
}

export function splitCsvLine(line: string, delimiter: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

export function parseCsvMatrix(rawText: string, explicitDelimiter?: ',' | ';' | '\t'): string[][] {
  const cleaned = rawText.replace(/^\uFEFF/, '');
  const delimiter = explicitDelimiter ?? detectDelimiter(cleaned);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      if (cleaned[i + 1] === '\n') i++;
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) {
      rows.push(row);
    }
  }

  return rows;
}

export function isMissingCell(value: string | undefined): boolean {
  if (value === undefined) return true;
  return MISSING_TOKENS.has(value.trim().toLowerCase());
}

export function parseNumericValue(value: string | undefined): number | null {
  if (isMissingCell(value)) return null;
  const trimmed = value!.trim();
  const num = Number(trimmed);
  if (Number.isFinite(num)) return num;
  // Support European decimal comma when delimiter is semicolon/tab
  if (/^-?\d+,\d+$/.test(trimmed)) {
    const normalized = Number(trimmed.replace(',', '.'));
    return Number.isFinite(normalized) ? normalized : null;
  }
  return null;
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function looksLikeIdColumn(name: string, numericValues: number[], nonNullCount: number): boolean {
  const lower = name.toLowerCase().trim();
  if (
    lower === 'id' ||
    lower.endsWith('_id') ||
    lower === 'nim' ||
    lower === 'nis' ||
    lower === 'nisn' ||
    lower === 'no' ||
    lower === 'index'
  ) {
    return true;
  }
  if (nonNullCount > 10 && numericValues.length === nonNullCount) {
    const unique = new Set(numericValues);
    if (unique.size === nonNullCount) {
      let strictlySequential = true;
      for (let i = 1; i < Math.min(numericValues.length, 50); i++) {
        if (numericValues[i] - numericValues[i - 1] !== 1) {
          strictlySequential = false;
          break;
        }
      }
      if (strictlySequential) return true;
    }
  }
  return false;
}

function looksLikeScoreColumn(name: string): boolean {
  const lower = name.toLowerCase();
  return (
    lower.includes('score') ||
    lower.includes('nilai') ||
    lower.includes('grade') ||
    lower.includes('mark') ||
    lower.includes('exam') ||
    lower.includes('uts') ||
    lower.includes('uas') ||
    lower.includes('ipk')
  );
}

export function parseAndProfileCsv(
  rawText: string,
  fileName: string,
  fileSizeBytes = rawText.length,
  explicitDelimiter?: ',' | ';' | '\t'
): ParsedDataset {
  const cleaned = rawText.replace(/^\uFEFF/, '');
  if (!cleaned.trim()) {
    throw new Error('CSV file is empty.');
  }

  const delimiter = explicitDelimiter ?? detectDelimiter(cleaned);
  const matrix = parseCsvMatrix(cleaned, delimiter);
  if (matrix.length < 2) {
    throw new Error('CSV must include a header row and at least one data row.');
  }

  const rawHeaders = matrix[0];
  const seenHeaders = new Map<string, number>();
  const headers = rawHeaders.map((header, idx) => {
    const base = header.trim() || `column_${idx + 1}`;
    const count = seenHeaders.get(base) ?? 0;
    seenHeaders.set(base, count + 1);
    return count === 0 ? base : `${base}_${count + 1}`;
  });

  if (headers.length < 2) {
    throw new Error('CSV must contain at least 2 columns for clustering analysis.');
  }

  const dataRows = matrix.slice(1);
  const rows: Record<string, string>[] = [];
  const rowSignatures = new Set<string>();
  let duplicateRowCount = 0;

  for (const rawRow of dataRows) {
    const record: Record<string, string> = {};
    const sigParts: string[] = [];
    for (let c = 0; c < headers.length; c++) {
      const val = rawRow[c] ?? '';
      record[headers[c]] = val;
      sigParts.push(val);
    }
    const sig = sigParts.join('\u0001');
    if (rowSignatures.has(sig)) {
      duplicateRowCount++;
    } else {
      rowSignatures.add(sig);
    }
    rows.push(record);
  }

  let totalMissingCells = 0;
  const columns: ColumnProfile[] = headers.map((name, index) => {
    let missingCount = 0;
    let nonNullCount = 0;
    const numericVals: number[] = [];
    const rawVals: string[] = [];
    const freqMap = new Map<string, number>();
    let booleanCount = 0;

    for (const r of rows) {
      const cell = r[name];
      if (isMissingCell(cell)) {
        missingCount++;
        totalMissingCells++;
        continue;
      }
      nonNullCount++;
      const trimmed = cell.trim();
      rawVals.push(trimmed);
      freqMap.set(trimmed, (freqMap.get(trimmed) ?? 0) + 1);

      const lower = trimmed.toLowerCase();
      if (lower === 'true' || lower === 'false' || lower === 'yes' || lower === 'no') {
        booleanCount++;
      }

      const num = parseNumericValue(trimmed);
      if (num !== null) {
        numericVals.push(num);
      }
    }

    let kind: ColumnKind = 'categorical';
    if (nonNullCount > 0 && booleanCount === nonNullCount) {
      kind = 'boolean';
    } else if (nonNullCount > 0 && numericVals.length >= nonNullCount * 0.85) {
      kind = looksLikeIdColumn(name, numericVals, nonNullCount) ? 'identifier' : 'numeric';
    } else if (looksLikeIdColumn(name, [], 0)) {
      kind = 'identifier';
    }

    const baseProfile: ColumnProfile = {
      name,
      index,
      kind,
      isScoreColumn: kind === 'numeric' && looksLikeScoreColumn(name),
      nonNullCount,
      missingCount,
      uniqueCount: freqMap.size,
    };

    if ((kind === 'numeric' || (kind === 'identifier' && numericVals.length > 0)) && numericVals.length > 0) {
      const sorted = [...numericVals].sort((a, b) => a - b);
      const n = sorted.length;
      const sum = numericVals.reduce((acc, v) => acc + v, 0);
      const mean = sum / n;
      const variance = numericVals.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / n;
      const std = Math.sqrt(variance);
      const q1 = quantile(sorted, 0.25);
      const median = quantile(sorted, 0.5);
      const q3 = quantile(sorted, 0.75);
      const iqr = q3 - q1;
      const lowerBound = q1 - 1.5 * iqr;
      const upperBound = q3 + 1.5 * iqr;
      const outlierCount = numericVals.filter((v) => v < lowerBound || v > upperBound).length;

      baseProfile.min = sorted[0];
      baseProfile.max = sorted[n - 1];
      baseProfile.mean = mean;
      baseProfile.median = median;
      baseProfile.std = std;
      baseProfile.q1 = q1;
      baseProfile.q3 = q3;
      baseProfile.outlierCount = outlierCount;
    } else {
      const topCategories = [...freqMap.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([value, count]) => ({ value, count }));
      baseProfile.topCategories = topCategories;
    }

    return baseProfile;
  });

  return {
    fingerprint: computeContentFingerprint(cleaned, fileName),
    fileName,
    fileSizeBytes,
    delimiter,
    headers,
    rows,
    rowCount: rows.length,
    columnCount: headers.length,
    duplicateRowCount,
    totalMissingCells,
    columns,
  };
}

export function selectDefaultClusteringFeatures(columns: ColumnProfile[]): string[] {
  const numericCols = columns.filter((c) => c.kind === 'numeric');
  const scoreCols = numericCols.filter((c) => c.isScoreColumn);
  if (scoreCols.length >= 2) {
    return scoreCols.map((c) => c.name);
  }
  return numericCols.map((c) => c.name);
}

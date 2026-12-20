import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildResearchConclusion, buildSuggestedNamesMap } from './conclusionBuilder';
import { parseAndProfileCsv, selectDefaultClusteringFeatures } from './csvParser';
import { buildCentroidsCsv, buildClusteredDatasetCsv, buildJsonReport } from './exporter';
import { runKMeans } from './kmeans';
import { computeDaviesBouldinIndex, computeSilhouetteScores, detectElbowKneeK } from './metrics';
import { computePca } from './pca';
import { executeClusteringPipeline, executeKSweepPipeline } from './pipeline';
import { prepareFeatureMatrix } from './preprocessing';

describe('CSV Parser & Profiler', () => {
  it('parses semicolon-delimited CSV with quoted values and missing cells', () => {
    const raw = [
      'id;student_name;math_score;english_score;note',
      '1;"Doe, Jane";88;92;Active',
      '2;Ahmad;75;;NA',
      '3;Siti;90;85;Active',
      '3;Siti;90;85;Active',
    ].join('\n');

    const ds = parseAndProfileCsv(raw, 'sample.csv');
    expect(ds.delimiter).toBe(';');
    expect(ds.rowCount).toBe(4);
    expect(ds.duplicateRowCount).toBe(1);
    expect(ds.totalMissingCells).toBe(2);
    expect(ds.columns.find((c) => c.name === 'id')?.kind).toBe('identifier');
    expect(ds.columns.find((c) => c.name === 'math_score')?.kind).toBe('numeric');
    expect(ds.rows[0].student_name).toBe('Doe, Jane');
  });

  it('loads and profiles the 1,990-row student_scores.csv benchmark accurately', () => {
    const csvPath = resolve(process.cwd(), 'public/datasets/student_scores.csv');
    const raw = readFileSync(csvPath, 'utf-8');
    const ds = parseAndProfileCsv(raw, 'student_scores.csv');

    expect(ds.rowCount).toBe(1990);
    expect(ds.columnCount).toBe(17);
    expect(ds.totalMissingCells).toBe(0);

    const defaultFeatures = selectDefaultClusteringFeatures(ds.columns);
    expect(defaultFeatures).toEqual([
      'math_score',
      'history_score',
      'physics_score',
      'chemistry_score',
      'biology_score',
      'english_score',
      'geography_score',
    ]);
  });
});

describe('K-Means++, Silhouette, DBI & PCA Math', () => {
  it('separates 3 distinct synthetic clusters cleanly with high silhouette score', () => {
    const data = [
      [10, 10], [11, 9], [9, 11], [10.5, 10.2],
      [50, 50], [51, 49], [49, 51], [50.2, 49.8],
      [90, 15], [91, 14], [89, 16], [90.4, 15.1],
    ];

    const km = runKMeans(data, {
      k: 3,
      initMethod: 'kmeans++',
      nInit: 5,
      maxIterations: 100,
      seed: 42,
    });

    expect(km.converged).toBe(true);
    expect(new Set(km.assignments).size).toBe(3);
    // Points 0..3 share cluster, 4..7 share cluster, 8..11 share cluster
    expect(km.assignments[0]).toBe(km.assignments[1]);
    expect(km.assignments[4]).toBe(km.assignments[5]);
    expect(km.assignments[8]).toBe(km.assignments[9]);
    expect(km.assignments[0]).not.toBe(km.assignments[4]);

    const sil = computeSilhouetteScores(data, km.assignments, 3, 42);
    expect(sil.meanScore).toBeGreaterThan(0.9);
    expect(sil.sampled).toBe(false);

    const dbi = computeDaviesBouldinIndex(data, km.assignments, km.centroids);
    expect(dbi).toBeLessThan(0.2);

    const pca = computePca(data, km.centroids, 2);
    expect(pca.explainedVarianceRatio.length).toBe(2);
    const totalExplained = pca.explainedVarianceRatio[0] + pca.explainedVarianceRatio[1];
    expect(totalExplained).toBeCloseTo(1, 5);
  });

  it('detects elbow knee K cleanly on synthetic monotonically decreasing inertia curve', () => {
    const curve = [
      { k: 2, inertia: 1000 },
      { k: 3, inertia: 450 },
      { k: 4, inertia: 120 },
      { k: 5, inertia: 105 },
      { k: 6, inertia: 95 },
      { k: 7, inertia: 88 },
    ];
    expect(detectElbowKneeK(curve)).toBe(4);
  });

  it('handles identical points and empty-cluster re-seeding cleanly without centroid drift', () => {
    const data = [
      [50, 50], [50, 50], [50, 50], [50, 50], [50, 50],
      [90, 90], [90, 90], [90, 90],
    ];
    const km = runKMeans(data, {
      k: 4,
      initMethod: 'random',
      nInit: 3,
      maxIterations: 50,
      seed: 7,
    });

    expect(km.assignments.length).toBe(data.length);
    const counts = [0, 0, 0, 0];
    for (const a of km.assignments) counts[a]++;
    expect(counts.every((c) => c >= 1)).toBe(true);

    // Every centroid must match the exact arithmetic mean of its assigned points
    for (let c = 0; c < 4; c++) {
      const members = data.filter((_, idx) => km.assignments[idx] === c);
      const meanX = members.reduce((s, p) => s + p[0], 0) / members.length;
      const meanY = members.reduce((s, p) => s + p[1], 0) / members.length;
      expect(km.centroids[c][0]).toBeCloseTo(meanX, 8);
      expect(km.centroids[c][1]).toBeCloseTo(meanY, 8);
    }
  });

  it('marks non-sampled silhouette scores as null rather than fabricating per-row estimates', () => {
    const data = [
      [10, 10], [11, 9], [9, 11], [10.5, 10.2],
      [50, 50], [51, 49], [49, 51], [50.2, 49.8],
      [90, 15], [91, 14], [89, 16], [90.4, 15.1],
    ];
    const assignments = [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2];
    const sil = computeSilhouetteScores(data, assignments, 3, 42, 6);
    expect(sil.sampled).toBe(true);
    expect(sil.evaluatedCount).toBe(6);
    expect(sil.sampleScores.filter((v) => v !== null).length).toBe(6);
    expect(sil.sampleScores.filter((v) => v === null).length).toBe(6);
  });

  it('rejects identifier columns in prepareFeatureMatrix', () => {
    const raw = [
      'id,math_score,english_score',
      '1,80,75',
      '2,90,88',
      '3,70,72',
    ].join('\n');
    const ds = parseAndProfileCsv(raw, 'id-check.csv');
    expect(() => prepareFeatureMatrix(ds, ['id', 'math_score'], true)).toThrow();
  });
});

describe('End-to-End Pipeline on student_scores.csv (1,990 rows x 7 attributes)', () => {
  it('runs sweep (K=2..6) and full K=4 clustering with Dataiku profiles and exports', () => {
    const csvPath = resolve(process.cwd(), 'public/datasets/student_scores.csv');
    const raw = readFileSync(csvPath, 'utf-8');
    const ds = parseAndProfileCsv(raw, 'student_scores.csv');
    const features = selectDefaultClusteringFeatures(ds.columns);

    const baseConfig = {
      kMode: 'fixed' as const,
      k: 4,
      kMin: 2,
      kMax: 6,
      initMethod: 'kmeans++' as const,
      standardize: true,
      nInit: 5,
      maxIterations: 200,
      seed: 42,
      missingStrategy: 'drop' as const,
    };

    const sweep = executeKSweepPipeline(ds, features, baseConfig);
    expect(sweep.points.length).toBe(5);
    // WCSS decreases monotonically as K increases
    for (let i = 1; i < sweep.points.length; i++) {
      expect(sweep.points[i].inertia).toBeLessThanOrEqual(sweep.points[i - 1].inertia + 1e-6);
    }
    expect(sweep.elbowK).toBeGreaterThanOrEqual(2);
    expect(sweep.bestSilhouetteK).toBeGreaterThanOrEqual(2);

    const result = executeClusteringPipeline(ds, features, baseConfig);
    expect(result.converged).toBe(true);
    expect(result.assignments.length).toBe(1990);
    expect(result.silhouetteSampled).toBe(false);
    expect(result.silhouetteScore).toBeGreaterThan(0);
    expect(result.profiles.length).toBe(4);

    const totalSize = result.profiles.reduce((sum, p) => sum + p.size, 0);
    expect(totalSize).toBe(1990);

    // Check PCA variance sum <= 1
    const pcaSum = result.pca.explainedVarianceRatio.reduce((a, b) => a + b, 0);
    expect(pcaSum).toBeGreaterThan(0.3);
    expect(pcaSum).toBeLessThanOrEqual(1.0001);

    // Check exports: email excluded by default, included when explicitly opted in
    const customNames = { 0: 'STEM High' };
    const clusteredCsv = buildClusteredDatasetCsv(ds, result, customNames);
    expect(clusteredCsv.split('\r\n').length).toBe(1991);
    expect(clusteredCsv).toContain('STEM High');
    expect(clusteredCsv).toContain(',exact');
    expect(clusteredCsv.split('\r\n')[0]).not.toContain('email');

    const clusteredWithEmail = buildClusteredDatasetCsv(ds, result, customNames, true);
    expect(clusteredWithEmail.split('\r\n')[0]).toContain('email');

    const centroidsCsv = buildCentroidsCsv(result, customNames);
    expect(centroidsCsv.split('\r\n').length).toBe(5);

    const report = buildJsonReport(ds, result, sweep, customNames);
    expect(report.metrics.k).toBe(4);
    expect(report.clusters[0].label).toBe('STEM High');

    const suggestedNames = buildSuggestedNamesMap(result, 'id');
    expect(Object.keys(suggestedNames).length).toBe(4);

    const conclusionId = buildResearchConclusion(ds, result, sweep, suggestedNames, 'id');
    expect(conclusionId.rankedClusters.length).toBe(4);
    // Ranked strictly ascending by overallMeanScore
    for (let i = 1; i < conclusionId.rankedClusters.length; i++) {
      expect(conclusionId.rankedClusters[i].overallMean).toBeGreaterThanOrEqual(
        conclusionId.rankedClusters[i - 1].overallMean - 1e-6
      );
    }
    expect(conclusionId.priorityCluster.tierRole).toBe('priority');
    expect(conclusionId.benchmarkCluster.tierRole).toBe('benchmark');
    expect(conclusionId.subjectDifficulty.length).toBe(7);
    expect(conclusionId.hardestSubjects.length).toBeGreaterThanOrEqual(1);
    expect(conclusionId.easiestSubjects.length).toBeGreaterThanOrEqual(1);
    expect(conclusionId.behavioralFactors.length).toBeGreaterThanOrEqual(1);
    expect(conclusionId.presentationScript).toContain('KESIMPULAN ANALISIS CLUSTERING K-MEANS');
    expect(conclusionId.presentationScript).toContain('1,990');

    const conclusionEn = buildResearchConclusion(ds, result, sweep, {}, 'en');
    expect(conclusionEn.nextActionSteps.length).toBe(3);
    expect(conclusionEn.presentationScript).toContain('K-MEANS CLUSTERING CONCLUSION');
  });
});

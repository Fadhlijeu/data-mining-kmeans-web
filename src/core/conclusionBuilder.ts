import { isMissingCell } from './csvParser';
import { formatFeatureLabel, formatInt, formatNumber } from '../constants/palette';
import type {
  ClusterProfile,
  ClusteringResult,
  Language,
  ParsedDataset,
  SweepResult,
} from '../types/clustering';

export type ClusterTierRole = 'priority' | 'middle' | 'benchmark';
export type DifficultyLevel = 'difficult' | 'moderate' | 'easy';

export interface RankedClusterInsight {
  clusterId: number;
  label: string;
  suggestedLabel: string;
  tierRank: number; // 1 = lowest mean, K = highest mean
  tierRole: ClusterTierRole;
  tierBadge: string;
  size: number;
  percentage: number;
  overallMean: number;
  deltaFromGlobal: number;
  meanSilhouette: number;
  strongestFeatures: string[];
  weakestFeatures: string[];
  specialtySummary: string;
  recommendation: string;
  actionTag: string;
}

export interface SubjectDifficultyItem {
  feature: string;
  label: string;
  rank: number; // 1 = hardest (lowest global mean)
  globalMean: number;
  globalStd: number;
  minVal: number;
  maxVal: number;
  weakestClusterMean: number;
  benchmarkClusterMean: number;
  belowThresholdPercent: number;
  thresholdValue: number;
  difficulty: DifficultyLevel;
}

export interface BehavioralFactorInsight {
  column: string;
  label: string;
  kind: 'numeric' | 'categorical';
  prioritySummary: string;
  benchmarkSummary: string;
  deltaSummary: string;
}

export interface ResearchConclusion {
  k: number;
  sampleCount: number;
  droppedCount: number;
  clusterSpreadMeanGap: number; // benchmark overallMean - priority overallMean
  silhouetteScore: number;
  dbi: number;
  elbowK: number | null;
  bestSilhouetteK: number | null;
  rankedClusters: RankedClusterInsight[];
  priorityCluster: RankedClusterInsight;
  benchmarkCluster: RankedClusterInsight;
  subjectDifficulty: SubjectDifficultyItem[];
  hardestSubjects: SubjectDifficultyItem[];
  easiestSubjects: SubjectDifficultyItem[];
  behavioralFactors: BehavioralFactorInsight[];
  thresholdUsedLabel: string;
  qualityVerdict: string;
  keyFindings: string[];
  nextActionSteps: Array<{ title: string; detail: string }>;
  presentationScript: string;
}

function getTierRole(rankIndexZeroBased: number, totalClusters: number): ClusterTierRole {
  if (rankIndexZeroBased === 0) return 'priority';
  if (rankIndexZeroBased === totalClusters - 1) return 'benchmark';
  return 'middle';
}

function buildSuggestedLabel(
  profile: ClusterProfile,
  rankIdx: number,
  totalClusters: number,
  lang: Language
): string {
  const role = getTierRole(rankIdx, totalClusters);
  const topStrength = profile.topStrengths[0]?.feature;
  const topWeakness = profile.topWeaknesses[0]?.feature;

  if (lang === 'id') {
    if (role === 'priority') return 'Perlu Pendampingan';
    if (role === 'benchmark') return 'Performa Unggul';
    if (totalClusters === 3) return 'Performa Sedang';
    if (topStrength) {
      return `Menengah · Kuat ${formatFeatureLabel(topStrength)}`;
    }
    if (topWeakness) {
      return `Menengah · Perlu Penguatan`;
    }
    return `Kelompok Menengah ${rankIdx}`;
  }

  if (role === 'priority') return 'Needs Mentoring';
  if (role === 'benchmark') return 'High Performers';
  if (totalClusters === 3) return 'Moderate Tier';
  if (topStrength) {
    return `Mid · Strong ${formatFeatureLabel(topStrength)}`;
  }
  return `Moderate Tier ${rankIdx}`;
}

export function buildSuggestedNamesMap(
  result: ClusteringResult,
  lang: Language
): Record<number, string> {
  const sorted = [...result.profiles].sort((a, b) => {
    if (Math.abs(a.overallMeanScore - b.overallMeanScore) > 1e-6) {
      return a.overallMeanScore - b.overallMeanScore;
    }
    return a.clusterId - b.clusterId;
  });

  const map: Record<number, string> = {};
  sorted.forEach((profile, idx) => {
    map[profile.clusterId] = buildSuggestedLabel(profile, idx, sorted.length, lang);
  });
  return map;
}

function computeDifficultyThreshold(
  values: number[],
  mean: number,
  std: number
): { threshold: number; isStandardScoreScale: boolean } {
  let minVal = Infinity;
  let maxVal = -Infinity;
  for (const v of values) {
    if (v < minVal) minVal = v;
    if (v > maxVal) maxVal = v;
  }
  const looksLikeAcademicGrade = minVal >= 0 && maxVal <= 100 && mean >= 40;
  if (looksLikeAcademicGrade) {
    return { threshold: 75, isStandardScoreScale: true };
  }
  return { threshold: mean - 0.5 * std, isStandardScoreScale: false };
}

function assignDifficultyLevel(rankIdxZeroBased: number, total: number): DifficultyLevel {
  if (total <= 1) return 'moderate';
  if (total === 2) return rankIdxZeroBased === 0 ? 'difficult' : 'easy';
  const difficultCutoff = Math.max(1, Math.floor(total / 3));
  const easyStart = Math.max(difficultCutoff + 1, Math.ceil((total * 2) / 3));
  if (rankIdxZeroBased < difficultCutoff) return 'difficult';
  if (rankIdxZeroBased >= easyStart) return 'easy';
  return 'moderate';
}

function extractBehavioralFactors(
  dataset: ParsedDataset,
  result: ClusteringResult,
  priorityClusterId: number,
  benchmarkClusterId: number,
  lang: Language
): BehavioralFactorInsight[] {
  const featureSet = new Set(result.features);
  const insights: BehavioralFactorInsight[] = [];

  const priorityRows: number[] = [];
  const benchmarkRows: number[] = [];
  for (let i = 0; i < result.assignments.length; i++) {
    const origIdx = result.rowIndices[i];
    if (result.assignments[i] === priorityClusterId) priorityRows.push(origIdx);
    else if (result.assignments[i] === benchmarkClusterId) benchmarkRows.push(origIdx);
  }

  // 1. Inspect unused numeric lifestyle/habit covariates (exclude id/cluster features)
  const extraNumericCols = dataset.columns
    .filter((c) => c.kind === 'numeric' && !featureSet.has(c.name))
    .slice(0, 3);

  for (const col of extraNumericCols) {
    const collectMean = (indices: number[]): number | null => {
      let sum = 0;
      let count = 0;
      for (const rIdx of indices) {
        const raw = dataset.rows[rIdx]?.[col.name];
        if (isMissingCell(raw)) continue;
        const n = Number(raw);
        if (!Number.isFinite(n)) continue;
        sum += n;
        count++;
      }
      return count > 0 ? sum / count : null;
    };

    const pMean = collectMean(priorityRows);
    const bMean = collectMean(benchmarkRows);
    if (pMean === null || bMean === null) continue;

    const diff = pMean - bMean;
    const sign = diff > 0 ? '+' : '';
    insights.push({
      column: col.name,
      label: formatFeatureLabel(col.name),
      kind: 'numeric',
      prioritySummary: `${formatNumber(pMean, 2)}`,
      benchmarkSummary: `${formatNumber(bMean, 2)}`,
      deltaSummary:
        lang === 'id'
          ? `Selisih ${sign}${formatNumber(diff, 2)} pada kelompok pendampingan vs unggul`
          : `Difference ${sign}${formatNumber(diff, 2)} (mentoring vs top tier)`,
    });
  }

  // 2. Inspect notable categorical/boolean columns with meaningful disparity
  const extraCatCols = dataset.columns
    .filter(
      (c) =>
        (c.kind === 'boolean' || c.kind === 'categorical') &&
        c.uniqueCount >= 2 &&
        c.uniqueCount <= 12 &&
        !featureSet.has(c.name)
    )
    .slice(0, 2);

  for (const col of extraCatCols) {
    const getTopShare = (indices: number[]) => {
      const counts = new Map<string, number>();
      let total = 0;
      for (const rIdx of indices) {
        const raw = dataset.rows[rIdx]?.[col.name];
        if (isMissingCell(raw)) continue;
        const val = raw.trim();
        counts.set(val, (counts.get(val) ?? 0) + 1);
        total++;
      }
      if (total === 0) return null;
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
      if (!top) return null;
      return {
        value: top[0],
        percent: (top[1] / total) * 100,
      };
    };

    const pTop = getTopShare(priorityRows);
    const bTop = getTopShare(benchmarkRows);
    if (!pTop || !bTop) continue;

    insights.push({
      column: col.name,
      label: formatFeatureLabel(col.name),
      kind: 'categorical',
      prioritySummary: `${pTop.value} (${formatNumber(pTop.percent, 1)}%)`,
      benchmarkSummary: `${bTop.value} (${formatNumber(bTop.percent, 1)}%)`,
      deltaSummary:
        pTop.value === bTop.value
          ? lang === 'id'
            ? `Dominan ${pTop.value} (${formatNumber(pTop.percent, 1)}% vs ${formatNumber(bTop.percent, 1)}%)`
            : `Dominant ${pTop.value} (${formatNumber(pTop.percent, 1)}% vs ${formatNumber(bTop.percent, 1)}%)`
          : lang === 'id'
            ? `Dominan ${pTop.value} vs ${bTop.value}`
            : `Dominant ${pTop.value} vs ${bTop.value}`,
    });
  }

  return insights.slice(0, 4);
}

export function buildResearchConclusion(
  dataset: ParsedDataset,
  result: ClusteringResult,
  sweep: SweepResult | null,
  clusterNames: Record<number, string>,
  lang: Language
): ResearchConclusion {
  const k = result.config.k;
  const sortedProfiles = [...result.profiles].sort((a, b) => {
    if (Math.abs(a.overallMeanScore - b.overallMeanScore) > 1e-6) {
      return a.overallMeanScore - b.overallMeanScore;
    }
    return a.clusterId - b.clusterId;
  });

  const priorityProfile = sortedProfiles[0];
  const benchmarkProfile = sortedProfiles[sortedProfiles.length - 1];

  const rankedClusters: RankedClusterInsight[] = sortedProfiles.map((profile, idx) => {
    const tierRole = getTierRole(idx, sortedProfiles.length);
    const label = clusterNames[profile.clusterId] || profile.defaultLabel;
    const suggestedLabel = buildSuggestedLabel(profile, idx, sortedProfiles.length, lang);
    const deltaFromGlobal = profile.overallMeanScore - profile.globalMeanScore;

    const sortedStatsAsc = [...profile.featureStats].sort(
      (a, b) => a.clusterMean - b.clusterMean
    );
    const sortedStatsDesc = [...profile.featureStats].sort(
      (a, b) => b.clusterMean - a.clusterMean
    );

    const hasAboveCohortStrength = profile.topStrengths.length > 0;
    const hasBelowCohortWeakness = profile.topWeaknesses.length > 0;

    const strongestFeatures = (
      hasAboveCohortStrength ? profile.topStrengths : sortedStatsDesc.slice(0, 2)
    ).map((s) => formatFeatureLabel(s.feature));

    const weakestFeatures = (
      hasBelowCohortWeakness ? profile.topWeaknesses : sortedStatsAsc.slice(0, 2)
    ).map((s) => formatFeatureLabel(s.feature));

    let tierBadge = '';
    let specialtySummary = '';
    let recommendation = '';
    let actionTag = '';

    if (lang === 'id') {
      if (tierRole === 'priority') {
        tierBadge = 'Prioritas Pendampingan';
        actionTag = 'Remedial & Bimbingan Terarah';
        specialtySummary = `Rata-rata kelompok ${formatNumber(profile.overallMeanScore, 1)} (${formatNumber(deltaFromGlobal, 1)} dari rata-rata total), paling tertinggal di ${weakestFeatures.slice(0, 2).join(' & ')}.`;
        recommendation = `Prioritaskan klinik belajar / bimbingan tambahan pada ${weakestFeatures.slice(0, 2).join(' dan ')}, disertai evaluasi materi dasar agar siswa kelompok ini naik ke kategori sedang.`;
      } else if (tierRole === 'benchmark') {
        tierBadge = 'Kelompok Unggul';
        actionTag = 'Pengayaan & Tutor Sebaya';
        specialtySummary = `Rata-rata tertinggi (${formatNumber(profile.overallMeanScore, 1)}), paling menonjol di ${strongestFeatures.slice(0, 2).join(' & ')}.`;
        recommendation = `Pertahankan performa lewat modul pengayaan / proyek lanjutan di ${strongestFeatures.slice(0, 2).join(' & ')}, serta libatkan sebagai mentor sebaya untuk membantu kelompok prioritas.`;
      } else {
        tierBadge = 'Performa Menengah';
        actionTag = 'Penguatan Mata Pelajaran Spesifik';
        specialtySummary =
          profile.topStrengths.length > 0 && profile.topWeaknesses.length > 0
            ? `Cenderung unggul di ${strongestFeatures[0]} namun relatif rendah di ${weakestFeatures[0]} (pola kemampuan tidak merata).`
            : `Rata-rata stabil di ${formatNumber(profile.overallMeanScore, 1)} dengan potensi naik ke kelompok unggul.`;
        recommendation = `Berikan latihan terstruktur pada mata pelajaran penahan rata-rata (${weakestFeatures.slice(0, 2).join(' & ')}) sambil menjaga kekuatan di ${strongestFeatures[0]}.`;
      }
    } else {
      if (tierRole === 'priority') {
        tierBadge = 'Priority Support';
        actionTag = 'Focused Mentoring & Remedial';
        specialtySummary = `Lowest group mean at ${formatNumber(profile.overallMeanScore, 1)} (${formatNumber(deltaFromGlobal, 1)} vs cohort), lagging most in ${weakestFeatures.slice(0, 2).join(' & ')}.`;
        recommendation = `Prioritize structured tutoring and foundational review in ${weakestFeatures.slice(0, 2).join(' and ')} to lift students into the moderate tier.`;
      } else if (tierRole === 'benchmark') {
        tierBadge = 'Top Benchmark';
        actionTag = 'Enrichment & Peer Mentoring';
        specialtySummary = `Highest group mean (${formatNumber(profile.overallMeanScore, 1)}), excelling especially in ${strongestFeatures.slice(0, 2).join(' & ')}.`;
        recommendation = `Provide advanced enrichment tasks in ${strongestFeatures.slice(0, 2).join(' & ')} and pair top performers as peer mentors.`;
      } else {
        tierBadge = 'Balanced / Mid Tier';
        actionTag = 'Targeted Subject Reinforcement';
        specialtySummary =
          profile.topStrengths.length > 0 && profile.topWeaknesses.length > 0
            ? `Relatively stronger in ${strongestFeatures[0]} while trailing in ${weakestFeatures[0]} (mixed profile).`
            : `Stable overall average (${formatNumber(profile.overallMeanScore, 1)}) close to the cohort baseline.`;
        recommendation = `Target bottleneck subjects (${weakestFeatures.slice(0, 2).join(' & ')}) while reinforcing strengths in ${strongestFeatures[0]}.`;
      }
    }

    return {
      clusterId: profile.clusterId,
      label,
      suggestedLabel,
      tierRank: idx + 1,
      tierRole,
      tierBadge,
      size: profile.size,
      percentage: profile.percentage,
      overallMean: profile.overallMeanScore,
      deltaFromGlobal,
      meanSilhouette: profile.meanSilhouette,
      strongestFeatures,
      weakestFeatures,
      specialtySummary,
      recommendation,
      actionTag,
    };
  });

  // Compute subject difficulty ranking across cohort + priority/benchmark contrast
  let usesAcademicThreshold = true;
  let lastThresholdVal = 75;

  const rawSubjectStats = result.features.map((feat, d) => {
    const colValues: number[] = [];
    let minVal = Infinity;
    let maxVal = -Infinity;

    for (const rIdx of result.rowIndices) {
      const n = Number(dataset.rows[rIdx]?.[feat]);
      if (!Number.isFinite(n)) continue;
      colValues.push(n);
      if (n < minVal) minVal = n;
      if (n > maxVal) maxVal = n;
    }

    const gMean = result.means[d] ?? 0;
    const gStd = result.stds[d] ?? 0;
    const { threshold, isStandardScoreScale } = computeDifficultyThreshold(
      colValues,
      gMean,
      gStd
    );
    if (!isStandardScoreScale) usesAcademicThreshold = false;
    lastThresholdVal = threshold;

    let belowCount = 0;
    for (const v of colValues) {
      if (v < threshold) belowCount++;
    }
    const belowThresholdPercent =
      colValues.length > 0 ? (belowCount / colValues.length) * 100 : 0;

    const weakestClusterMean =
      priorityProfile.featureStats.find((s) => s.feature === feat)?.clusterMean ?? gMean;
    const benchmarkClusterMean =
      benchmarkProfile.featureStats.find((s) => s.feature === feat)?.clusterMean ?? gMean;

    return {
      feature: feat,
      label: formatFeatureLabel(feat),
      globalMean: gMean,
      globalStd: gStd,
      minVal: Number.isFinite(minVal) ? minVal : 0,
      maxVal: Number.isFinite(maxVal) ? maxVal : 0,
      weakestClusterMean,
      benchmarkClusterMean,
      belowThresholdPercent,
      thresholdValue: threshold,
    };
  });

  const sortedSubjects = [...rawSubjectStats].sort((a, b) => a.globalMean - b.globalMean);
  const subjectDifficulty: SubjectDifficultyItem[] = sortedSubjects.map((item, idx) => ({
    ...item,
    rank: idx + 1,
    difficulty: assignDifficultyLevel(idx, sortedSubjects.length),
  }));

  const hardestSubjects = subjectDifficulty.filter((s) => s.difficulty === 'difficult');
  const easiestSubjects = [...subjectDifficulty]
    .filter((s) => s.difficulty === 'easy')
    .reverse();

  const priorityCluster = rankedClusters[0];
  const benchmarkCluster = rankedClusters[rankedClusters.length - 1];
  const clusterSpreadMeanGap = benchmarkCluster.overallMean - priorityCluster.overallMean;

  const behavioralFactors = extractBehavioralFactors(
    dataset,
    result,
    priorityCluster.clusterId,
    benchmarkCluster.clusterId,
    lang
  );

  const thresholdUsedLabel = usesAcademicThreshold
    ? lang === 'id'
      ? `Ambang batas nilai < 75`
      : `Score threshold < 75`
    : lang === 'id'
      ? `Di bawah (rata-rata − 0,5 SD ≈ ${formatNumber(lastThresholdVal, 1)})`
      : `Below (mean − 0.5 SD ≈ ${formatNumber(lastThresholdVal, 1)})`;

  const qualityVerdict =
    lang === 'id'
      ? result.silhouetteScore >= 0.5
        ? `Pemisahan kelompok kuat (Silhouette ${formatNumber(result.silhouetteScore, 3)}, DBI ${formatNumber(result.dbi, 3)}) — batas antar kelompok sangat jelas.`
        : result.silhouetteScore >= 0.25
          ? `Pemisahan kelompok wajar untuk data skor pendidikan yang bersifat kontinu (Silhouette ${formatNumber(result.silhouetteScore, 3)}, DBI ${formatNumber(result.dbi, 3)}).`
          : `Kelompok cenderung bertumpuk / kontinu (Silhouette ${formatNumber(result.silhouetteScore, 3)}, DBI ${formatNumber(result.dbi, 3)}) — pertimbangkan mengecek grafik Elbow K atau menyaring fitur.`
      : result.silhouetteScore >= 0.5
        ? `Strong cluster separation (Silhouette ${formatNumber(result.silhouetteScore, 3)}, DBI ${formatNumber(result.dbi, 3)}).`
        : result.silhouetteScore >= 0.25
          ? `Moderate separation typical for continuous academic scores (Silhouette ${formatNumber(result.silhouetteScore, 3)}, DBI ${formatNumber(result.dbi, 3)}).`
          : `Overlapping structure (Silhouette ${formatNumber(result.silhouetteScore, 3)}, DBI ${formatNumber(result.dbi, 3)}) — consider checking Elbow K or subsetting features.`;

  const hardestNames = (hardestSubjects.length > 0 ? hardestSubjects : subjectDifficulty.slice(0, 2))
    .map((s) => `${s.label} (${formatNumber(s.globalMean, 1)})`)
    .join(', ');
  const easiestNames = (easiestSubjects.length > 0 ? easiestSubjects : subjectDifficulty.slice(-2).reverse())
    .map((s) => `${s.label} (${formatNumber(s.globalMean, 1)})`)
    .join(', ');

  const keyFindings =
    lang === 'id'
      ? [
          `Model membagi ${formatInt(result.rowIndices.length)} siswa ke dalam ${k} kelompok profil nilai yang terukur (WCSS ${formatNumber(result.inertia, 1)}, DBI ${formatNumber(result.dbi, 3)}${sweep ? `, rekomendasi Elbow K=${sweep.elbowK}` : ''}).`,
          `Kelompok prioritas (${priorityCluster.label}) mencakup ${formatInt(priorityCluster.size)} siswa (${formatNumber(priorityCluster.percentage, 1)}%) dengan rata-rata ${formatNumber(priorityCluster.overallMean, 1)} — terpaut ${formatNumber(clusterSpreadMeanGap, 1)} poin dibanding kelompok unggul (${benchmarkCluster.label}, rata-rata ${formatNumber(benchmarkCluster.overallMean, 1)}).`,
          `Berdasarkan pemeringkatan kesulitan mata pelajaran (adaptasi Fauji & Farokhah, 2025), atribut paling menantang di kohort ini adalah ${hardestNames}, sedangkan yang paling dikuasai adalah ${easiestNames}.`,
          ...(behavioralFactors[0]
            ? [
                `Faktor pendukung di luar nilai ikut terdeteksi: pada ${behavioralFactors[0].label}, kelompok prioritas mencatat ${behavioralFactors[0].prioritySummary} dibanding ${behavioralFactors[0].benchmarkSummary} pada kelompok unggul.`,
              ]
            : []),
        ]
      : [
          `K-Means partitioned ${formatInt(result.rowIndices.length)} records into ${k} distinct academic profiles (WCSS ${formatNumber(result.inertia, 1)}, DBI ${formatNumber(result.dbi, 3)}${sweep ? `, Elbow knee K=${sweep.elbowK}` : ''}).`,
          `Priority support group (${priorityCluster.label}) covers ${formatInt(priorityCluster.size)} students (${formatNumber(priorityCluster.percentage, 1)}%) with mean score ${formatNumber(priorityCluster.overallMean, 1)}, trailing the top group (${benchmarkCluster.label}, ${formatNumber(benchmarkCluster.overallMean, 1)}) by ${formatNumber(clusterSpreadMeanGap, 1)} points.`,
          `Subject difficulty ranking shows ${hardestNames} as the hardest subjects in this cohort, while ${easiestNames} record the highest mastery.`,
          ...(behavioralFactors[0]
            ? [
                `Contextual factor detected (${behavioralFactors[0].label}): priority cluster shows ${behavioralFactors[0].prioritySummary} vs ${behavioralFactors[0].benchmarkSummary} in the benchmark tier.`,
              ]
            : []),
        ];

  const nextActionSteps =
    lang === 'id'
      ? [
          {
            title: `1. Prioritaskan Intervensi pada ${formatInt(priorityCluster.size)} Siswa Kelompok "${priorityCluster.label}"`,
            detail: `Fokuskan kelas tambahan atau remedial terarah pada ${priorityCluster.weakestFeatures.slice(0, 2).join(' dan ')} di mana rata-rata kelompok ini berada di ${formatNumber(priorityCluster.overallMean, 1)}.`,
          },
          {
            title: `2. Evaluasi Metode Ajar Mata Pelajaran Tersulit (${hardestSubjects[0]?.label ?? subjectDifficulty[0]?.label ?? '-'})`,
            detail: `Gunakan hasil pemeringkatan kesulitan untuk meninjau modul ajar pada ${hardestNames} yang memiliki persentase nilai di bawah ambang batas paling tinggi.`,
          },
          {
            title: `3. Unduh Daftar Anggota & Bagikan ke Wali Kelas / Dosen Pembimbing`,
            detail: `Ekspor CSV anggota berlabel cluster pada Langkah 4 sebagai dasar pembentukan kelompok belajar, jadwal pendampingan, dan evaluasi semester berikutnya.`,
          },
        ]
      : [
          {
            title: `1. Target Mentoring for ${formatInt(priorityCluster.size)} Students in "${priorityCluster.label}"`,
            detail: `Focus remedial sessions on ${priorityCluster.weakestFeatures.slice(0, 2).join(' and ')} where this tier averages ${formatNumber(priorityCluster.overallMean, 1)}.`,
          },
          {
            title: `2. Redesign Instruction for Hardest Subjects (${hardestSubjects[0]?.label ?? subjectDifficulty[0]?.label ?? '-'})`,
            detail: `Use the difficulty ranking to review teaching materials on ${hardestNames}, which exhibit the lowest cohort averages.`,
          },
          {
            title: `3. Export Roster CSV to Support Academic Advising`,
            detail: `Download the cluster-labeled student roster in Step 4 to organize study groups, peer tutoring, and follow-up assessments.`,
          },
        ];

  const clusterLines = rankedClusters
    .map((c) => {
      const profile = sortedProfiles.find((p) => p.clusterId === c.clusterId)!;
      const weakNoteId =
        profile.topWeaknesses.length > 0
          ? `Lemah: ${c.weakestFeatures.slice(0, 2).join(', ')}`
          : `Semua mapel di atas rata-rata (paling ringan: ${c.weakestFeatures[0]})`;
      const weakNoteEn =
        profile.topWeaknesses.length > 0
          ? `Weak: ${c.weakestFeatures.slice(0, 2).join(', ')}`
          : `All subjects above average (lowest relative: ${c.weakestFeatures[0]})`;
      return lang === 'id'
        ? `- ${c.label} (${c.tierBadge}): ${formatInt(c.size)} siswa (${formatNumber(c.percentage, 1)}%), rata-rata ${formatNumber(c.overallMean, 1)} | Kuat: ${c.strongestFeatures.slice(0, 2).join(', ')} | ${weakNoteId}`
        : `- ${c.label} (${c.tierBadge}): ${formatInt(c.size)} students (${formatNumber(c.percentage, 1)}%), mean ${formatNumber(c.overallMean, 1)} | Strong: ${c.strongestFeatures.slice(0, 2).join(', ')} | ${weakNoteEn}`;
    })
    .join('\n');

  const presentationScript =
    lang === 'id'
      ? [
          `KESIMPULAN ANALISIS CLUSTERING K-MEANS (${dataset.fileName})`,
          `Berdasarkan pengelompokan K-Means++ terhadap ${formatInt(result.rowIndices.length)} data siswa pada ${result.features.length} mata pelajaran dengan K = ${k} (Silhouette = ${formatNumber(result.silhouetteScore, 3)}, DBI = ${formatNumber(result.dbi, 3)}, WCSS = ${formatNumber(result.inertia, 1)}):`,
          ``,
          `1. Profil Kelompok Mahasiswa/Siswa:`,
          clusterLines,
          ``,
          `2. Mata Pelajaran Paling Menantang vs Paling Dikuasai:`,
          `- Tersulit / Prioritas Perbaikan: ${hardestNames}`,
          `- Paling Dikuasai: ${easiestNames}`,
          ``,
          `3. Tindak Lanjut & Rekomendasi Presentasi:`,
          `Clustering tidak berhenti pada label rendah/sedang/tinggi. Hasil ini dipakai untuk menentukan sasaran pendampingan utama yaitu ${formatInt(priorityCluster.size)} siswa pada kelompok "${priorityCluster.label}" (${formatNumber(priorityCluster.percentage, 1)}%) agar mendapat bimbingan intensif khususnya di ${priorityCluster.weakestFeatures.slice(0, 2).join(' & ')}, sekaligus membenahi metode pengajaran pada mata pelajaran ${hardestSubjects[0]?.label ?? subjectDifficulty[0]?.label ?? '-'}.`,
        ].join('\n')
      : [
          `K-MEANS CLUSTERING CONCLUSION (${dataset.fileName})`,
          `Using K-Means++ on ${formatInt(result.rowIndices.length)} student records across ${result.features.length} subjects with K = ${k} (Silhouette = ${formatNumber(result.silhouetteScore, 3)}, DBI = ${formatNumber(result.dbi, 3)}, WCSS = ${formatNumber(result.inertia, 1)}):`,
          ``,
          `1. Cluster Tier Breakdown:`,
          clusterLines,
          ``,
          `2. Subject Difficulty Ranking:`,
          `- Hardest / Needs Review: ${hardestNames}`,
          `- Highest Mastery: ${easiestNames}`,
          ``,
          `3. Actionable Recommendation:`,
          `Beyond labeling low/medium/high tiers, this result targets ${formatInt(priorityCluster.size)} students in "${priorityCluster.label}" (${formatNumber(priorityCluster.percentage, 1)}%) for focused mentoring in ${priorityCluster.weakestFeatures.slice(0, 2).join(' & ')}, alongside instructional improvements in ${hardestSubjects[0]?.label ?? subjectDifficulty[0]?.label ?? '-'}.`,
        ].join('\n');

  return {
    k,
    sampleCount: result.rowIndices.length,
    droppedCount: result.droppedRowCount,
    clusterSpreadMeanGap,
    silhouetteScore: result.silhouetteScore,
    dbi: result.dbi,
    elbowK: sweep ? sweep.elbowK : null,
    bestSilhouetteK: sweep ? sweep.bestSilhouetteK : null,
    rankedClusters,
    priorityCluster,
    benchmarkCluster,
    subjectDifficulty,
    hardestSubjects,
    easiestSubjects,
    behavioralFactors,
    thresholdUsedLabel,
    qualityVerdict,
    keyFindings,
    nextActionSteps,
    presentationScript,
  };
}

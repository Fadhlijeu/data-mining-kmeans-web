import { useCallback, useEffect, useRef, useState } from 'react';
import { DataStage } from './components/DataStage';
import { HeaderBar, type ActiveTab } from './components/HeaderBar';
import { MembersExportStage } from './components/MembersExportStage';
import { OptimalKStage } from './components/OptimalKStage';
import { ResultsStage } from './components/ResultsStage';
import { SidebarConfig } from './components/SidebarConfig';
import { parseAndProfileCsv, selectDefaultClusteringFeatures } from './core/csvParser';
import { TRANSLATIONS } from './i18n/translations';
import type {
  ClusteringResult,
  KMeansConfig,
  Language,
  ParsedDataset,
  SweepResult,
} from './types/clustering';
import type { WorkerRequest, WorkerResponse } from './workers/clustering.worker';

const DEFAULT_CONFIG: KMeansConfig = {
  kMode: 'range',
  k: 4,
  kMin: 2,
  kMax: 10,
  initMethod: 'kmeans++',
  standardize: true,
  nInit: 10,
  maxIterations: 300,
  seed: 42,
  missingStrategy: 'drop',
};

export function App() {
  const [lang, setLang] = useState<Language>('id');
  const t = TRANSLATIONS[lang];

  const [activeTab, setActiveTab] = useState<ActiveTab>('data');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [rawCsvState, setRawCsvState] = useState<{
    text: string;
    fileName: string;
    fileSize: number;
  } | null>(null);
  const [delimiterChoice, setDelimiterChoice] = useState<'auto' | ',' | ';' | '\t'>('auto');
  const [dataset, setDataset] = useState<ParsedDataset | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [loadingBenchmark, setLoadingBenchmark] = useState(false);
  const [showSensitiveCols, setShowSensitiveCols] = useState(false);

  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [config, setConfig] = useState<KMeansConfig>(DEFAULT_CONFIG);

  const [isComputing, setIsComputing] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [workerError, setWorkerError] = useState<string | null>(null);

  const [sweepResult, setSweepResult] = useState<SweepResult | null>(null);
  const [sweepSignature, setSweepSignature] = useState<string | null>(null);
  const [clusteringResult, setClusteringResult] = useState<ClusteringResult | null>(null);
  const [clusterSignature, setClusterSignature] = useState<string | null>(null);
  const [clusterNames, setClusterNames] = useState<Record<number, string>>({});

  const workerRef = useRef<Worker | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const activeRequestIdRef = useRef<string | null>(null);
  const pendingPostActionRef = useRef<((res: WorkerResponse) => void) | null>(null);
  const isComputingRef = useRef(false);
  isComputingRef.current = isComputing;
  const progressPrefixRef = useRef<string>(t.sidebar.runningProgress);
  progressPrefixRef.current = t.sidebar.runningProgress;

  const spawnWorker = useCallback(() => {
    const worker = new Worker(new URL('./workers/clustering.worker.ts', import.meta.url), {
      type: 'module',
    });

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;
      if (msg.id !== activeRequestIdRef.current) return;

      if (msg.type === 'progress') {
        setProgressText(`${progressPrefixRef.current} ${msg.currentK}...`);
        return;
      }

      activeRequestIdRef.current = null;
      setIsComputing(false);
      setProgressText(null);

      if (msg.type === 'error') {
        setWorkerError(msg.message);
        return;
      }

      setWorkerError(null);
      pendingPostActionRef.current?.(msg);
      pendingPostActionRef.current = null;
    };

    worker.onerror = (err) => {
      activeRequestIdRef.current = null;
      pendingPostActionRef.current = null;
      setIsComputing(false);
      setProgressText(null);
      setWorkerError(err.message || 'Clustering worker error');
    };

    workerRef.current = worker;
    return worker;
  }, []);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [activeTab]);

  useEffect(() => {
    spawnWorker();
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, [spawnWorker]);

  const cancelInFlightWork = useCallback(() => {
    activeRequestIdRef.current = null;
    pendingPostActionRef.current = null;
    if (isComputingRef.current && workerRef.current) {
      workerRef.current.terminate();
      spawnWorker();
    }
    setIsComputing(false);
    setProgressText(null);
  }, [spawnWorker]);

  const applyCsvText = useCallback(
    (
      text: string,
      fileName: string,
      fileSize: number,
      delim: 'auto' | ',' | ';' | '\t'
    ) => {
      try {
        const parsed = parseAndProfileCsv(
          text,
          fileName,
          fileSize,
          delim === 'auto' ? undefined : delim
        );
        cancelInFlightWork();
        setRawCsvState({ text, fileName, fileSize });
        setDataset(parsed);
        setParseError(null);
        setWorkerError(null);
        setSelectedFeatures(selectDefaultClusteringFeatures(parsed.columns));
        setSweepResult(null);
        setSweepSignature(null);
        setClusteringResult(null);
        setClusterSignature(null);
        setClusterNames({});
        setActiveTab('data');
      } catch (err) {
        setParseError(err instanceof Error ? err.message : 'Failed to parse CSV file.');
      }
    },
    [cancelInFlightWork]
  );

  const handleUploadFile = async (file: File) => {
    try {
      const text = await file.text();
      applyCsvText(text, file.name, file.size, delimiterChoice);
    } catch {
      setParseError('Unable to read the uploaded file.');
    }
  };

  const handleLoadBenchmark = async () => {
    setLoadingBenchmark(true);
    setParseError(null);
    try {
      const resp = await fetch(`${import.meta.env.BASE_URL}datasets/student_scores.csv`);
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} while loading student_scores.csv`);
      }
      const text = await resp.text();
      applyCsvText(text, 'student_scores.csv', text.length, 'auto');
      setDelimiterChoice('auto');
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : 'Failed to load benchmark dataset.'
      );
    } finally {
      setLoadingBenchmark(false);
    }
  };

  const handleDelimiterChange = (newDelim: 'auto' | ',' | ';' | '\t') => {
    setDelimiterChoice(newDelim);
    if (rawCsvState) {
      applyCsvText(rawCsvState.text, rawCsvState.fileName, rawCsvState.fileSize, newDelim);
    }
  };

  const handleToggleFeature = (featureName: string) => {
    setSelectedFeatures((prev) =>
      prev.includes(featureName)
        ? prev.filter((f) => f !== featureName)
        : [...prev, featureName]
    );
  };

  const handleSelectFeaturesPreset = (preset: 'scores' | 'all') => {
    if (!dataset) return;
    if (preset === 'scores') {
      setSelectedFeatures(selectDefaultClusteringFeatures(dataset.columns));
    } else {
      setSelectedFeatures(
        dataset.columns.filter((c) => c.kind === 'numeric').map((c) => c.name)
      );
    }
  };

  const dispatchWorker = (req: WorkerRequest, onSuccess: (res: WorkerResponse) => void) => {
    if (!workerRef.current) return;
    activeRequestIdRef.current = req.id;
    pendingPostActionRef.current = onSuccess;
    setIsComputing(true);
    setWorkerError(null);
    setProgressText(null);
    workerRef.current.postMessage(req);
  };

  const buildClusterSig = (cfg: KMeansConfig, features: string[]) =>
    JSON.stringify({
      fingerprint: dataset?.fingerprint ?? '',
      delim: delimiterChoice,
      features: [...features].sort(),
      k: cfg.k,
      init: cfg.initMethod,
      std: cfg.standardize,
      nInit: cfg.nInit,
      maxIter: cfg.maxIterations,
      seed: cfg.seed,
      missing: cfg.missingStrategy,
    });

  const buildSweepSig = (cfg: KMeansConfig, features: string[]) =>
    JSON.stringify({
      fingerprint: dataset?.fingerprint ?? '',
      delim: delimiterChoice,
      features: [...features].sort(),
      kMin: cfg.kMin,
      kMax: cfg.kMax,
      init: cfg.initMethod,
      std: cfg.standardize,
      nInit: cfg.nInit,
      maxIter: cfg.maxIterations,
      seed: cfg.seed,
      missing: cfg.missingStrategy,
    });

  const currentClusterSig = buildClusterSig(config, selectedFeatures);
  const currentSweepSig = buildSweepSig(config, selectedFeatures);

  const runClusteringForK = (targetK: number, nextTab: ActiveTab = 'results') => {
    if (!dataset || selectedFeatures.length < 2) return;
    const effectiveConfig: KMeansConfig = { ...config, k: targetK, kMode: 'fixed' };
    const snapSig = buildClusterSig(effectiveConfig, selectedFeatures);
    setConfig((prev) => ({ ...prev, k: targetK }));

    const reqId = `cluster-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    dispatchWorker(
      {
        id: reqId,
        type: 'run-clustering',
        dataset,
        selectedFeatures,
        config: effectiveConfig,
      },
      (res) => {
        if (res.type === 'clustering-done') {
          setClusteringResult(res.result);
          setClusterSignature(snapSig);
          setClusterNames({});
          setActiveTab(nextTab);
          setMobileSidebarOpen(false);
        }
      }
    );
  };

  const runOptimalKSweep = () => {
    if (!dataset || selectedFeatures.length < 2) return;
    const snapSig = buildSweepSig(config, selectedFeatures);
    const reqId = `sweep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    dispatchWorker(
      {
        id: reqId,
        type: 'run-sweep',
        dataset,
        selectedFeatures,
        config,
      },
      (res) => {
        if (res.type === 'sweep-done') {
          setSweepResult(res.sweep);
          setSweepSignature(snapSig);
          setActiveTab('optimalK');
          setMobileSidebarOpen(false);
        }
      }
    );
  };

  const handleRunAction = () => {
    if (config.kMode === 'range') {
      runOptimalKSweep();
    } else {
      runClusteringForK(config.k, 'results');
    }
  };

  return (
    <div className="h-screen flex flex-col bg-transparent text-[#1F242D] overflow-hidden">
      <HeaderBar
        t={t}
        lang={lang}
        onToggleLang={setLang}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        dataset={dataset}
        result={clusteringResult}
        onToggleMobileSidebar={() => setMobileSidebarOpen((v) => !v)}
      />

      <div className="flex-1 flex overflow-hidden relative">
        <div
          className={`${
            mobileSidebarOpen
              ? 'fixed inset-0 z-40 flex lg:static lg:inset-auto'
              : 'hidden lg:flex'
          } shrink-0`}
        >
          {mobileSidebarOpen && (
            <div
              className="fixed inset-0 bg-[#111827]/35 lg:hidden"
              onClick={() => setMobileSidebarOpen(false)}
            />
          )}
          <div className="relative z-10 h-full w-[298px] max-w-[85vw]">
            <SidebarConfig
              t={t}
              dataset={dataset}
              selectedFeatures={selectedFeatures}
              onToggleFeature={handleToggleFeature}
              onSelectFeaturesPreset={handleSelectFeaturesPreset}
              config={config}
              onConfigChange={(patch) => setConfig((prev) => ({ ...prev, ...patch }))}
              delimiterChoice={delimiterChoice}
              onDelimiterChange={handleDelimiterChange}
              onUploadFile={handleUploadFile}
              onLoadBenchmark={handleLoadBenchmark}
              loadingBenchmark={loadingBenchmark}
              isComputing={isComputing}
              progressText={progressText}
              onRunAction={handleRunAction}
            />
          </div>
        </div>

        <main ref={mainRef} className="flex-1 overflow-y-auto">
          {workerError && (
            <div className="mx-5 mt-5 p-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-sm text-[#991B1B]">
              {workerError}
            </div>
          )}

          {activeTab === 'data' && (
            <DataStage
              t={t}
              dataset={dataset}
              selectedFeatures={selectedFeatures}
              showSensitiveCols={showSensitiveCols}
              onToggleSensitiveCols={setShowSensitiveCols}
              onOpenSidebar={() => setMobileSidebarOpen(true)}
              onUploadFile={handleUploadFile}
              onLoadBenchmark={handleLoadBenchmark}
              loadingBenchmark={loadingBenchmark}
              parseError={parseError}
            />
          )}

          {activeTab === 'optimalK' && (
            <OptimalKStage
              t={t}
              sweep={sweepResult}
              isStale={Boolean(sweepResult && sweepSignature !== currentSweepSig)}
              activeK={config.k}
              hasResult={Boolean(clusteringResult)}
              hasDataset={Boolean(dataset)}
              hasMinFeatures={selectedFeatures.length >= 2}
              isComputing={isComputing}
              progressText={progressText}
              onRunSweep={runOptimalKSweep}
              onApplyK={(chosenK) => runClusteringForK(chosenK, 'results')}
            />
          )}

          {activeTab === 'results' && (
            <ResultsStage
              t={t}
              lang={lang}
              dataset={dataset}
              result={clusteringResult}
              sweep={sweepResult}
              isStale={Boolean(clusteringResult && clusterSignature !== currentClusterSig)}
              clusterNames={clusterNames}
              onRenameCluster={(clusterId, newName) =>
                setClusterNames((prev) => ({ ...prev, [clusterId]: newName }))
              }
              onApplySuggestedNames={(namesMap) => setClusterNames(namesMap)}
              onRunKMeans={() => runClusteringForK(config.k, 'results')}
              onGoToMembers={() => setActiveTab('members')}
              hasMinFeatures={selectedFeatures.length >= 2}
            />
          )}

          {activeTab === 'members' && dataset && clusteringResult && (
            <MembersExportStage
              t={t}
              dataset={dataset}
              result={clusteringResult}
              sweep={sweepResult}
              clusterNames={clusterNames}
              showSensitiveCols={showSensitiveCols}
              onToggleSensitiveCols={setShowSensitiveCols}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;

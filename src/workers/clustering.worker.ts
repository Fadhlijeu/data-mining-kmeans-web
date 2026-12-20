import { executeClusteringPipeline, executeKSweepPipeline } from '../core/pipeline';
import type { ClusteringResult, KMeansConfig, ParsedDataset, SweepResult } from '../types/clustering';

export type WorkerRequest =
  | {
      id: string;
      type: 'run-clustering';
      dataset: ParsedDataset;
      selectedFeatures: string[];
      config: KMeansConfig;
    }
  | {
      id: string;
      type: 'run-sweep';
      dataset: ParsedDataset;
      selectedFeatures: string[];
      config: KMeansConfig;
    };

export type WorkerResponse =
  | {
      id: string;
      type: 'progress';
      currentK: number;
      minK: number;
      maxK: number;
    }
  | {
      id: string;
      type: 'clustering-done';
      result: ClusteringResult;
    }
  | {
      id: string;
      type: 'sweep-done';
      sweep: SweepResult;
    }
  | {
      id: string;
      type: 'error';
      message: string;
    };

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;
  try {
    if (req.type === 'run-clustering') {
      const result = executeClusteringPipeline(req.dataset, req.selectedFeatures, req.config);
      const response: WorkerResponse = { id: req.id, type: 'clustering-done', result };
      self.postMessage(response);
    } else if (req.type === 'run-sweep') {
      const sweep = executeKSweepPipeline(
        req.dataset,
        req.selectedFeatures,
        req.config,
        (currentK, minK, maxK) => {
          const progress: WorkerResponse = {
            id: req.id,
            type: 'progress',
            currentK,
            minK,
            maxK,
          };
          self.postMessage(progress);
        }
      );
      const response: WorkerResponse = { id: req.id, type: 'sweep-done', sweep };
      self.postMessage(response);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected clustering worker error.';
    const errorMsg: WorkerResponse = { id: req.id, type: 'error', message };
    self.postMessage(errorMsg);
  }
};

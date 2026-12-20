import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { formatFeatureLabel, formatNumber, getClusterColor, hexToRgba } from '../constants/palette';
import type { TranslationStrings } from '../i18n/translations';
import type { ClusteringResult, ParsedDataset } from '../types/clustering';

interface ScatterPlotCanvasProps {
  t: TranslationStrings;
  dataset: ParsedDataset;
  result: ClusteringResult;
  clusterNames: Record<number, string>;
  focusCluster: number | 'all';
  onSelectCluster: (clusterId: number | 'all') => void;
}

interface Point2D {
  index: number;
  x: number;
  y: number;
  clusterId: number;
  px: number;
  py: number;
}

function convexHull(points: Array<{ x: number; y: number }>): Array<{ x: number; y: number }> {
  if (points.length < 3) return points;
  const sorted = [...points].sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
  const cross = (o: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

  const lower: Array<{ x: number; y: number }> = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }

  const upper: Array<{ x: number; y: number }> = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }

  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

export const ScatterPlotCanvas: React.FC<ScatterPlotCanvasProps> = ({
  t,
  dataset,
  result,
  clusterNames,
  focusCluster,
  onSelectCluster,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [canvasWidth, setCanvasWidth] = useState(640);
  const [xAxisKey, setXAxisKey] = useState<string>('pca:0');
  const [yAxisKey, setYAxisKey] = useState<string>('pca:1');
  const [showHulls, setShowHulls] = useState(false);
  const [showCentroids, setShowCentroids] = useState(true);
  const [hovered, setHovered] = useState<Point2D | null>(null);
  const [pinned, setPinned] = useState<Point2D | null>(null);

  // Measure actual container width so fonts, ticks, and point radii adapt natively on mobile/tablet/desktop
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = Math.max(260, Math.round(el.clientWidth));
      if (next > 0) setCanvasWidth(next);
    };
    updateWidth();
    if (typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver(updateWidth);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const isCompact = canvasWidth < 460;
  const width = canvasWidth;
  const height = isCompact ? Math.max(260, Math.round(width * 0.86)) : Math.round(width * 0.66);
  const pad = isCompact
    ? { left: 50, right: 12, top: 12, bottom: 36 }
    : { left: 52, right: 18, top: 16, bottom: 40 };
  const plotW = Math.max(120, width - pad.left - pad.right);
  const plotH = Math.max(120, height - pad.top - pad.bottom);

  const axisOptions = useMemo(() => {
    const opts: Array<{ key: string; label: string }> = [];
    for (let c = 0; c < result.pca.componentsCount; c++) {
      const pct = (result.pca.explainedVarianceRatio[c] * 100).toFixed(0);
      opts.push({
        key: `pca:${c}`,
        label: `PCA ${c + 1} (${pct}%)`,
      });
    }
    for (const feat of result.features) {
      opts.push({ key: `feat:${feat}`, label: formatFeatureLabel(feat) });
    }
    return opts;
  }, [result]);

  const extractAxisValue = (
    axisKey: string,
    pointIdx: number,
    isCentroid: boolean,
    centroidIdx: number
  ): number => {
    if (axisKey.startsWith('pca:')) {
      const pcIdx = Number(axisKey.split(':')[1]);
      return isCentroid
        ? result.pca.projectedCentroids[centroidIdx]?.[pcIdx] ?? 0
        : result.pca.projectedPoints[pointIdx]?.[pcIdx] ?? 0;
    }
    const feat = axisKey.slice(5);
    const featIdx = result.features.indexOf(feat);
    if (featIdx < 0) return 0;
    if (isCentroid) {
      return result.centroidsOriginal[centroidIdx]?.[featIdx] ?? 0;
    }
    const origRowIdx = result.rowIndices[pointIdx];
    const val = Number(dataset.rows[origRowIdx]?.[feat]);
    return Number.isFinite(val) ? val : result.means[featIdx];
  };

  const plotGeometry = useMemo(() => {
    const n = result.rowIndices.length;
    const rawPts: Array<{ index: number; x: number; y: number; clusterId: number }> = [];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (let i = 0; i < n; i++) {
      const x = extractAxisValue(xAxisKey, i, false, 0);
      const y = extractAxisValue(yAxisKey, i, false, 0);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      rawPts.push({ index: i, x, y, clusterId: result.assignments[i] });
    }

    const centroids = result.centroidsOriginal.map((_, cIdx) => {
      const x = extractAxisValue(xAxisKey, 0, true, cIdx);
      const y = extractAxisValue(yAxisKey, 0, true, cIdx);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      return { clusterId: cIdx, x, y };
    });

    const dx = maxX - minX || 1;
    const dy = maxY - minY || 1;
    minX -= dx * 0.08;
    maxX += dx * 0.08;
    minY -= dy * 0.08;
    maxY += dy * 0.08;

    return { rawPts, centroids, minX, maxX, minY, maxY };
  }, [dataset, result, xAxisKey, yAxisKey]);

  const toPxX = (x: number) =>
    pad.left + ((x - plotGeometry.minX) / (plotGeometry.maxX - plotGeometry.minX)) * plotW;
  const toPxY = (y: number) =>
    pad.top + plotH - ((y - plotGeometry.minY) / (plotGeometry.maxY - plotGeometry.minY)) * plotH;

  const screenPoints: Point2D[] = useMemo(
    () =>
      plotGeometry.rawPts.map((pt) => ({
        ...pt,
        px: toPxX(pt.x),
        py: toPxY(pt.y),
      })),
    [plotGeometry, width, height]
  );

  // Clear pinned point when axes or result change
  useEffect(() => {
    setPinned(null);
    setHovered(null);
  }, [xAxisKey, yAxisKey, result]);

  const activePoint = pinned ?? hovered;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    const tickSteps = isCompact ? 3 : 4;
    ctx.strokeStyle = '#F1F5F9';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#64748B';
    ctx.font = `${isCompact ? 11 : 10.5}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'right';

    for (let i = 0; i <= tickSteps; i++) {
      const frac = i / tickSteps;
      const yVal = plotGeometry.minY + frac * (plotGeometry.maxY - plotGeometry.minY);
      const py = toPxY(yVal);
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(pad.left + plotW, py);
      ctx.stroke();
      ctx.fillText(yVal.toFixed(1), pad.left - 6, py + 3.5);
    }

    ctx.textAlign = 'center';
    for (let i = 0; i <= tickSteps; i++) {
      const frac = i / tickSteps;
      const xVal = plotGeometry.minX + frac * (plotGeometry.maxX - plotGeometry.minX);
      const px = toPxX(xVal);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, pad.top + plotH);
      ctx.stroke();
      ctx.fillText(xVal.toFixed(1), px, pad.top + plotH + 16);
    }

    ctx.strokeStyle = '#E2E8F0';
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);

    // Optional Convex Hulls
    if (showHulls) {
      for (let c = 0; c < result.config.k; c++) {
        if (focusCluster !== 'all' && focusCluster !== c) continue;
        const clusterPts = screenPoints
          .filter((p) => p.clusterId === c)
          .map((p) => ({ x: p.px, y: p.py }));
        if (clusterPts.length < 3) continue;
        const hull = convexHull(clusterPts);
        if (hull.length < 3) continue;
        const color = getClusterColor(c);

        ctx.beginPath();
        ctx.moveTo(hull[0].x, hull[0].y);
        for (let h = 1; h < hull.length; h++) {
          ctx.lineTo(hull[h].x, hull[h].y);
        }
        ctx.closePath();
        ctx.fillStyle = hexToRgba(color, 0.06);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(color, 0.45);
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Airy hollow translucent rings inspired by Orange Scatter Plot
    const baseRadius = isCompact ? 3.2 : 4.1;
    const dimmedRadius = isCompact ? 2.2 : 2.8;
    for (const pt of screenPoints) {
      const isDimmed = focusCluster !== 'all' && pt.clusterId !== focusCluster;
      const color = getClusterColor(pt.clusterId);
      ctx.beginPath();
      ctx.arc(pt.px, pt.py, isDimmed ? dimmedRadius : baseRadius, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(color, isDimmed ? 0.05 : 0.16);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(color, isDimmed ? 0.18 : 0.78);
      ctx.lineWidth = isCompact ? 1.0 : 1.2;
      ctx.stroke();
    }

    // Active (pinned or hovered) point highlight
    if (activePoint) {
      ctx.beginPath();
      ctx.arc(activePoint.px, activePoint.py, 7, 0, Math.PI * 2);
      ctx.fillStyle = getClusterColor(activePoint.clusterId);
      ctx.fill();
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Centroids
    if (showCentroids) {
      for (const cen of plotGeometry.centroids) {
        if (focusCluster !== 'all' && focusCluster !== cen.clusterId) continue;
        const cx = toPxX(cen.x);
        const cy = toPxY(cen.y);
        const color = getClusterColor(cen.clusterId);

        ctx.beginPath();
        ctx.arc(cx, cy, isCompact ? 6.5 : 8, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx - 4, cy);
        ctx.lineTo(cx + 4, cy);
        ctx.moveTo(cx, cy - 4);
        ctx.lineTo(cx, cy + 4);
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    // Axis Titles
    const xLabel = axisOptions.find((a) => a.key === xAxisKey)?.label ?? xAxisKey;
    const yLabel = axisOptions.find((a) => a.key === yAxisKey)?.label ?? yAxisKey;

    ctx.fillStyle = '#374151';
    ctx.font = `600 ${isCompact ? 11 : 11.5}px "Inter", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(xLabel, pad.left + plotW / 2, height - 6);

    ctx.save();
    ctx.translate(13, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();

    ctx.restore();
  }, [
    plotGeometry,
    screenPoints,
    showHulls,
    showCentroids,
    focusCluster,
    activePoint,
    axisOptions,
    xAxisKey,
    yAxisKey,
    width,
    height,
    isCompact,
  ]);

  const findPointAt = (clientX: number, clientY: number, radiusPx: number): Point2D | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const mx = (clientX - rect.left) * (width / rect.width);
    const my = (clientY - rect.top) * (height / rect.height);

    let closest: Point2D | null = null;
    let bestDistSq = radiusPx * radiusPx;
    for (const pt of screenPoints) {
      if (focusCluster !== 'all' && pt.clusterId !== focusCluster) continue;
      const dSq = (pt.px - mx) ** 2 + (pt.py - my) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        closest = pt;
      }
    }
    return closest;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch') return;
    setHovered(findPointAt(e.clientX, e.clientY, 12));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const hitRadius = e.pointerType === 'touch' ? 22 : 12;
    const hit = findPointAt(e.clientX, e.clientY, hitRadius);
    setPinned(hit);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `cluster-map-k${result.config.k}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const inspectedStudent = useMemo(() => {
    if (!activePoint) return null;
    const rowIdx = result.rowIndices[activePoint.index];
    const row = dataset.rows[rowIdx];
    const nameParts = [row.first_name, row.last_name].filter(Boolean);
    const title = nameParts.length > 0 ? nameParts.join(' ') : `#${rowIdx + 1}`;
    return {
      title,
      career: row.career_aspiration,
      clusterLabel: clusterNames[activePoint.clusterId] || `Cluster ${activePoint.clusterId + 1}`,
      x: activePoint.x,
      y: activePoint.y,
      clusterId: activePoint.clusterId,
      isPinned: Boolean(pinned && pinned.index === activePoint.index),
    };
  }, [activePoint, pinned, dataset, result, clusterNames]);

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#111827]">{t.resultsStage.scatter.title}</h3>
          <p className="text-[11px] text-[#64748B]">{t.resultsStage.scatter.tapHint}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={xAxisKey}
            onChange={(e) => setXAxisKey(e.target.value)}
            aria-label={t.resultsStage.scatter.xAxis}
            className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#334155]"
          >
            {axisOptions.map((opt) => (
              <option key={opt.key} value={opt.key}>
                X: {opt.label}
              </option>
            ))}
          </select>

          <select
            value={yAxisKey}
            onChange={(e) => setYAxisKey(e.target.value)}
            aria-label={t.resultsStage.scatter.yAxis}
            className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#334155]"
          >
            {axisOptions.map((opt) => (
              <option key={opt.key} value={opt.key}>
                Y: {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#CBD5E1] bg-white text-xs font-medium text-[#334155] hover:bg-[#F8FAFC]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.resultsStage.scatter.downloadPng}</span>
          </button>
        </div>
      </div>

      {/* Responsive Measured Canvas Container */}
      <div ref={containerRef} className="relative w-full">
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setHovered(null)}
          onPointerDown={handlePointerDown}
          style={{ width: `${width}px`, height: `${height}px` }}
          className="block rounded-md cursor-crosshair touch-manipulation"
        />

        {/* Desktop floating legend (only when plot is wide enough not to crowd points) */}
        {!isCompact && (
          <div className="flex flex-col gap-1 absolute top-4 right-4 bg-white/95 border border-[#E2E8F0] rounded-md px-2.5 py-2 text-[11px]">
            {result.profiles.map((p) => {
              const active = focusCluster === 'all' || focusCluster === p.clusterId;
              return (
                <button
                  key={p.clusterId}
                  type="button"
                  onClick={() =>
                    onSelectCluster(focusCluster === p.clusterId ? 'all' : p.clusterId)
                  }
                  className={`flex items-center gap-1.5 text-left transition-opacity ${
                    active ? 'opacity-100' : 'opacity-40'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: getClusterColor(p.clusterId) }}
                  />
                  <span className="font-medium text-[#334155] truncate max-w-[110px]">
                    {clusterNames[p.clusterId] || p.defaultLabel}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Accessible Inspector Readout (works equally for mouse hover & mobile touch tap) */}
      {inspectedStudent && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: getClusterColor(inspectedStudent.clusterId) }}
            />
            <span className="font-semibold text-[#111827]">{inspectedStudent.title}</span>
            {inspectedStudent.career && (
              <span className="text-[#64748B]">({inspectedStudent.career})</span>
            )}
            <span className="text-[#CBD5E1]">•</span>
            <span className="font-medium text-[#334155]">{inspectedStudent.clusterLabel}</span>
            <span className="font-mono-num text-[#64748B]">
              [{formatNumber(inspectedStudent.x, 1)}, {formatNumber(inspectedStudent.y, 1)}]
            </span>
          </div>
          {inspectedStudent.isPinned && (
            <button
              type="button"
              onClick={() => setPinned(null)}
              aria-label="Clear selected point"
              className="text-[#64748B] hover:text-[#111827] p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Mobile Legend Chips (below canvas so chart stays 100% clear on small screens) */}
      {isCompact && (
        <div className="flex flex-wrap gap-1.5">
          {result.profiles.map((p) => {
            const active = focusCluster === 'all' || focusCluster === p.clusterId;
            return (
              <button
                key={p.clusterId}
                type="button"
                onClick={() =>
                  onSelectCluster(focusCluster === p.clusterId ? 'all' : p.clusterId)
                }
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium transition-opacity ${
                  active ? 'border-[#CBD5E1] bg-white opacity-100' : 'border-[#E2E8F0] opacity-45'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: getClusterColor(p.clusterId) }}
                />
                <span className="text-[#334155]">
                  {clusterNames[p.clusterId] || p.defaultLabel}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Toggle Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#64748B]">
        <div className="flex items-center gap-4">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showCentroids}
              onChange={(e) => setShowCentroids(e.target.checked)}
              className="rounded border-[#CBD5E1] accent-[#2563EB]"
            />
            <span>{t.resultsStage.scatter.showCentroids}</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showHulls}
              onChange={(e) => setShowHulls(e.target.checked)}
              className="rounded border-[#CBD5E1] accent-[#2563EB]"
            />
            <span>{t.resultsStage.scatter.showHulls}</span>
          </label>
        </div>

        {focusCluster !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectCluster('all')}
            className="text-[#2563EB] font-medium hover:underline"
          >
            {t.resultsStage.scatter.filterAll}
          </button>
        )}
      </div>
    </div>
  );
};

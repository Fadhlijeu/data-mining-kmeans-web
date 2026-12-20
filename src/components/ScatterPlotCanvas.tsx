import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { formatNumber, getClusterColor, hexToRgba } from '../constants/palette';
import type { TranslationStrings } from '../i18n/translations';
import type { ClusteringResult, ParsedDataset } from '../types/clustering';

interface ScatterPlotCanvasProps {
  t: TranslationStrings;
  dataset: ParsedDataset;
  result: ClusteringResult;
  clusterNames: Record<number, string>;
}

interface Point2D {
  index: number;
  x: number;
  y: number;
  clusterId: number;
  silhouette: number;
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
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [xAxisKey, setXAxisKey] = useState<string>('pca:0');
  const [yAxisKey, setYAxisKey] = useState<string>('pca:1');
  const [showHulls, setShowHulls] = useState(true);
  const [showCentroids, setShowCentroids] = useState(true);
  const [focusCluster, setFocusCluster] = useState<number | 'all'>('all');
  const [hovered, setHovered] = useState<Point2D | null>(null);

  const axisOptions = useMemo(() => {
    const opts: Array<{ key: string; label: string }> = [];
    for (let c = 0; c < result.pca.componentsCount; c++) {
      const pct = (result.pca.explainedVarianceRatio[c] * 100).toFixed(1);
      opts.push({
        key: `pca:${c}`,
        label: `PC${c + 1} (${pct}%)`,
      });
    }
    for (const feat of result.features) {
      opts.push({ key: `feat:${feat}`, label: feat });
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
    const rawPts: Array<{ index: number; x: number; y: number; clusterId: number; silhouette: number }> = [];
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
      rawPts.push({
        index: i,
        x,
        y,
        clusterId: result.assignments[i],
        silhouette: result.sampleSilhouettes[i],
      });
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

  const width = 660;
  const height = 410;
  const pad = { left: 54, right: 20, top: 20, bottom: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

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
    [plotGeometry]
  );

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

    // Background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#FAFBFC';
    ctx.fillRect(pad.left, pad.top, plotW, plotH);

    // Gridlines
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#64748B';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';

    for (let i = 0; i <= 4; i++) {
      const frac = i / 4;
      const yVal = plotGeometry.minY + frac * (plotGeometry.maxY - plotGeometry.minY);
      const py = toPxY(yVal);
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(pad.left + plotW, py);
      ctx.stroke();
      ctx.fillText(yVal.toFixed(1), pad.left - 7, py + 3);
    }

    ctx.textAlign = 'center';
    for (let i = 0; i <= 4; i++) {
      const frac = i / 4;
      const xVal = plotGeometry.minX + frac * (plotGeometry.maxX - plotGeometry.minX);
      const px = toPxX(xVal);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, pad.top + plotH);
      ctx.stroke();
      ctx.fillText(xVal.toFixed(1), px, pad.top + plotH + 16);
    }

    // Plot border
    ctx.strokeStyle = '#CBD5E1';
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);

    // Convex Hulls per cluster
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
        ctx.fillStyle = hexToRgba(color, 0.08);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(color, 0.55);
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Scatter points
    for (const pt of screenPoints) {
      const isDimmed = focusCluster !== 'all' && pt.clusterId !== focusCluster;
      const color = getClusterColor(pt.clusterId);
      ctx.beginPath();
      ctx.arc(pt.px, pt.py, isDimmed ? 2.2 : 3.4, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(color, isDimmed ? 0.14 : 0.72);
      ctx.fill();
    }

    // Hovered point ring
    if (hovered) {
      ctx.beginPath();
      ctx.arc(hovered.px, hovered.py, 6.5, 0, Math.PI * 2);
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = getClusterColor(hovered.clusterId);
      ctx.fill();
    }

    // Centroids
    if (showCentroids) {
      for (const cen of plotGeometry.centroids) {
        if (focusCluster !== 'all' && focusCluster !== cen.clusterId) continue;
        const cx = toPxX(cen.x);
        const cy = toPxY(cen.y);
        const color = getClusterColor(cen.clusterId);

        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Crosshair
        ctx.beginPath();
        ctx.moveTo(cx - 4.5, cy);
        ctx.lineTo(cx + 4.5, cy);
        ctx.moveTo(cx, cy - 4.5);
        ctx.lineTo(cx, cy + 4.5);
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.75;
        ctx.stroke();

        // Label badge
        const label = `C${cen.clusterId + 1}`;
        ctx.font = '600 10px "Inter", sans-serif';
        ctx.fillStyle = '#0F172A';
        ctx.textAlign = 'left';
        ctx.fillText(label, cx + 11, cy + 3);
      }
    }

    // Axis titles
    const xLabel = axisOptions.find((a) => a.key === xAxisKey)?.label ?? xAxisKey;
    const yLabel = axisOptions.find((a) => a.key === yAxisKey)?.label ?? yAxisKey;

    ctx.fillStyle = '#334155';
    ctx.font = '600 11px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(xLabel, pad.left + plotW / 2, height - 6);

    ctx.save();
    ctx.translate(14, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();

    ctx.restore();
  }, [plotGeometry, screenPoints, showHulls, showCentroids, focusCluster, hovered, axisOptions, xAxisKey, yAxisKey]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = width / rect.width;
    const scaleY = height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    let closest: Point2D | null = null;
    let bestDistSq = 144; // 12px radius
    for (const pt of screenPoints) {
      if (focusCluster !== 'all' && pt.clusterId !== focusCluster) continue;
      const dSq = (pt.px - mx) ** 2 + (pt.py - my) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        closest = pt;
      }
    }
    setHovered(closest);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `kmeans-scatter-k${result.config.k}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const hoveredStudentInfo = useMemo(() => {
    if (!hovered) return null;
    const rowIdx = result.rowIndices[hovered.index];
    const row = dataset.rows[rowIdx];
    const idCol = dataset.columns.find((c) => c.kind === 'identifier')?.name;
    const nameParts = [row.first_name, row.last_name].filter(Boolean);
    const title =
      nameParts.length > 0
        ? nameParts.join(' ')
        : idCol
          ? `${idCol}: ${row[idCol]}`
          : `Row #${rowIdx + 1}`;
    return {
      title,
      career: row.career_aspiration,
      clusterLabel: clusterNames[hovered.clusterId] || `Cluster ${hovered.clusterId + 1}`,
    };
  }, [hovered, dataset, result, clusterNames]);

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <label className="inline-flex items-center gap-1.5 text-[#475569]">
            <span>{t.resultsStage.scatter.xAxis}:</span>
            <select
              value={xAxisKey}
              onChange={(e) => setXAxisKey(e.target.value)}
              className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-xs font-medium text-[#0F172A]"
            >
              {axisOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-1.5 text-[#475569]">
            <span>{t.resultsStage.scatter.yAxis}:</span>
            <select
              value={yAxisKey}
              onChange={(e) => setYAxisKey(e.target.value)}
              className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-xs font-medium text-[#0F172A]"
            >
              {axisOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <select
            value={focusCluster === 'all' ? 'all' : String(focusCluster)}
            onChange={(e) =>
              setFocusCluster(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            aria-label="Filter cluster on scatter plot"
            className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-xs font-medium text-[#0F172A]"
          >
            <option value="all">{t.resultsStage.scatter.filterAll}</option>
            {result.profiles.map((p) => (
              <option key={p.clusterId} value={p.clusterId}>
                {clusterNames[p.clusterId] || p.defaultLabel} ({p.size})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-[#334155]">
            <input
              type="checkbox"
              checked={showHulls}
              onChange={(e) => setShowHulls(e.target.checked)}
              className="rounded border-[#94A3B8] text-[#1D4ED8]"
            />
            <span>{t.resultsStage.scatter.showHulls}</span>
          </label>

          <label className="inline-flex items-center gap-1.5 cursor-pointer text-[#334155]">
            <input
              type="checkbox"
              checked={showCentroids}
              onChange={(e) => setShowCentroids(e.target.checked)}
              className="rounded border-[#94A3B8] text-[#1D4ED8]"
            />
            <span>{t.resultsStage.scatter.showCentroids}</span>
          </label>

          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#CBD5E1] bg-white text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.resultsStage.scatter.downloadPng}</span>
          </button>
        </div>
      </div>

      {/* Canvas Container + Floating Hover Readout */}
      <div className="relative">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHovered(null)}
          style={{ width: '100%', height: 'auto', aspectRatio: `${width} / ${height}` }}
          className="block rounded border border-[#E2E8F0] cursor-crosshair"
        />

        {hovered && hoveredStudentInfo && (
          <div
            className="pointer-events-none absolute z-10 bg-white/95 border border-[#CBD5E1] rounded-md px-3 py-2 shadow-md text-xs max-w-[240px]"
            style={{
              left: `${Math.min(72, (hovered.px / width) * 100 + 2)}%`,
              top: `${Math.max(4, Math.min(70, (hovered.py / height) * 100 - 8))}%`,
            }}
          >
            <div className="font-semibold text-[#0F172A] truncate">{hoveredStudentInfo.title}</div>
            {hoveredStudentInfo.career && (
              <div className="text-[11px] text-[#64748B] truncate">{hoveredStudentInfo.career}</div>
            )}
            <div className="mt-1 flex items-center gap-1.5 font-medium">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                style={{ backgroundColor: getClusterColor(hovered.clusterId) }}
              />
              <span>{hoveredStudentInfo.clusterLabel}</span>
            </div>
            <div className="mt-1 font-mono-num text-[11px] text-[#334155]">
              X: {formatNumber(hovered.x, 2)} · Y: {formatNumber(hovered.y, 2)}
            </div>
            <div className="font-mono-num text-[11px] text-[#475569]">
              Silhouette s(i): {hovered.silhouette.toFixed(3)}
            </div>
          </div>
        )}
      </div>

      {/* Interactive Cluster Legend Strip */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {result.profiles.map((p) => {
          const isSelected = focusCluster === p.clusterId;
          return (
            <button
              key={p.clusterId}
              type="button"
              onClick={() =>
                setFocusCluster((prev) => (prev === p.clusterId ? 'all' : p.clusterId))
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs transition-colors ${
                isSelected
                  ? 'border-[#0F172A] bg-[#F1F5F9] font-semibold text-[#0F172A]'
                  : 'border-[#DDE3EA] bg-white text-[#334155] hover:bg-[#F8FAFC]'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: getClusterColor(p.clusterId) }}
              />
              <span>{clusterNames[p.clusterId] || p.defaultLabel}</span>
              <span className="font-mono-num text-[#64748B]">({p.size})</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

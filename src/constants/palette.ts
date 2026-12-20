export const CLUSTER_COLORS = [
  '#2563EB', // Cobalt
  '#0D9488', // Teal
  '#D97706', // Amber
  '#DC2626', // Crimson
  '#7C3AED', // Violet
  '#059669', // Emerald
  '#DB2777', // Magenta
  '#0284C7', // Sky
  '#EA580C', // Rust
  '#4F46E5', // Indigo
  '#65A30D', // Olive
  '#0F766E', // Pine
] as const;

export function getClusterColor(clusterId: number): string {
  return CLUSTER_COLORS[clusterId % CLUSTER_COLORS.length];
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Returns background and foreground colors for Dataiku-style z-deviation heatmap cells.
 * Negative z -> cool blue; near zero -> neutral slate-white; positive z -> warm terracotta/coral.
 */
export function getHeatmapCellStyle(zDeviation: number): {
  backgroundColor: string;
  color: string;
  borderColor: string;
} {
  const clamped = Math.max(-2, Math.min(2, zDeviation));
  const intensity = Math.abs(clamped) / 2;

  if (Math.abs(clamped) < 0.08) {
    return {
      backgroundColor: '#F8FAFC',
      color: '#1E293B',
      borderColor: '#E2E8F0',
    };
  }

  if (clamped > 0) {
    // Interpolate from #FFF7ED to #C2410C
    const r = Math.round(255 - intensity * (255 - 194));
    const g = Math.round(247 - intensity * (247 - 65));
    const b = Math.round(237 - intensity * (237 - 12));
    return {
      backgroundColor: `rgb(${r}, ${g}, ${b})`,
      color: intensity > 0.55 ? '#FFFFFF' : '#7C2D12',
      borderColor: intensity > 0.55 ? '#9A3412' : '#FED7AA',
    };
  }

  // Interpolate from #EFF6FF to #1D4ED8
  const r = Math.round(239 - intensity * (239 - 29));
  const g = Math.round(246 - intensity * (246 - 78));
  const b = Math.round(255 - intensity * (255 - 216));
  return {
    backgroundColor: `rgb(${r}, ${g}, ${b})`,
    color: intensity > 0.55 ? '#FFFFFF' : '#1E3A8A',
    borderColor: intensity > 0.55 ? '#1E40AF' : '#BFDBFE',
  };
}

export function formatNumber(val: number | undefined, decimals = 2): string {
  if (val === undefined || !Number.isFinite(val)) return '—';
  return val.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatInt(val: number | undefined): string {
  if (val === undefined || !Number.isFinite(val)) return '—';
  return Math.round(val).toLocaleString('en-US');
}

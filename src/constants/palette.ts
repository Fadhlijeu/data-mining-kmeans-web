// Clean, friendly qualitative colors inspired by Orange Data Mining & Dataiku
export const CLUSTER_COLORS = [
  '#2563EB', // Sky Blue
  '#EA580C', // Warm Coral Orange
  '#65A30D', // Fresh Lime Green
  '#7C3AED', // Soft Violet
  '#0D9488', // Teal
  '#DB2777', // Rose
  '#D97706', // Amber
  '#0284C7', // Cerulean
  '#059669', // Emerald
  '#4F46E5', // Indigo
  '#DC2626', // Crimson
  '#0F766E', // Deep Teal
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
 * Calm diverging heatmap tint inspired by Dataiku:
 * negative -> soft blue, near 0 -> white/neutral, positive -> soft warm coral.
 */
export function getHeatmapCellStyle(zDeviation: number): {
  backgroundColor: string;
  color: string;
} {
  const clamped = Math.max(-2, Math.min(2, zDeviation));
  const intensity = Math.abs(clamped) / 2;

  if (Math.abs(clamped) < 0.08) {
    return {
      backgroundColor: '#FFFFFF',
      color: '#334155',
    };
  }

  if (clamped > 0) {
    // Soft coral-red tint (#FFF5F2 -> #EA580C)
    const r = Math.round(255 - intensity * (255 - 234));
    const g = Math.round(245 - intensity * (245 - 88));
    const b = Math.round(242 - intensity * (242 - 12));
    return {
      backgroundColor: `rgb(${r}, ${g}, ${b})`,
      color: intensity > 0.62 ? '#FFFFFF' : '#7C2D12',
    };
  }

  // Soft blue tint (#F0F6FF -> #2563EB)
  const r = Math.round(240 - intensity * (240 - 37));
  const g = Math.round(246 - intensity * (246 - 99));
  const b = Math.round(255 - intensity * (255 - 235));
  return {
    backgroundColor: `rgb(${r}, ${g}, ${b})`,
    color: intensity > 0.62 ? '#FFFFFF' : '#1E3A8A',
  };
}

export function formatNumber(val: number | undefined, decimals = 1): string {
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

export function formatFeatureLabel(name: string): string {
  return name
    .replace(/_score$/i, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export interface ChartPoint {
  x: number;
  y: number;
}

export interface ChartGeometry {
  line: string;
  area: string;
  points: ChartPoint[];
}

export function buildChartGeometry(
  values: number[],
  width: number,
  height: number,
  padding = 4,
): ChartGeometry {
  if (values.length === 0) {
    return { line: '', area: '', points: [] };
  }

  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const usableWidth = Math.max(width - padding * 2, 1);
  const usableHeight = Math.max(height - padding * 2, 1);

  const points = values.map((value, index) => ({
    x: padding + (index / Math.max(values.length - 1, 1)) * usableWidth,
    y: height - padding - ((value - min) / span) * usableHeight,
  }));

  const line = points
    .map((point, index) => (index === 0 ? 'M' : 'L') + point.x.toFixed(2) + ' ' + point.y.toFixed(2))
    .join(' ');

  const first = points[0];
  const last = points[points.length - 1];
  const area = line + ' L' + last.x.toFixed(2) + ' ' + height + ' L' + first.x.toFixed(2) + ' ' + height + ' Z';

  return { line, area, points };
}

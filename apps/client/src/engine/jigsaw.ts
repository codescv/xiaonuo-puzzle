import type { JigsawGridSize } from '../data/types';

export type EdgeTab = -1 | 0 | 1; // 0 = flat border, +1 = outward tab, -1 = inward blank

export interface JigsawPieceSpec {
  id: number;
  row: number;
  col: number;
  top: EdgeTab;
  right: EdgeTab;
  bottom: EdgeTab;
  left: EdgeTab;
}

export interface GridDims {
  cols: number;
  rows: number;
}

export function getGridDims(pieces: JigsawGridSize): GridDims {
  switch (pieces) {
    case 4:
      return { cols: 2, rows: 2 };
    case 6:
      return { cols: 3, rows: 2 };
    case 9:
      return { cols: 3, rows: 3 };
    case 12:
      return { cols: 4, rows: 3 };
  }
}

/** Deterministic PRNG (Mulberry32) so tests and layouts stay reproducible per level+size. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Generates interlocking jigsaw pieces where every shared internal edge has opposite signs
 * (tab +1 matches blank -1) and outer borders are flat (0).
 */
export function generateJigsawLayout(pieces: JigsawGridSize, seedKey: string): JigsawPieceSpec[] {
  const { cols, rows } = getGridDims(pieces);
  const rand = mulberry32(hashString(`${seedKey}:${pieces}`));

  // Horizontal shared edges between (r, c) and (r+1, c): shape [rows - 1][cols]
  const hEdges: EdgeTab[][] = Array.from({ length: Math.max(0, rows - 1) }, () =>
    Array.from({ length: cols }, () => (rand() > 0.5 ? 1 : -1) as EdgeTab),
  );
  // Vertical shared edges between (r, c) and (r, c+1): shape [rows][cols - 1]
  const vEdges: EdgeTab[][] = Array.from({ length: rows }, () =>
    Array.from({ length: Math.max(0, cols - 1) }, () => (rand() > 0.5 ? 1 : -1) as EdgeTab),
  );

  const specs: JigsawPieceSpec[] = [];
  let id = 0;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const top: EdgeTab = row === 0 ? 0 : ((-hEdges[row - 1][col]) as EdgeTab);
      const bottom: EdgeTab = row === rows - 1 ? 0 : hEdges[row][col];
      const left: EdgeTab = col === 0 ? 0 : ((-vEdges[row][col - 1]) as EdgeTab);
      const right: EdgeTab = col === cols - 1 ? 0 : vEdges[row][col];
      specs.push({ id, row, col, top, right, bottom, left });
      id += 1;
    }
  }
  return specs;
}

/**
 * Traces a smooth rounded interlocking jigsaw edge from (x0, y0) to (x1, y1) onto a 2D Canvas context.
 * `tab` = +1 protrudes to the left of the directed vector (outward when tracing clockwise),
 * `tab` = -1 indents inward, `tab` = 0 draws a straight line.
 */
function traceEdge(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  tab: EdgeTab,
): void {
  if (tab === 0) {
    ctx.lineTo(x1, y1);
    return;
  }
  const dx = x1 - x0;
  const dy = y1 - y0;
  // Outward normal for clockwise traversal in screen coords (y-down): (dy, -dx)
  const nx = dy * tab;
  const ny = -dx * tab;

  const pt = (t: number, n: number): [number, number] => [x0 + dx * t + nx * n, y0 + dy * t + ny * n];

  // Classic kid-friendly chunky rounded tab (neck at 0.36..0.64, generous head height 0.22)
  const [p1x, p1y] = pt(0.35, 0);
  const [c1x, c1y] = pt(0.41, 0);
  const [c2x, c2y] = pt(0.34, 0.22);
  const [p2x, p2y] = pt(0.5, 0.22);
  const [c3x, c3y] = pt(0.66, 0.22);
  const [c4x, c4y] = pt(0.59, 0);
  const [p3x, p3y] = pt(0.65, 0);

  ctx.lineTo(p1x, p1y);
  ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2x, p2y);
  ctx.bezierCurveTo(c3x, c3y, c4x, c4y, p3x, p3y);
  ctx.lineTo(x1, y1);
}

/**
 * Traces a single jigsaw piece path centered in a padded box of size
 * (cellW + 2*pad, cellH + 2*pad), where the core cell occupies [pad, pad + cellW] x [pad, pad + cellH].
 */
export function traceJigsawPiecePath(
  ctx: CanvasRenderingContext2D,
  spec: JigsawPieceSpec,
  cellW: number,
  cellH: number,
  padX: number,
  padY: number,
): void {
  const x0 = padX;
  const y0 = padY;
  const x1 = padX + cellW;
  const y1 = padY + cellH;

  ctx.beginPath();
  ctx.moveTo(x0, y0);
  traceEdge(ctx, x0, y0, x1, y0, spec.top);
  traceEdge(ctx, x1, y0, x1, y1, spec.right);
  traceEdge(ctx, x1, y1, x0, y1, spec.bottom);
  traceEdge(ctx, x0, y1, x0, y0, spec.left);
  ctx.closePath();
}

/**
 * Generates an SVG path string (`d="..."`) for a jigsaw piece in board pixel coordinates,
 * useful for crisp slot outlines and gentle glow hints.
 */
export function buildJigsawSvgPath(
  spec: JigsawPieceSpec,
  cellW: number,
  cellH: number,
  offsetX = 0,
  offsetY = 0,
): string {
  const x0 = offsetX;
  const y0 = offsetY;
  const x1 = offsetX + cellW;
  const y1 = offsetY + cellH;
  const parts: string[] = [`M ${x0.toFixed(2)} ${y0.toFixed(2)}`];

  const appendEdge = (ax: number, ay: number, bx: number, by: number, tab: EdgeTab) => {
    if (tab === 0) {
      parts.push(`L ${bx.toFixed(2)} ${by.toFixed(2)}`);
      return;
    }
    const dx = bx - ax;
    const dy = by - ay;
    const nx = dy * tab;
    const ny = -dx * tab;
    const pt = (t: number, n: number) => `${(ax + dx * t + nx * n).toFixed(2)} ${(ay + dy * t + ny * n).toFixed(2)}`;
    parts.push(`L ${pt(0.35, 0)}`);
    parts.push(`C ${pt(0.41, 0)}, ${pt(0.34, 0.22)}, ${pt(0.5, 0.22)}`);
    parts.push(`C ${pt(0.66, 0.22)}, ${pt(0.59, 0)}, ${pt(0.65, 0)}`);
    parts.push(`L ${bx.toFixed(2)} ${by.toFixed(2)}`);
  };

  appendEdge(x0, y0, x1, y0, spec.top);
  appendEdge(x1, y0, x1, y1, spec.right);
  appendEdge(x1, y1, x0, y1, spec.bottom);
  appendEdge(x0, y1, x0, y0, spec.left);
  parts.push('Z');
  return parts.join(' ');
}

/**
 * Toddler-friendly magnetic snap test: returns true when piece center is within
 * `thresholdRatio * min(cellW, cellH)` of target center.
 */
export function isWithinSnapRange(
  currentX: number,
  currentY: number,
  targetX: number,
  targetY: number,
  cellW: number,
  cellH: number,
  thresholdRatio = 0.34,
): boolean {
  const dx = currentX - targetX;
  const dy = currentY - targetY;
  const radius = Math.min(cellW, cellH) * thresholdRatio;
  return dx * dx + dy * dy <= radius * radius;
}

export function shuffleArray<T>(items: readonly T[], seedKey: string): T[] {
  const copy = [...items];
  const rand = mulberry32(hashString(seedKey));
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

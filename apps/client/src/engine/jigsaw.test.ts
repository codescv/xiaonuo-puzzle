import { describe, expect, it } from 'vitest';
import {
  buildJigsawSvgPath,
  generateJigsawLayout,
  getGridDims,
  isWithinSnapRange,
  shuffleArray,
} from './jigsaw';

describe('jigsaw geometry engine', () => {
  it.each([4, 6, 9, 12] as const)('generates interlocking tabs for %i pieces with flat outer edges', (size) => {
    const pieces = generateJigsawLayout(size, 'ice_castle');
    const { cols, rows } = getGridDims(size);
    expect(pieces).toHaveLength(size);

    const byCoord = new Map(pieces.map((p) => [`${p.row},${p.col}`, p]));
    for (const p of pieces) {
      if (p.row === 0) expect(p.top).toBe(0);
      if (p.row === rows - 1) expect(p.bottom).toBe(0);
      if (p.col === 0) expect(p.left).toBe(0);
      if (p.col === cols - 1) expect(p.right).toBe(0);

      // Every shared edge must interlock (sum to 0, non-zero)
      if (p.col < cols - 1) {
        const rightNeighbor = byCoord.get(`${p.row},${p.col + 1}`)!;
        expect(p.right).not.toBe(0);
        expect(p.right + rightNeighbor.left).toBe(0);
      }
      if (p.row < rows - 1) {
        const bottomNeighbor = byCoord.get(`${p.row + 1},${p.col}`)!;
        expect(p.bottom).not.toBe(0);
        expect(p.bottom + bottomNeighbor.top).toBe(0);
      }

      const svgPath = buildJigsawSvgPath(p, 100, 100, p.col * 100, p.row * 100);
      expect(svgPath.startsWith('M ')).toBe(true);
      expect(svgPath.endsWith('Z')).toBe(true);
    }
  });

  it('evaluates toddler-friendly magnetic snap range cleanly', () => {
    expect(isWithinSnapRange(100, 100, 100, 100, 200, 200)).toBe(true);
    expect(isWithinSnapRange(150, 100, 100, 100, 200, 200, 0.34)).toBe(true);
    expect(isWithinSnapRange(210, 100, 100, 100, 200, 200, 0.34)).toBe(false);
  });

  it('produces deterministic shuffles preserving all elements', () => {
    const src = [0, 1, 2, 3, 4, 5, 6, 7];
    const a = shuffleArray(src, 'seed-1');
    const b = shuffleArray(src, 'seed-1');
    expect(a).toEqual(b);
    expect([...a].sort((x, y) => x - y)).toEqual(src);
  });
});

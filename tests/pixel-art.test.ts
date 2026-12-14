import { describe, expect, it } from 'vitest';
import { MINER_ART, ORE_BLOCK_ART, type PixelArt } from '../src/game/assets/pixel-art';

const ARTWORKS: ReadonlyArray<readonly [string, PixelArt]> = [
  ['miner', MINER_ART],
  ['ore-block', ORE_BLOCK_ART],
];

describe.each(ARTWORKS)('pixel art %s', (_name, art) => {
  it('has a positive declared size', () => {
    expect(art.width).toBeGreaterThan(0);
    expect(art.height).toBeGreaterThan(0);
  });

  it('matches its declared row count', () => {
    expect(art.rows).toHaveLength(art.height);
  });

  it('has rows of the declared width', () => {
    for (const [index, row] of art.rows.entries()) {
      expect(row.length, `row ${index} length`).toBe(art.width);
    }
  });

  it('only uses transparent pixels or characters present in the palette', () => {
    for (const [index, row] of art.rows.entries()) {
      for (const char of row) {
        if (char === '.' || char === ' ') {
          continue;
        }
        expect(art.palette[char], `row ${index} char "${char}"`).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it('does not waste palette entries on unused characters', () => {
    const used = new Set(art.rows.join('').replace(/[. ]/g, '').split(''));
    expect([...Object.keys(art.palette)].every((key) => used.has(key))).toBe(true);
  });
});

/**
 * Placeholder pixel art, drawn as character grids.
 *
 * Every sprite is intentionally replaceable: the renderer in `textures.ts`
 * turns these grids into Phaser textures with a stable key, so swapping in a
 * PNG later only means changing the loader, not the game objects.
 */
export interface PixelArt {
  readonly width: number;
  readonly height: number;
  readonly rows: readonly string[];
  /** char -> #rrggbb */
  readonly palette: Readonly<Record<string, string>>;
}

export const MINER_ART: PixelArt = {
  width: 16,
  height: 20,
  palette: {
    h: '#4a2f1c',
    H: '#7a4f2a',
    L: '#ffd75e',
    s: '#e8b07a',
    S: '#b97a4a',
    e: '#241a14',
    b: '#cfc9ba',
    j: '#2f6d72',
    J: '#4a9aa0',
    p: '#3b3f5c',
    P: '#272b40',
    o: '#15151c',
  },
  rows: [
    '................',
    '.....hhhhhh.....',
    '....hHHHHHHh....',
    '...hHHHHHLLHh...',
    '...hHHHHHHHHh...',
    '....ssssssss....',
    '....sSesssSs....',
    '.....ssssss.....',
    '....bbbbbbbb....',
    '...bbbbbbbbbb...',
    '..jjjjjjjjjjjj..',
    '.jjJjjjjjjjjJjj.',
    '.jjJjjjjjjjjJjj.',
    '..jjjjjjjjjjjj..',
    '...pppppppppp...',
    '...pPPppppPPp...',
    '...pPPppppPPp...',
    '...ooo....ooo...',
    '..oooo....oooo..',
    '................',
  ],
};

/** Copper-rich stone block used as the first visual target. */
export const ORE_BLOCK_ART: PixelArt = {
  width: 16,
  height: 16,
  palette: {
    r: '#5a5566',
    R: '#7d788c',
    d: '#3a3644',
    c: '#c0713a',
    C: '#f0a55e',
  },
  rows: [
    'rrrrrrrrrrrrrrrr',
    'rRRRRrrrrrrRRRRr',
    'rRccRrrrrrrRccRr',
    'rRcCRrrRRrrRcCRr',
    'rRccRrrRRrrRccRr',
    'rRRRRrrrrrrRRRRr',
    'rrrrrrrRRrrrrrrr',
    'rrrRRrrRRrrrRRrr',
    'rrrrRRrrrrrrRRrr',
    'rRRRRrrrccrrRRRr',
    'rRccRrrrcCrrRcRr',
    'rRcCRrrrccrrRcRr',
    'rRccRrrrrrrrRRRr',
    'rRRRRrrrrrrRRRRr',
    'rrrrrrrrrrrrrrrr',
    'dddddddddddddddd',
  ],
};

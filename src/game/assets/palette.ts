/**
 * Single source of truth for the 16-bit palette.
 * Keep every sprite and UI accent inside this list so the game
 * never drifts into mixed styles.
 */
export const PALETTE = {
  night: 0x0b0a10,
  ink: 0x07060b,
  rockDeep: 0x100e19,
  rock: 0x1b1727,
  rockMid: 0x272136,
  rockLight: 0x3a3348,

  woodDark: 0x3b2416,
  wood: 0x5a3720,
  woodLight: 0x7d4f2d,
  iron: 0x6e6a7c,

  gold: 0xf5c542,
  goldLight: 0xffe08a,
  goldDark: 0xa87b1c,

  paper: 0xf4efe6,
  muted: 0x8a7f75,
  danger: 0xff6b6b,
  teal: 0x4a9aa0,
} as const;

/** CSS-friendly variant for DOM overlays. */
export const PALETTE_CSS = {
  night: '#0b0a10',
  ink: '#07060b',
  rockDeep: '#100e19',
  rock: '#1b1727',
  rockMid: '#272136',
  rockLight: '#3a3348',
  woodDark: '#3b2416',
  wood: '#5a3720',
  woodLight: '#7d4f2d',
  gold: '#f5c542',
  goldLight: '#ffe08a',
  paper: '#f4efe6',
  muted: '#8a7f75',
  danger: '#ff6b6b',
  teal: '#4a9aa0',
} as const;

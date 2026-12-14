import Phaser from 'phaser';
import { MINER_ART, ORE_BLOCK_ART, type PixelArt } from './pixel-art';

export const TextureKey = {
  Miner: 'miner',
  OreBlock: 'ore-block',
  Spark: 'spark',
  Glow: 'glow',
} as const;

export type TextureKeyValue = (typeof TextureKey)[keyof typeof TextureKey];

/**
 * Builds every procedural texture the game needs for Stage 1.
 * Safe to call once per scene boot: existing keys are skipped.
 */
export function createGameTextures(scene: Phaser.Scene): void {
  renderPixelArt(scene, TextureKey.Miner, MINER_ART);
  renderPixelArt(scene, TextureKey.OreBlock, ORE_BLOCK_ART);

  if (!scene.textures.exists(TextureKey.Spark)) {
    const spark = scene.make.graphics({ x: 0, y: 0 }, false);
    spark.fillStyle(0xffffff, 1).fillRect(0, 0, 2, 2);
    spark.generateTexture(TextureKey.Spark, 2, 2);
    spark.destroy();
  }

  createGlowTexture(scene);

  // Light is intentionally soft; sprites and particles stay crisp.
  for (const key of [TextureKey.Miner, TextureKey.OreBlock, TextureKey.Spark]) {
    scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}

function createGlowTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(TextureKey.Glow)) {
    return;
  }

  const size = 256;
  const texture = scene.textures.createCanvas(TextureKey.Glow, size, size);
  if (!texture) {
    throw new Error('Canvas textures are not supported in this environment');
  }

  const ctx = texture.getContext();
  const center = size / 2;
  const gradient = ctx.createRadialGradient(center, center, 0, center, center, center);
  gradient.addColorStop(0, 'rgba(255, 224, 138, 0.5)');
  gradient.addColorStop(0.3, 'rgba(245, 197, 66, 0.16)');
  gradient.addColorStop(0.7, 'rgba(245, 197, 66, 0.04)');
  gradient.addColorStop(1, 'rgba(245, 197, 66, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  texture.refresh();
}

function renderPixelArt(scene: Phaser.Scene, key: string, art: PixelArt): void {
  if (scene.textures.exists(key)) {
    return;
  }

  if (art.rows.length !== art.height) {
    throw new Error(`Pixel art "${key}": expected ${art.height} rows, got ${art.rows.length}`);
  }

  const graphics = scene.make.graphics({ x: 0, y: 0 }, false);

  art.rows.forEach((row, y) => {
    if (row.length !== art.width) {
      throw new Error(`Pixel art "${key}" row ${y}: expected ${art.width} chars, got ${row.length}`);
    }

    for (let x = 0; x < row.length; x += 1) {
      const char = row.charAt(x);
      if (char === '.' || char === ' ') {
        continue;
      }
      const color = art.palette[char];
      if (!color) {
        throw new Error(`Pixel art "${key}" row ${y}: unknown palette char "${char}"`);
      }
      graphics.fillStyle(Phaser.Display.Color.HexStringToColor(color).color, 1);
      graphics.fillRect(x, y, 1, 1);
    }
  });

  graphics.generateTexture(key, art.width, art.height);
  graphics.destroy();
}

import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { MineScene } from './scenes/MineScene';

/** Portrait-first logical resolution; scaled to fit any Telegram WebView. */
export const GAME_WIDTH = 360;
export const GAME_HEIGHT = 780;

export function createGameConfig(): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent: 'game',
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#0b0a10',
    scene: [BootScene, MineScene],
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
    },
    render: {
      antialias: false,
      pixelArt: true,
      roundPixels: true,
      powerPreference: 'high-performance',
    },
    fps: {
      target: 60,
      smoothStep: true,
    },
  };
}

import Phaser from 'phaser';
import { createGameTextures } from '../assets/textures';
import { hideBootSplash, showFatalError } from '../../ui/boot-splash';
import { MineScene } from './MineScene';

export class BootScene extends Phaser.Scene {
  static readonly KEY = 'BootScene';

  constructor() {
    super(BootScene.KEY);
  }

  create(): void {
    try {
      createGameTextures(this);
      hideBootSplash();
      this.scene.start(MineScene.KEY);
    } catch (error) {
      console.error('[boot] texture generation failed', error);
      showFatalError('Не удалось подготовить графику. Обновите приложение.');
    }
  }
}

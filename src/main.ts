import Phaser from 'phaser';
import { createGameConfig } from './game/config';
import { showFatalError } from './ui/boot-splash';
import './styles/global.css';

function startGame(): void {
  try {
    const game = new Phaser.Game(createGameConfig());

    if (import.meta.env.DEV) {
      (window as unknown as { __IPM_GAME__?: Phaser.Game }).__IPM_GAME__ = game;
    }
  } catch (error) {
    console.error('[ipm] game failed to start', error);
    showFatalError('Не удалось запустить игру. Проверьте соединение и обновите страницу.');
  }
}

startGame();

import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { PALETTE } from '../assets/palette';
import { TextureKey } from '../assets/textures';

const DEPTH = {
  background: 0,
  cavern: 10,
  beams: 20,
  glow: 30,
  platform: 40,
  actors: 50,
  effects: 60,
  hud: 100,
} as const;

const SPRITE_SCALE = 5;
const FLOOR_Y = 604;

/**
 * Stage 1 preview of the mine screen.
 * Contains no economy logic yet — only the visual shell and input feedback.
 */
export class MineScene extends Phaser.Scene {
  static readonly KEY = 'MineScene';

  private miner?: Phaser.GameObjects.Image;
  private block?: Phaser.GameObjects.Image;
  private sparks?: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor() {
    super(MineScene.KEY);
  }

  create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.night);

    this.drawCavern();
    this.drawTimberFrame();
    this.drawLantern();
    this.drawFloor();
    this.spawnActors();
    this.drawHud();
  }

  private drawCavern(): void {
    const graphics = this.add.graphics().setDepth(DEPTH.background);

    graphics.fillGradientStyle(PALETTE.rock, PALETTE.rock, PALETTE.ink, PALETTE.ink, 1);
    graphics.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    const rng = new Phaser.Math.RandomDataGenerator(['ipm-cavern']);
    for (let i = 0; i < 110; i += 1) {
      const x = rng.between(0, GAME_WIDTH);
      const y = rng.between(0, GAME_HEIGHT);
      const width = rng.between(2, 7);
      const height = rng.between(2, 4);
      graphics.fillStyle(PALETTE.rockLight, rng.realInRange(0.04, 0.14));
      graphics.fillRect(x, y, width, height);
    }

    const ceiling = this.add.graphics().setDepth(DEPTH.cavern);
    let x = 0;
    while (x < GAME_WIDTH) {
      const width = rng.between(18, 40);
      const height = rng.between(30, 72);
      ceiling.fillStyle(PALETTE.ink, 1).fillRect(x, 0, width, height);
      ceiling.fillStyle(PALETTE.rockDeep, 1).fillRect(x + 2, height - 5, Math.max(0, width - 4), 5);
      x += width;
    }

    for (let i = 0; i < 9; i += 1) {
      const sx = rng.between(12, GAME_WIDTH - 12);
      const sy = rng.between(26, 70);
      const sh = rng.between(8, 26);
      ceiling.fillStyle(PALETTE.ink, 1);
      ceiling.fillTriangle(sx - 5, sy, sx + 5, sy, sx, sy + sh);
    }
  }

  private drawTimberFrame(): void {
    const g = this.add.graphics().setDepth(DEPTH.beams);
    const top = 150;
    const bottom = 588;

    const drawPost = (postX: number): void => {
      g.fillStyle(PALETTE.woodDark, 1).fillRect(postX, top, 16, bottom - top);
      g.fillStyle(PALETTE.wood, 1).fillRect(postX + 3, top, 6, bottom - top);
      g.fillStyle(PALETTE.woodLight, 1).fillRect(postX + 3, top, 2, bottom - top);
      for (let y = top + 40; y < bottom; y += 70) {
        g.fillStyle(PALETTE.ink, 0.8).fillRect(postX + 2, y, 12, 3);
        g.fillStyle(PALETTE.iron, 1).fillRect(postX + 7, y + 8, 2, 2);
      }
    };

    drawPost(30);
    drawPost(GAME_WIDTH - 46);

    g.fillStyle(PALETTE.woodDark, 1).fillRect(26, top, GAME_WIDTH - 52, 18);
    g.fillStyle(PALETTE.wood, 1).fillRect(26, top + 3, GAME_WIDTH - 52, 9);
    g.fillStyle(PALETTE.woodLight, 1).fillRect(26, top + 3, GAME_WIDTH - 52, 2);

    g.fillStyle(PALETTE.iron, 1).fillRect(48, top + 2, 3, 14);
    g.fillStyle(PALETTE.iron, 1).fillRect(GAME_WIDTH - 51, top + 2, 3, 14);
  }

  private drawLantern(): void {
    const cx = GAME_WIDTH / 2;
    const chainTop = 168;
    const chainBottom = 214;

    const g = this.add.graphics().setDepth(DEPTH.beams);
    g.lineStyle(2, PALETTE.iron, 1).lineBetween(cx, chainTop, cx, chainBottom);

    const glow = this.add
      .image(cx, chainBottom + 16, TextureKey.Glow)
      .setDepth(DEPTH.glow)
      .setBlendMode(Phaser.BlendModes.ADD);

    const lamp = this.add.graphics().setDepth(DEPTH.actors);
    lamp.fillStyle(PALETTE.iron, 1).fillRect(cx - 8, chainBottom, 16, 3);
    lamp.fillStyle(PALETTE.woodDark, 1).fillRect(cx - 9, chainBottom + 3, 18, 22);
    lamp.fillStyle(PALETTE.gold, 1).fillRect(cx - 6, chainBottom + 6, 12, 16);
    lamp.fillStyle(PALETTE.goldLight, 1).fillRect(cx - 3, chainBottom + 8, 5, 12);
    lamp.fillStyle(PALETTE.ink, 1).fillRect(cx - 2, chainBottom + 21, 4, 4);

    this.tweens.add({
      targets: glow,
      alpha: { from: 0.75, to: 1 },
      duration: 2200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private drawFloor(): void {
    const g = this.add.graphics().setDepth(DEPTH.platform);
    g.fillStyle(PALETTE.rockDeep, 1).fillRect(0, FLOOR_Y, GAME_WIDTH, GAME_HEIGHT - FLOOR_Y);
    g.fillStyle(PALETTE.rock, 1).fillRect(0, FLOOR_Y, GAME_WIDTH, 10);
    g.fillStyle(PALETTE.rockMid, 1).fillRect(0, FLOOR_Y, GAME_WIDTH, 3);

    const rng = new Phaser.Math.RandomDataGenerator(['ipm-floor']);
    for (let i = 0; i < 26; i += 1) {
      const x = rng.between(0, GAME_WIDTH - 8);
      const y = FLOOR_Y + rng.between(14, 34);
      g.fillStyle(PALETTE.rockMid, 0.5).fillRect(x, y, rng.between(3, 9), 3);
    }

    g.fillStyle(PALETTE.rockDeep, 1).fillRect(88, FLOOR_Y + 10, 184, 18);
    g.fillStyle(PALETTE.rockMid, 0.35).fillRect(96, FLOOR_Y + 14, 168, 3);
  }

  private spawnActors(): void {
    this.miner = this.add
      .image(126, FLOOR_Y - 2, TextureKey.Miner)
      .setOrigin(0.5, 1)
      .setScale(SPRITE_SCALE)
      .setDepth(DEPTH.actors);

    this.tweens.add({
      targets: this.miner,
      y: this.miner.y - 2,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const blockX = 254;
    const blockY = FLOOR_Y - 2;

    this.block = this.add
      .image(blockX, blockY, TextureKey.OreBlock)
      .setOrigin(0.5, 1)
      .setScale(SPRITE_SCALE)
      .setDepth(DEPTH.actors)
      .setInteractive({ useHandCursor: true });

    this.block.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.playHit(pointer.worldX, pointer.worldY);
    });

    this.sparks = this.add
      .particles(blockX, blockY - 40, TextureKey.Spark, {
        speed: { min: 35, max: 120 },
        angle: { min: 195, max: 345 },
        gravityY: 320,
        lifespan: { min: 260, max: 520 },
        scale: { start: 1.6, end: 0 },
        tint: [PALETTE.goldLight, PALETTE.gold, PALETTE.paper],
        quantity: 10,
        emitting: false,
      })
      .setDepth(DEPTH.effects);
  }

  private playHit(x: number, y: number): void {
    if (!this.block) {
      return;
    }

    this.sparks?.emitParticleAt(x, y, 10);

    this.tweens.killTweensOf(this.block);
    this.block.setAngle(0).setScale(SPRITE_SCALE);
    this.tweens.add({
      targets: this.block,
      scaleX: SPRITE_SCALE + 0.8,
      scaleY: SPRITE_SCALE - 0.6,
      angle: Phaser.Math.RND.pick([-2, 2]),
      duration: 60,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.block?.setScale(SPRITE_SCALE).setAngle(0);
      },
    });

    const flash = this.add
      .rectangle(x, y, 26, 26, 0xffffff, 0.35)
      .setDepth(DEPTH.effects)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      scale: 1.6,
      duration: 180,
      onComplete: () => flash.destroy(),
    });
  }

  private drawHud(): void {
    const title = this.add
      .text(GAME_WIDTH / 2, 30, 'IDLE PIXEL MINER', {
        fontFamily: '"Courier New", "Consolas", monospace',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#f5c542',
        align: 'center',
        resolution: 2,
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud)
      .setShadow(0, 2, '#000000', 4, true, true);
    title.setLetterSpacing(1);

    const label = this.add
      .text(GAME_WIDTH / 2, 62, 'ЭТАП 1 · КАРКАС ПРОЕКТА', {
        fontFamily: '"Courier New", "Consolas", monospace',
        fontSize: '10px',
        color: '#b9ab9c',
        align: 'center',
        resolution: 2,
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud);

    this.add.graphics().setDepth(DEPTH.hud - 1).fillStyle(PALETTE.ink, 0.88).fillRoundedRect(
      GAME_WIDTH / 2 - label.width / 2 - 8,
      59,
      label.width + 16,
      16,
      3,
    );

    this.drawStatusPanel();
  }

  private drawStatusPanel(): void {
    const panelX = 28;
    const panelY = 676;
    const panelW = GAME_WIDTH - 56;
    const panelH = 82;

    const g = this.add.graphics().setDepth(DEPTH.hud);
    g.fillStyle(0x000000, 0.55).fillRoundedRect(panelX + 2, panelY + 3, panelW, panelH, 8);
    g.fillStyle(PALETTE.rockDeep, 0.96).fillRoundedRect(panelX, panelY, panelW, panelH, 8);
    g.lineStyle(2, PALETTE.rockLight, 1).strokeRoundedRect(panelX, panelY, panelW, panelH, 8);
    g.fillStyle(PALETTE.gold, 1).fillRect(panelX + 10, panelY + 10, 3, 18);

    const lines = [
      'Проект запущен: Phaser 3 + TypeScript + Vite',
      'Добыча и экономика — этапы 3–4',
      'Нажми на блок: проверка отклика',
    ];

    lines.forEach((line, index) => {
      this.add
        .text(panelX + 20, panelY + 10 + index * 19, line, {
          fontFamily: '"Courier New", "Consolas", monospace',
          fontSize: '9px',
          color: index === 0 ? '#f4efe6' : '#8a7f75',
          resolution: 2,
        })
        .setDepth(DEPTH.hud);
    });

    this.add
      .text(GAME_WIDTH / 2, 762, 'v0.1.0 · local build', {
        fontFamily: '"Courier New", "Consolas", monospace',
        fontSize: '8px',
        color: '#5d5568',
        resolution: 2,
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.hud);
  }
}

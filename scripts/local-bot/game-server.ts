import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import type { Logger } from './bot';

export interface GameServerHandle {
  stop(): void;
}

const DEV_SERVER_URL = 'http://localhost:5173';

/** Starts the Vite dev server as a child process, without blocking the bot. */
export function startGameServer(rootDir: string, logger: Logger): GameServerHandle {
  const viteBin = path.join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!existsSync(viteBin)) {
    logger.warn('Vite не найден в node_modules. Выполните npm install — игра не запущена.');
    return { stop: () => undefined };
  }

  const child = spawn(process.execPath, [viteBin, '--host'], {
    cwd: rootDir,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stopped = false;

  pipeLines(child.stdout, (line) => logger.info(`[game] ${line}`));
  pipeLines(child.stderr, (line) => logger.warn(`[game] ${line}`));

  child.on('error', (error) => {
    logger.error(`Не удалось запустить игровой сервер: ${error.message}`);
  });
  child.on('exit', (code) => {
    if (!stopped) {
      logger.warn(`Игровой сервер остановился (код ${code ?? 'null'}). Бот продолжает работу.`);
    }
  });

  logger.info(`Игровой сервер: ${DEV_SERVER_URL}`);
  logger.info('Откройте эту ссылку в браузере для локальной проверки игры.');

  return {
    stop(): void {
      stopped = true;
      child.kill();
    },
  };
}

function pipeLines(
  stream: NodeJS.ReadableStream | null,
  onLine: (line: string) => void,
): void {
  if (!stream) {
    return;
  }

  let buffer = '';
  stream.on('data', (chunk: Buffer | string) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const clean = line.trimEnd();
      if (clean.trim()) {
        onLine(clean);
      }
    }
  });
}

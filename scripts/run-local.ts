import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LocalBot, type Logger } from './local-bot/bot';
import { applyEnvFile, readBotConfig } from './local-bot/config';
import { startGameServer } from './local-bot/game-server';
import { BOT_COMMANDS } from './local-bot/messages';
import { createTelegramApi, TelegramApiError, type TelegramUser } from './local-bot/telegram-api';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const logger: Logger = {
  info: (message) => console.log(message),
  warn: (message) => console.warn(message),
  error: (message) => console.error(message),
};

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function printSetupHelp(): void {
  console.error(
    [
      '',
      'Как получить токен:',
      '  1. Откройте @BotFather в Telegram.',
      '  2. Отправьте /newbot и придумайте имя.',
      '  3. Скопируйте токен вида 123456789:AA...',
      '  4. Вставьте его в .env: TELEGRAM_BOT_TOKEN=ваш_токен',
      '',
      'Файл .env исключён из git. Токен нельзя коммитить или публиковать.',
      'При утечке перевыпустите токен через @BotFather (/revoke).',
      '',
    ].join('\n'),
  );
}

async function main(): Promise<void> {
  const envLoaded = applyEnvFile(path.join(rootDir, '.env'));
  if (envLoaded) {
    logger.info('.env загружен.');
  }

  const configResult = readBotConfig(process.env);
  if (!configResult.ok) {
    logger.error(configResult.error);
    printSetupHelp();
    process.exit(1);
  }

  for (const warning of configResult.warnings) {
    logger.warn(warning);
  }
  const config = configResult.config;

  const api = createTelegramApi(config.token);

  let botUser: TelegramUser;
  try {
    botUser = await api.getMe();
  } catch (error) {
    if (error instanceof TelegramApiError) {
      logger.error(`Telegram отклонил подключение: ${error.description} (HTTP ${error.status}).`);
    } else {
      logger.error(`Не удалось подключиться к Telegram: ${describeError(error)}`);
    }
    logger.error('Проверьте TELEGRAM_BOT_TOKEN и доступ к api.telegram.org.');
    process.exit(1);
  }

  logger.info(`Бот: @${botUser.username ?? '(без username)'} · ${botUser.first_name}`);

  try {
    const webhook = await api.getWebhookInfo();
    if (webhook.url) {
      if (process.argv.includes('--reset-webhook')) {
        await api.deleteWebhook();
        logger.warn('Webhook удалён. Включён локальный long polling.');
      } else {
        logger.error('У бота установлен webhook, поэтому long polling получит ошибку 409.');
        logger.error('Для локального запуска: npm run run -- --reset-webhook');
        process.exit(1);
      }
    }
  } catch (error) {
    logger.warn(`Не удалось проверить webhook: ${describeError(error)}`);
  }

  try {
    await api.setMyCommands(BOT_COMMANDS);
    logger.info('Меню команд бота обновлено.');
  } catch (error) {
    logger.warn(`Не удалось обновить меню команд: ${describeError(error)}`);
  }

  const botOnly = process.argv.includes('--bot-only') || process.argv.includes('--no-game');
  const game = botOnly ? null : startGameServer(rootDir, logger);

  if (botOnly) {
    logger.info('Режим --bot-only: игровой сервер не запускается.');
  }

  if (config.miniAppUrl) {
    logger.info(`Mini App URL: ${config.miniAppUrl}`);
  } else {
    logger.info('MINI_APP_URL не задан: кнопка Mini App отключена (нужен HTTPS-адрес).');
  }

  logger.info('Доступные команды: /start · /help · /paysupport · /id · /ping');

  const controller = new AbortController();
  let stopping = false;

  const shutdown = (signal: string): void => {
    if (stopping) {
      process.exit(130);
    }
    stopping = true;
    logger.info(`Остановка (${signal})…`);
    controller.abort();
    game?.stop();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  const bot = new LocalBot({
    api,
    logger,
    pollTimeoutSeconds: config.pollTimeoutSeconds,
    miniAppUrl: config.miniAppUrl,
    supportUrl: config.supportUrl,
  });

  await bot.run(controller.signal);
  game?.stop();
}

await main();

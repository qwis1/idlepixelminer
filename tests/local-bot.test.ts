import { describe, expect, it } from 'vitest';
import { LocalBot, type LocalBotOptions, type Logger } from '../scripts/local-bot/bot';
import { parseEnvFile, readBotConfig } from '../scripts/local-bot/config';
import { parseCommand } from '../scripts/local-bot/messages';
import type {
  BotCommand,
  GetUpdatesParams,
  SendMessageOptions,
  TelegramApi,
  TelegramUpdate,
  TelegramUser,
  WebhookInfo,
} from '../scripts/local-bot/telegram-api';

const silentLogger: Logger = {
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
};

interface SentMessage {
  readonly chatId: number;
  readonly text: string;
  readonly options?: SendMessageOptions;
}

class FakeApi implements TelegramApi {
  readonly sent: SentMessage[] = [];
  readonly commandBatches: ReadonlyArray<BotCommand>[] = [];
  lastOffset: number | null = null;
  private readonly queue: TelegramUpdate[][] = [];

  queueUpdates(...updates: TelegramUpdate[]): void {
    this.queue.push(updates);
  }

  async getMe(): Promise<TelegramUser> {
    return { id: 1, is_bot: true, first_name: 'Test', username: 'test_bot' };
  }

  async getUpdates(params: GetUpdatesParams): Promise<TelegramUpdate[]> {
    this.lastOffset = params.offset;
    return this.queue.shift() ?? [];
  }

  async sendMessage(chatId: number, text: string, options?: SendMessageOptions): Promise<void> {
    this.sent.push({ chatId, text, options });
  }

  async setMyCommands(commands: readonly BotCommand[]): Promise<void> {
    this.commandBatches.push(commands);
  }

  async getWebhookInfo(): Promise<WebhookInfo> {
    return { url: '' };
  }

  async deleteWebhook(): Promise<void> {
    return undefined;
  }
}

function lastSent(api: FakeApi): SentMessage {
  const message = api.sent.at(-1);
  if (!message) {
    throw new Error('No message was sent');
  }
  return message;
}

function makeUpdate(
  updateId: number,
  text: string,
  chatType: 'private' | 'group' = 'private',
): TelegramUpdate {
  return {
    update_id: updateId,
    message: {
      message_id: updateId,
      date: 1_700_000_000,
      text,
      chat: { id: 42, type: chatType },
      from: { id: 42, is_bot: false, first_name: 'Иван' },
    },
  };
}

function createBot(api: TelegramApi, overrides: Partial<LocalBotOptions> = {}): LocalBot {
  return new LocalBot({
    api,
    logger: silentLogger,
    pollTimeoutSeconds: 5,
    ...overrides,
  });
}

describe('parseCommand', () => {
  it('parses a plain command', () => {
    expect(parseCommand('/start')).toEqual({ name: 'start', args: '' });
  });

  it('strips the bot username and lowercases the command', () => {
    expect(parseCommand('/START@MyBot')).toEqual({ name: 'start', args: '' });
  });

  it('keeps arguments and trims surrounding whitespace', () => {
    expect(parseCommand('  /help  me  ')).toEqual({ name: 'help', args: 'me' });
  });

  it('ignores plain text and malformed commands', () => {
    expect(parseCommand('hello')).toBeNull();
    expect(parseCommand('/')).toBeNull();
    expect(parseCommand('/bad!name')).toBeNull();
  });
});

describe('parseEnvFile', () => {
  it('parses keys, values and comments', () => {
    const parsed = parseEnvFile(
      ['# comment', 'TELEGRAM_BOT_TOKEN=123:abc', 'EMPTY=', 'SPACED = value '].join('\n'),
    );
    expect(parsed.TELEGRAM_BOT_TOKEN).toBe('123:abc');
    expect(parsed.EMPTY).toBe('');
    expect(parsed.SPACED).toBe('value');
  });

  it('strips matching quotes and keeps "=" inside values', () => {
    const parsed = parseEnvFile(
      ['MINI_APP_URL="https://example.com/game?a=1&b=2"', "BOT_SUPPORT_URL='@support'"].join('\n'),
    );
    expect(parsed.MINI_APP_URL).toBe('https://example.com/game?a=1&b=2');
    expect(parsed.BOT_SUPPORT_URL).toBe('@support');
  });

  it('skips malformed lines', () => {
    const parsed = parseEnvFile(['NO_EQUALS', '=value', '1BAD=value'].join('\n'));
    expect(parsed).toEqual({});
  });
});

describe('readBotConfig', () => {
  const validToken = `123456789:${'A'.repeat(35)}`;

  it('requires a token', () => {
    const result = readBotConfig({});
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain('TELEGRAM_BOT_TOKEN');
    }
  });

  it('rejects a malformed token', () => {
    const result = readBotConfig({ TELEGRAM_BOT_TOKEN: 'not-a-token' });
    expect(result.ok).toBe(false);
  });

  it('accepts a valid token and applies defaults', () => {
    const result = readBotConfig({ TELEGRAM_BOT_TOKEN: ` ${validToken} ` });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.config.token).toBe(validToken);
      expect(result.config.pollTimeoutSeconds).toBe(25);
      expect(result.config.miniAppUrl).toBeUndefined();
      expect(result.warnings).toHaveLength(0);
    }
  });

  it('clamps the polling timeout to 5–50 seconds', () => {
    const high = readBotConfig({ TELEGRAM_BOT_TOKEN: validToken, BOT_POLL_TIMEOUT: '999' });
    const low = readBotConfig({ TELEGRAM_BOT_TOKEN: validToken, BOT_POLL_TIMEOUT: '1' });
    expect(high.ok && high.config.pollTimeoutSeconds).toBe(50);
    expect(low.ok && low.config.pollTimeoutSeconds).toBe(5);
  });

  it('drops a non-HTTPS Mini App URL with a warning', () => {
    const result = readBotConfig({
      TELEGRAM_BOT_TOKEN: validToken,
      MINI_APP_URL: 'http://localhost:5173',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.config.miniAppUrl).toBeUndefined();
      expect(result.warnings.join(' ')).toContain('HTTPS');
    }
  });

  it('accepts an HTTPS Mini App URL and support contact', () => {
    const result = readBotConfig({
      TELEGRAM_BOT_TOKEN: validToken,
      MINI_APP_URL: 'https://example.com/game',
      BOT_SUPPORT_URL: ' @support ',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.config.miniAppUrl).toBe('https://example.com/game');
      expect(result.config.supportUrl).toBe('@support');
    }
  });
});

describe('LocalBot', () => {
  it('replies to /start without a Mini App button when no URL is configured', async () => {
    const api = new FakeApi();
    const bot = createBot(api);

    await bot.handleUpdate(makeUpdate(1, '/start'));

    const reply = lastSent(api);
    expect(reply.chatId).toBe(42);
    expect(reply.text).toContain('IDLE PIXEL MINER');
    expect(reply.text).toContain('Иван');
    expect(reply.options?.reply_markup).toBeUndefined();
    expect(bot.nextOffset).toBe(2);
  });

  it('adds a web_app button for a published HTTPS Mini App', async () => {
    const api = new FakeApi();
    const bot = createBot(api, { miniAppUrl: 'https://example.com/game' });

    await bot.handleUpdate(makeUpdate(1, '/start'));

    const button = lastSent(api).options?.reply_markup?.inline_keyboard[0]?.[0];
    expect(button?.web_app?.url).toBe('https://example.com/game');
  });

  it('answers /help, /paysupport, /id and /ping', async () => {
    const api = new FakeApi();
    const bot = createBot(api);

    await bot.handleUpdate(makeUpdate(1, '/help'));
    expect(lastSent(api).text).toContain('/paysupport');

    await bot.handleUpdate(makeUpdate(2, '/paysupport'));
    expect(lastSent(api).text).toContain('Telegram Stars');
    expect(lastSent(api).text).toContain('BOT_SUPPORT_URL');

    await bot.handleUpdate(makeUpdate(3, '/id'));
    expect(lastSent(api).text).toContain('42');

    await bot.handleUpdate(makeUpdate(4, '/ping'));
    expect(lastSent(api).text).toContain('pong');
  });

  it('shows the configured support contact', async () => {
    const api = new FakeApi();
    const bot = createBot(api, { supportUrl: '@support' });

    await bot.handleUpdate(makeUpdate(1, '/paysupport'));

    expect(lastSent(api).text).toContain('@support');
  });

  it('answers unknown commands with the command list', async () => {
    const api = new FakeApi();
    const bot = createBot(api);

    await bot.handleUpdate(makeUpdate(1, '/nope'));

    const reply = lastSent(api);
    expect(reply.text).toContain('/nope');
    expect(reply.text).toContain('/help');
  });

  it('never answers the same update twice', async () => {
    const api = new FakeApi();
    const bot = createBot(api);
    const update = makeUpdate(7, '/start');

    await bot.handleUpdate(update);
    await bot.handleUpdate(update);

    expect(api.sent).toHaveLength(1);
  });

  it('ignores group chats and plain text', async () => {
    const api = new FakeApi();
    const bot = createBot(api);

    await bot.handleUpdate(makeUpdate(1, '/start', 'group'));
    await bot.handleUpdate(makeUpdate(2, 'просто сообщение'));

    expect(api.sent).toHaveLength(0);
    expect(bot.nextOffset).toBe(3);
  });

  it('polls with the current offset and advances it', async () => {
    const api = new FakeApi();
    api.queueUpdates(makeUpdate(10, '/ping'), makeUpdate(11, '/help'));
    const bot = createBot(api);

    const handled = await bot.pollOnce();

    expect(handled).toBe(2);
    expect(api.lastOffset).toBe(0);
    expect(bot.nextOffset).toBe(12);
    expect(api.sent).toHaveLength(2);
  });
});

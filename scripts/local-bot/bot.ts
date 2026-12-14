import {
  buildHelpMessage,
  buildIdMessage,
  buildPaySupportMessage,
  buildPongMessage,
  buildStartMessage,
  buildUnknownCommandMessage,
  parseCommand,
} from './messages';
import type {
  SendMessageOptions,
  TelegramApi,
  TelegramMessage,
  TelegramUpdate,
} from './telegram-api';

export interface Logger {
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
}

export interface LocalBotOptions {
  readonly api: TelegramApi;
  readonly logger: Logger;
  readonly pollTimeoutSeconds: number;
  readonly miniAppUrl?: string;
  readonly supportUrl?: string;
}

const MAX_TRACKED_UPDATES = 500;

/**
 * Long-polling bot. Update ids are tracked so a repeated batch can never
 * produce a duplicate reply, and the offset always moves forward.
 */
export class LocalBot {
  private offset = 0;
  private readonly processed = new Set<number>();
  private backoffMs = 1000;

  constructor(private readonly options: LocalBotOptions) {}

  get nextOffset(): number {
    return this.offset;
  }

  async pollOnce(signal?: AbortSignal): Promise<number> {
    const updates = await this.options.api.getUpdates(
      {
        offset: this.offset,
        timeout: this.options.pollTimeoutSeconds,
        allowed_updates: ['message'],
      },
      signal,
    );

    for (const update of updates) {
      await this.handleUpdate(update);
    }
    return updates.length;
  }

  async handleUpdate(update: TelegramUpdate): Promise<void> {
    this.offset = Math.max(this.offset, update.update_id + 1);

    if (this.processed.has(update.update_id)) {
      return;
    }
    this.processed.add(update.update_id);
    if (this.processed.size > MAX_TRACKED_UPDATES) {
      const oldest = this.processed.values().next().value;
      if (oldest !== undefined) {
        this.processed.delete(oldest);
      }
    }

    const message = update.message;
    if (!message || !message.text || message.chat.type !== 'private') {
      return;
    }

    const command = parseCommand(message.text);
    if (!command) {
      return;
    }

    await this.dispatch(message, command.name);
  }

  async run(signal: AbortSignal): Promise<void> {
    this.options.logger.info('Бот слушает сообщения (long polling). Ctrl+C — остановить.');

    while (!signal.aborted) {
      try {
        await this.pollOnce(signal);
        this.backoffMs = 1000;
      } catch (error) {
        if (signal.aborted) {
          break;
        }
        const reason = error instanceof Error ? error.message : String(error);
        this.options.logger.error(`Ошибка Telegram API: ${reason}`);
        this.options.logger.warn(`Повтор через ${Math.round(this.backoffMs / 1000)} с`);
        await this.waitForRetry(this.backoffMs, signal);
        this.backoffMs = Math.min(this.backoffMs * 2, 30_000);
      }
    }

    this.options.logger.info('Бот остановлен.');
  }

  private async dispatch(message: TelegramMessage, name: string): Promise<void> {
    switch (name) {
      case 'start': {
        const miniAppUrl = this.options.miniAppUrl;
        const options: SendMessageOptions | undefined = miniAppUrl
          ? {
              disable_web_page_preview: true,
              reply_markup: {
                inline_keyboard: [
                  [{ text: '⛏ Открыть шахту', web_app: { url: miniAppUrl } }],
                ],
              },
            }
          : undefined;

        await this.reply(
          message.chat.id,
          buildStartMessage({
            firstName: message.from?.first_name,
            published: Boolean(miniAppUrl),
          }),
          options,
        );
        return;
      }

      case 'help':
        await this.reply(message.chat.id, buildHelpMessage());
        return;

      case 'paysupport':
        await this.reply(message.chat.id, buildPaySupportMessage(this.options.supportUrl));
        return;

      case 'id':
        if (!message.from) {
          await this.reply(message.chat.id, 'Не удалось определить пользователя.');
          return;
        }
        await this.reply(message.chat.id, buildIdMessage(message.from.id, message.chat.id));
        return;

      case 'ping':
        await this.reply(message.chat.id, buildPongMessage());
        return;

      default:
        await this.reply(message.chat.id, buildUnknownCommandMessage(name));
    }
  }

  private async reply(chatId: number, text: string, options?: SendMessageOptions): Promise<void> {
    try {
      await this.options.api.sendMessage(chatId, text, options);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      const reason = error instanceof Error ? error.message : String(error);
      this.options.logger.error(`Не удалось отправить сообщение: ${reason}`);
    }
  }

  /** Abort-aware delay: shutdown must not wait for the full backoff. */
  private waitForRetry(ms: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve) => {
      if (signal.aborted) {
        resolve();
        return;
      }

      const onAbort = (): void => {
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(() => {
        signal.removeEventListener('abort', onAbort);
        resolve();
      }, ms);

      signal.addEventListener('abort', onAbort, { once: true });
    });
  }
}

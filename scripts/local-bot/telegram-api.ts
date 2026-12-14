/**
 * Thin Telegram Bot API client (long polling friendly, no SDK dependency).
 * Errors intentionally never contain the request URL, so the bot token
 * cannot leak into logs or crash reports.
 */

export class TelegramApiError extends Error {
  constructor(
    readonly method: string,
    readonly status: number,
    readonly description: string,
  ) {
    super(`${method}: ${description} (HTTP ${status})`);
    this.name = 'TelegramApiError';
  }
}

export interface TelegramUser {
  readonly id: number;
  readonly is_bot: boolean;
  readonly first_name: string;
  readonly username?: string;
}

export interface TelegramChat {
  readonly id: number;
  readonly type: 'private' | 'group' | 'supergroup' | 'channel';
}

export interface TelegramMessage {
  readonly message_id: number;
  readonly date: number;
  readonly text?: string;
  readonly chat: TelegramChat;
  readonly from?: TelegramUser;
}

export interface TelegramUpdate {
  readonly update_id: number;
  readonly message?: TelegramMessage;
}

export interface InlineKeyboardButton {
  readonly text: string;
  readonly web_app?: { readonly url: string };
}

export interface SendMessageOptions {
  readonly reply_markup?: { readonly inline_keyboard: InlineKeyboardButton[][] };
  readonly disable_web_page_preview?: boolean;
}

export interface BotCommand {
  readonly command: string;
  readonly description: string;
}

export interface WebhookInfo {
  readonly url: string;
  readonly pending_update_count?: number;
}

export interface GetUpdatesParams {
  readonly offset: number;
  readonly timeout: number;
  readonly allowed_updates?: readonly string[];
}

export interface TelegramApi {
  getMe(): Promise<TelegramUser>;
  getUpdates(params: GetUpdatesParams, signal?: AbortSignal): Promise<TelegramUpdate[]>;
  sendMessage(chatId: number, text: string, options?: SendMessageOptions): Promise<void>;
  setMyCommands(commands: readonly BotCommand[]): Promise<void>;
  getWebhookInfo(): Promise<WebhookInfo>;
  deleteWebhook(): Promise<void>;
}

interface TelegramEnvelope<T> {
  readonly ok: boolean;
  readonly result?: T;
  readonly description?: string;
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export function createTelegramApi(token: string, fetchImpl: FetchLike = fetch): TelegramApi {
  const endpoint = (method: string): string => `https://api.telegram.org/bot${token}/${method}`;

  async function call<T>(
    method: string,
    payload: Record<string, unknown> = {},
    signal?: AbortSignal,
  ): Promise<T> {
    let response: Response;
    try {
      response = await fetchImpl(endpoint(method), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
        signal,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw error;
      }
      throw new TelegramApiError(method, 0, 'сеть недоступна');
    }

    let envelope: TelegramEnvelope<T> | null = null;
    try {
      envelope = (await response.json()) as TelegramEnvelope<T>;
    } catch {
      envelope = null;
    }

    if (!response.ok || !envelope?.ok) {
      throw new TelegramApiError(
        method,
        response.status,
        envelope?.description ?? 'неизвестный ответ Telegram',
      );
    }

    return envelope.result as T;
  }

  return {
    getMe: () => call<TelegramUser>('getMe'),

    getUpdates: (params, signal) =>
      call<TelegramUpdate[]>(
        'getUpdates',
        {
          offset: params.offset,
          timeout: params.timeout,
          allowed_updates: params.allowed_updates ?? ['message'],
        },
        signal,
      ),

    sendMessage: async (chatId, text, options) => {
      await call<unknown>('sendMessage', {
        chat_id: chatId,
        text,
        ...(options ? options : {}),
      });
    },

    setMyCommands: async (commands) => {
      await call<unknown>('setMyCommands', {
        commands: commands.map((item) => ({
          command: item.command,
          description: item.description,
        })),
      });
    },

    getWebhookInfo: () => call<WebhookInfo>('getWebhookInfo'),

    deleteWebhook: async () => {
      await call<unknown>('deleteWebhook', { drop_pending_updates: false });
    },
  };
}

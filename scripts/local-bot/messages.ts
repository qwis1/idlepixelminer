/**
 * Pure message/command helpers for the local Telegram bot.
 * No network and no Node APIs here, so Vitest can cover them directly.
 */

export const BOT_COMMANDS = [
  { command: 'start', description: 'Запуск и вход в игру' },
  { command: 'help', description: 'Список команд' },
  { command: 'paysupport', description: 'Поддержка по платежам' },
] as const;

export interface ParsedCommand {
  readonly name: string;
  readonly args: string;
}

/** Parses "/start@MyBot payload" into { name: "start", args: "payload" }. */
export function parseCommand(text: string): ParsedCommand | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith('/')) {
    return null;
  }

  const parts = trimmed.split(/\s+/);
  const head = parts[0];
  if (!head || head.length < 2) {
    return null;
  }

  const name = (head.slice(1).split('@')[0] ?? '').toLowerCase();
  if (!/^[a-z0-9_]{1,32}$/.test(name)) {
    return null;
  }

  return { name, args: parts.slice(1).join(' ') };
}

export interface StartMessageInput {
  readonly firstName?: string;
  /** True when MINI_APP_URL is a valid HTTPS URL. */
  readonly published: boolean;
}

export function buildStartMessage(input: StartMessageInput): string {
  const name = input.firstName?.trim() || 'шахтёр';
  const lines = [
    '⛏ IDLE PIXEL MINER',
    '',
    `Привет, ${name}! Я бот шахты.`,
    'Сейчас готов этап 1: каркас игры. Добыча, улучшения и магазин появятся дальше.',
    '',
  ];

  if (input.published) {
    lines.push('Открой шахту кнопкой ниже.');
  } else {
    lines.push('Mini App ещё не опубликован: задайте MINI_APP_URL с HTTPS-адресом.');
  }

  lines.push('', '/help — все команды');
  return lines.join('\n');
}

export function buildHelpMessage(): string {
  return [
    'Команды бота:',
    '/start — приветствие и вход в игру',
    '/help — этот список',
    '/paysupport — поддержка по платежам',
    '/id — ваш Telegram ID (отладка)',
    '',
    'Платежи Telegram Stars ещё не подключены (этап 8).',
  ].join('\n');
}

export function buildPaySupportMessage(supportUrl?: string): string {
  const lines = [
    'Поддержка по покупкам',
    '',
    'Платежи Telegram Stars ещё не подключены: магазин появится на этапе 8.',
    'Возвраты будут обрабатываться через поддержку и серверную проверку платежа.',
  ];

  if (supportUrl) {
    lines.push('', `Контакт: ${supportUrl}`);
  } else {
    lines.push('', 'Контакт поддержки задаётся переменной BOT_SUPPORT_URL.');
  }

  return lines.join('\n');
}

export function buildIdMessage(userId: number, chatId: number): string {
  return [
    `Telegram user ID: ${userId}`,
    `Chat ID: ${chatId}`,
    '',
    'Это отладочная информация. Авторизация в игре будет выполняться только',
    'по проверенному initData на сервере, а не по этим значениям.',
  ].join('\n');
}

export function buildUnknownCommandMessage(name: string): string {
  return `Команда /${name} не найдена.\n\n${buildHelpMessage()}`;
}

export function buildPongMessage(): string {
  return 'pong 🏓';
}

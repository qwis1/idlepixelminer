import { existsSync, readFileSync } from 'node:fs';

export interface BotConfig {
  readonly token: string;
  readonly miniAppUrl?: string;
  readonly supportUrl?: string;
  readonly pollTimeoutSeconds: number;
}

export type ConfigResult =
  | { readonly ok: true; readonly config: BotConfig; readonly warnings: readonly string[] }
  | { readonly ok: false; readonly error: string };

const TOKEN_PATTERN = /^\d{5,15}:[A-Za-z0-9_-]{30,}$/;

/**
 * Minimal .env parser: KEY=VALUE, # comments, optional single/double quotes.
 * Existing process environment always wins over file values.
 */
export function parseEnvFile(content: string): Record<string, string> {
  const result: Record<string, string> = {};

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const separator = line.indexOf('=');
    if (separator <= 0) {
      continue;
    }

    const key = line.slice(0, separator).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
      continue;
    }

    let value = line.slice(separator + 1).trim();
    const quoted =
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"));
    if (quoted && value.length >= 2) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }

  return result;
}

/** Loads .env values that are not already present in `env`. Returns true if the file exists. */
export function applyEnvFile(filePath: string, env: NodeJS.ProcessEnv = process.env): boolean {
  if (!existsSync(filePath)) {
    return false;
  }

  const values = parseEnvFile(readFileSync(filePath, 'utf8'));
  for (const [key, value] of Object.entries(values)) {
    if (env[key] === undefined) {
      env[key] = value;
    }
  }
  return true;
}

export function readBotConfig(env: NodeJS.ProcessEnv): ConfigResult {
  const token = (env.TELEGRAM_BOT_TOKEN ?? '').trim();
  if (!token) {
    return { ok: false, error: 'TELEGRAM_BOT_TOKEN не задан.' };
  }
  if (!TOKEN_PATTERN.test(token)) {
    return {
      ok: false,
      error: 'TELEGRAM_BOT_TOKEN имеет неверный формат (ожидается 123456789:AA...).',
    };
  }

  const warnings: string[] = [];
  const rawUrl = (env.MINI_APP_URL ?? '').trim();
  let miniAppUrl: string | undefined;
  if (rawUrl) {
    if (/^https:\/\/\S+$/i.test(rawUrl)) {
      miniAppUrl = rawUrl;
    } else {
      warnings.push(
        'MINI_APP_URL должен быть публичным HTTPS-адресом. Кнопка Mini App отключена.',
      );
    }
  }

  const supportUrl = (env.BOT_SUPPORT_URL ?? '').trim() || undefined;

  const parsedTimeout = Number.parseInt(env.BOT_POLL_TIMEOUT ?? '', 10);
  const pollTimeoutSeconds = Number.isFinite(parsedTimeout)
    ? Math.min(50, Math.max(5, parsedTimeout))
    : 25;

  return {
    ok: true,
    config: { token, miniAppUrl, supportUrl, pollTimeoutSeconds },
    warnings,
  };
}

/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Supabase project URL. Public value, safe for the browser. */
  readonly VITE_SUPABASE_URL?: string;
  /** Supabase anon key. Public value, protected by RLS. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
  /** Base URL of the Supabase Edge Functions API. */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface TelegramWebApp {
  readonly initData: string;
  readonly initDataUnsafe: Record<string, unknown>;
  readonly version: string;
  readonly platform: string;
  readonly colorScheme: 'light' | 'dark';
  ready(): void;
  expand(): void;
  close(): void;
  isExpanded: boolean;
  viewportHeight: number;
  viewportStableHeight: number;
  onEvent(event: string, handler: () => void): void;
  offEvent(event: string, handler: () => void): void;
}

interface Window {
  Telegram?: {
    WebApp?: TelegramWebApp;
  };
}

# IDLE PIXEL MINER

Idle mining game для Telegram Mini Apps. Phaser 3 + TypeScript + Vite, без React и тяжёлых зависимостей.

## Требования и дополнения

`PROMPT.md` — единственный источник требований. Основной текст — исходное ТЗ.
Все новые указания пользователя добавляются в конец файла в раздел «Дополнения»
(сквозная нумерация `Д-001`, `Д-002`, …) и имеют приоритет над основным текстом.
Перед началом работы агент обязан прочитать `PROMPT.md` целиком.

## Статус: Этап 1 завершён, добавлен локальный бот

Сейчас работает:

- каркас проекта (Phaser 3.90, TypeScript 5.9, Vite 7, Vitest 4);
- вертикальная сцена 360×780 с FIT-масштабированием под мобильные экраны;
- pixel-perfect рендеринг (`pixelArt`, `roundPixels`, NEAREST-фильтрация);
- процедурные placeholder-спрайты (шахтёр, рудный блок), заменяемые PNG без правок сцены;
- стартовый splash и экран фатальной ошибки;
- безопасные отступы (`env(safe-area-inset-*)`) и запрет скролла/зума;
- локальный Telegram-бот на long polling: `/start`, `/help`, `/paysupport`, `/id`, `/ping`;
- запуск бота и игрового сервера одной командой (`run` / `.\run` / `npm start`);
- тесты форматирования, пиксель-арта, конфига бота и обработки команд.

Ещё не реализовано (следующие этапы): добыча, экономика, улучшения, биомы, коллекция,
задания, Supabase, VIP, оффлайн-прогресс, магазин, Telegram Stars.

## Запуск

```bash
npm install

# cmd.exe из папки проекта — бот + игра одной командой
run

# PowerShell (тот же run.cmd, .ps1 не нужен)
.\run

# то же через npm
npm start

# только бот, без игрового сервера
npm run run -- --bot-only

# только игра
npm run dev          # http://localhost:5173
```

> В PowerShell с политикой `Restricted` команда `npm` может блокироваться (npm.ps1).
> В этом случае используйте `npm.cmd ...` или запускайте `run` / `.\run`.

Проверки:

```bash
npm run typecheck    # tsc --noEmit
npm test             # Vitest
npm run build        # typecheck + production build в dist/
npm run preview      # локальный просмотр production-сборки
```

Сборка полностью статическая (`dist/`), подходит для Cloudflare Pages.

## Локальный бот

1. В Telegram откройте `@BotFather` → `/newbot` → скопируйте токен.
2. Откройте `.env` в корне и заполните `TELEGRAM_BOT_TOKEN=...`.
3. Запустите `run` (cmd) или `.\run` (PowerShell).

При старте бот проверяет токен через `getMe`, обновляет меню команд и начинает long polling.
Если у бота уже установлен webhook, локальный запуск остановится с ошибкой 409 — для сброса
используйте `npm run run -- --reset-webhook`.

Настройки:

| Переменная | Назначение |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | токен из @BotFather, только в `.env` |
| `MINI_APP_URL` | публичный **HTTPS**-адрес игры для кнопки Mini App |
| `BOT_SUPPORT_URL` | контакт поддержки для `/paysupport` (`@username`) |
| `BOT_POLL_TIMEOUT` | таймаут long polling, 5–50 с (по умолчанию 25) |

Токен не печатается в логах, не попадает в клиентский бандл и не хранится в исходниках.
Если токен где-то публиковался — перевыпустите его через `@BotFather` → `/revoke`.

## Переменные окружения

Скопируйте `.env.example` в `.env`. Секреты локального бота и будущего backend хранятся
только в `.env`, фронтенд получает лишь `VITE_*`-переменные (этап 6):

| Переменная | Где используется | Секрет |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | фронтенд, Supabase SDK | нет |
| `VITE_SUPABASE_ANON_KEY` | фронтенд, Supabase SDK (защищён RLS) | нет |
| `VITE_API_BASE_URL` | фронтенд, вызовы Edge Functions | нет |

Серверные секреты задаются только в Supabase (`supabase secrets set`):

| Переменная | Назначение |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | проверка initData, Bot API, платежи |
| `TELEGRAM_WEBHOOK_SECRET` | проверка заголовка webhook |
| `SUPABASE_SERVICE_ROLE_KEY` | доступ к БД из Edge Functions (инжектится Supabase) |

`VITE_*` попадают в клиентский бандл. Токен бота и service role key туда класть нельзя.

## Структура

```
PROMPT.md               мастер-промпт + журнал дополнений
run.cmd                 запуск одной командой (cmd и PowerShell)
index.html              оболочка Mini App + splash
src/main.ts             точка входа
src/game/               Phaser: config, сцены, ассеты
  assets/palette.ts     единая палитра
  assets/pixel-art.ts   placeholder-спрайты (char grid)
  assets/textures.ts    генерация текстур + NEAREST
  scenes/BootScene.ts   подготовка ассетов
  scenes/MineScene.ts   превью главного экрана
src/systems/            чистая логика без Phaser (тестируется Vitest)
src/ui/                 DOM-хелперы оболочки
src/services/           Telegram/API (этап 6)
src/data/               конфиги ресурсов/биомов/улучшений (этапы 3–4)
scripts/run-local.ts    локальный запуск бота + игрового сервера
scripts/local-bot/      .env, Bot API, long polling, команды
tests/                  Vitest
backend/                Supabase migrations + Edge Functions (этап 6)
public/                 PNG-ассеты (этап 9)
```

Правило: `systems/` не импортирует Phaser и DOM — только чистые функции, чтобы экономику
можно было переиспользовать на сервере и покрывать тестами.

## Публикация (черновик)

1. `npm run build`.
2. Cloudflare Pages: build command `npm run build`, output `dist`.
3. В @BotFather: `/newapp` → URL Cloudflare Pages.
4. Backend-переменные — на этапе 6.

## Управление версиями

Приватный репозиторий: `https://github.com/qwis1/idlepixelminer` (ветка `main`).

`.env`, `node_modules`, `dist` исключены через `.gitignore`. В репозиторий попадает только
`.env.example` с пустыми значениями — токен бота и другие секреты в git не хранятся.

```bash
git status
git add -A
git commit -m "feat: ..."
git push origin main
```

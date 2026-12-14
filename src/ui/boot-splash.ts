export const SPLASH_ID = 'boot-splash';
export const FATAL_ERROR_ID = 'fatal-error';

export function hideBootSplash(): void {
  const splash = document.getElementById(SPLASH_ID);
  if (!splash || splash.classList.contains('is-hidden')) {
    return;
  }
  splash.classList.add('is-hidden');
  window.setTimeout(() => splash.remove(), 400);
}

export function showFatalError(message: string): void {
  hideBootSplash();
  const box = document.getElementById(FATAL_ERROR_ID);
  if (!box) {
    return;
  }
  box.textContent = message;
  box.hidden = false;
}

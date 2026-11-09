/** Bridge to the pure-HTML splash screen declared in index.html (stage 1 of bootstrap). */
const SPLASH_ID = 'app-splash-screen';
const STATUS_ID = 'app-splash-status';

export function setSplashStatus(message: string): void {
  const node = document.getElementById(STATUS_ID);
  if (node) node.textContent = message;
}

export function dismissSplash(delayMs = 320): void {
  const splash = document.getElementById(SPLASH_ID);
  if (!splash) return;
  splash.classList.add('splash-hidden');
  window.setTimeout(() => {
    splash.remove();
  }, delayMs);
}

export function hideSplashImmediately(): void {
  document.getElementById(SPLASH_ID)?.remove();
}

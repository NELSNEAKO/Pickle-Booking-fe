// Controls the pickleball splash loader that lives in index.html.

const API_BASE = import.meta.env.VITE_API_URL || '/api';

// On a cold start the server can take up to a minute to wake up. Ping it until it answers,
// so pages (and the sign-in check) only start once it's ready. Returns false after maxMs.
export async function waitForServer(maxMs = 60000) {
  const started = Date.now();
  while (Date.now() - started < maxMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(`${API_BASE}/health`, { signal: controller.signal, cache: 'no-store' });
      if (res.ok) return true;
    } catch {
      /* not up yet */
    } finally {
      clearTimeout(timer);
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  return false;
}

export function hideSplash() {
  (window.__splashTimers || []).forEach(clearTimeout);
  const el = document.getElementById('splash');
  if (!el) return;
  el.classList.add('splash-hide');
  setTimeout(() => el.remove(), 400);
}

export function showSplashError() {
  (window.__splashTimers || []).forEach(clearTimeout);
  window.__showSplashError?.();
}

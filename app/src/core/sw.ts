// Service-worker registration with graceful degradation (offline base cache).
export function registerSW() {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
  const base = import.meta.env.BASE_URL || '/';
  // When an installed worker takes over an old page, refresh exactly once.
  // First installations have no previous controller and must keep the current task.
  const previous = navigator.serviceWorker.controller;
  if (previous) navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (navigator.serviceWorker.controller && navigator.serviceWorker.controller !== previous) location.reload();
  }, {once:true});
  const go = () =>
    navigator.serviceWorker
      .register(`${base}sw.js`, { scope: base })
      .catch(() => { /* offline still works via IDB data cache */ });
  // boot() may reach this AFTER the window 'load' event already fired (it awaits
  // the data fetch first), so a plain load-listener would never run. Register
  // immediately when the document is already complete, otherwise on load.
  if (document.readyState === 'complete') go();
  else window.addEventListener('load', go, { once: true });
}

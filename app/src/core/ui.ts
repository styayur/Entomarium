// Tiny modal + toast helpers (no framework).

let lastFocus: HTMLElement | null = null;
let scrim: HTMLElement | null = null;

export function openModal(content: HTMLElement, opts: { title?: string; wide?: boolean } = {}) {
  closeModal();
  lastFocus = document.activeElement as HTMLElement;
  scrim = document.createElement('div');
  scrim.className = 'modal-scrim';
  const modal = document.createElement('div');
  modal.className = 'modal' + (opts.wide ? ' modal--wide' : '');
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  const head = document.createElement('div');
  head.className = 'modal-head';
  const title = document.createElement('h3');
  title.textContent = opts.title || '';
  head.append(title);
  modal.setAttribute('aria-label', opts.title || 'Details');
  const close = document.createElement('button');
  close.className = 'modal-close'; close.setAttribute('aria-label', 'close'); close.textContent = '✕';
  close.addEventListener('click', closeModal);
  head.appendChild(close);
  const body = document.createElement('div'); body.className = 'modal-body'; body.appendChild(content);
  modal.appendChild(head); modal.appendChild(body);
  scrim.appendChild(modal);
  scrim.addEventListener('click', (e) => { if (e.target === scrim) closeModal(); });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(scrim);
  document.getElementById('app')!.inert = true;
  requestAnimationFrame(() => scrim?.classList.add('open'));
  close.focus();
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') closeModal();
  if (e.key !== 'Tab' || !scrim) return;
  const stops = Array.from(scrim.querySelectorAll<HTMLElement>(
    'a[href],button,input,select,textarea,summary,[tabindex]'))
    .filter(el=>el.tabIndex>=0 && !el.matches(':disabled') && el.getClientRects().length);
  const end = e.shiftKey ? stops[0] : stops.at(-1);
  if (end && (document.activeElement===end || !scrim.contains(document.activeElement))) {
    e.preventDefault();
    (e.shiftKey ? stops.at(-1) : stops[0])?.focus();
  }
}

export function closeModal() {
  if (scrim) {
    const s = scrim; scrim = null;
    document.removeEventListener('keydown', onKey);
    s.classList.remove('open');
    s.inert = true;
    document.getElementById('app')!.inert = false;
    lastFocus?.focus();
    setTimeout(() => s.remove(), 160);
  }
}

export function toast(msg: string) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg; t.setAttribute('role', 'status');
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2200);
}

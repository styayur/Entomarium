// Zoom/pan image viewer (spec 7.2). Real frame only — no fabricated anatomy
// overlays. Lazy-loads the full-res WebP over the thumbnail.

import type { Media } from '../core/types';

export interface ViewerOpts { showFull?: boolean; }

export function createImageViewer(media: Media, opts: ViewerOpts = {}): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'viewer';
  const img = document.createElement('img');
  img.alt = `${media.species} — ${media.order}`;
  img.decoding = 'async';
  img.loading = 'lazy';
  img.src = assetUrl(media.files.thumb_webp);
  const stage = document.createElement('div');
  stage.className = 'viewer-stage';
  stage.appendChild(img);
  wrap.appendChild(stage);

  const bar = document.createElement('div');
  bar.className = 'viewer-bar';
  bar.innerHTML = `
    <button class="vbtn" data-a="in" aria-label="zoom in">+</button>
    <button class="vbtn" data-a="out" aria-label="zoom out">−</button>
    <button class="vbtn" data-a="reset" aria-label="reset">⤾</button>
    <button class="vbtn vbtn--full" data-a="full">${opts.showFull ? '原图 Full' : '高清 HD'}</button>
    <span class="vhint">${media.image.width}×${media.image.height}</span>`;
  wrap.appendChild(bar);

  let scale = 1, tx = 0, ty = 0;
  const apply = () => { img.style.transform = `translate(${tx}px,${ty}px) scale(${scale})`; };
  const clamp = () => { scale = Math.min(6, Math.max(1, scale)); if (scale === 1) { tx = 0; ty = 0; } };

  bar.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).dataset.a;
    if (a === 'in') { scale *= 1.4; } else if (a === 'out') { scale /= 1.4; }
    else if (a === 'reset') { scale = 1; tx = 0; ty = 0; }
    else if (a === 'full') { img.src = assetUrl(media.files.full_webp); }
    clamp(); apply();
  });

  let dragging = false, lx = 0, ly = 0;
  stage.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => {
    if (!dragging || scale <= 1) return;
    tx += e.clientX - lx; ty += e.clientY - ly; lx = e.clientX; ly = e.clientY; apply();
  });
  stage.addEventListener('pointerup', () => { dragging = false; });
  stage.addEventListener('wheel', (e) => { e.preventDefault(); scale *= e.deltaY < 0 ? 1.15 : 0.87; clamp(); apply(); }, { passive: false });
  stage.addEventListener('dblclick', () => { scale = scale > 1 ? 1 : 2.2; tx = 0; ty = 0; apply(); });

  return wrap;
}

export function assetUrl(rel: string): string {
  const base = import.meta.env.BASE_URL || '/';
  return base + rel.replace(/^\//, '');
}

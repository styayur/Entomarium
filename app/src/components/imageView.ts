import type { Media } from '../core/types';
import { getDataset } from '../core/store';
import { t, getMode } from '../core/i18n';
import '../styles/workbench.css';

export interface ViewerMark {
  label: string;
  x: number;
  y: number;
  r: number;
}
export interface ViewerOpts {
  showFull?: boolean;
  marks?: ViewerMark[];
  onInspect?: (index: number) => void;
}

const label = (zh: string, en: string) => t({ 'zh-CN': zh, en });
const clamp = (v: number, bound: number) => Math.max(-bound, Math.min(bound, v));

/** The image and annotation centres use one object-fit:contain transform.
 * Mark coordinates always refer to the original, uncropped photo. */
export function createImageViewer(media: Media, opts: ViewerOpts = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'viewer lens';
  const stage = document.createElement('div');
  stage.className = 'viewer-stage';
  stage.tabIndex = 0;
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', label('加减键缩放，方向键平移，0 复位', 'Zoom with + or −, pan with arrows, reset with 0'));
  const img = document.createElement('img');
  img.alt = media.species ? `${media.species} — ${media.order}` : `${media.order} #${media.source_record_id}`;
  img.draggable = false;
  img.decoding = 'async';
  stage.append(img);
  const bar = document.createElement('div');
  bar.className = 'viewer-bar';
  const status = document.createElement('span');
  status.className = 'lens-status';
  status.setAttribute('role', 'status');
  wrap.append(stage, bar, status);
  const review=getDataset().taxonomy.imageObservations?.[media.media_id];
  if(review?.note){
    const caption=document.createElement('p');
    caption.className='caveat';
    caption.textContent=getMode()==='en'&&review.note_en?review.note_en:review.note;
    wrap.append(caption);
  }

  function control(action: string, text: string, name: string, run: () => void) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'vbtn';
    b.dataset.a = action;
    b.textContent = text;
    b.title = name;
    b.setAttribute('aria-label', name);
    b.addEventListener('click', run);
    bar.append(b);
    return b;
  }
  control('out', '−', label('缩小', 'Zoom out'), () => zoom(1 / 1.4));
  const level = document.createElement('output');
  level.className = 'lens-level';
  level.setAttribute('aria-label', label('倍率', 'Zoom'));
  bar.append(level);
  control('in', '+', label('放大', 'Zoom in'), () => zoom(1.4));
  control('reset', '↺', label('复位', 'Reset'), reset);
  const hd = control('full', 'HD', label('载入高清图', 'Load high resolution'), requestFull);
  hd.setAttribute('aria-pressed', 'false');

  const marks = opts.marks ?? [];
  let visible = true, active = -1;
  const pins = marks.map((point, i) => {
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'lens-pin';
    pin.title = point.label;
    pin.setAttribute('aria-label', `${i + 1} · ${point.label}`);
    pin.dataset.number = String(i + 1);
    pin.hidden = true;
    pin.addEventListener('click', () => focusMark(i));
    stage.append(pin);
    return pin;
  });
  const toggle = marks.length ? control('marks', label('标注', 'Marks'), label('显示标注', 'Show marks'), () => {
    visible = !visible;
    apply();
  }) : undefined;

  let scale = 1, tx = 0, ty = 0;
  const thumb = assetUrl(media.files.thumb_webp);
  const full = assetUrl(media.files.full_webp);
  let loading = false;
  function requestFull() {
    if (loading || img.getAttribute('src') === full) return;
    loading = true;
    status.textContent = label('正在载入高清图…', 'Loading high resolution…');
    // Preserve the existing frame when a high-resolution file is not cached offline.
    const next = new Image();
    next.onload = () => {
      loading = false;
      img.src = full;
      hd.setAttribute('aria-pressed', 'true');
      status.textContent = '';
    };
    next.onerror = () => {
      loading = false;
      status.textContent = label('高清图暂不可用，可按 HD 重试。', 'High resolution unavailable. Press HD to retry.');
    };
    next.src = full;
  }
  img.onload = () => {
    hd.title = `${img.naturalWidth} × ${img.naturalHeight} px`;
    hd.setAttribute('aria-pressed', String(img.getAttribute('src') === full));
    apply();
  };
  img.onerror = () => {
    status.textContent = label('影像暂不可用，可按 HD 重试。', 'Image unavailable. Press HD to retry.');
    pins.forEach(pin => { pin.hidden = true; });
    if (img.getAttribute('src') === full) {
      img.src = thumb;
      status.textContent = label('高清图暂不可用，可按 HD 重试。', 'High resolution unavailable. Press HD to retry.');
    }
  };
  // On a narrow display spend bandwidth on high resolution only on request or zoom.
  img.src = opts.showFull && matchMedia('(min-width: 600px)').matches ? full : thumb;

  function geometry() {
    const w = stage.clientWidth, h = stage.clientHeight;
    const iw = img.naturalWidth || media.image.width, ih = img.naturalHeight || media.image.height;
    const fit = Math.min(w / iw, h / ih);
    return { w, h, width: fit * iw * scale, height: fit * ih * scale };
  }
  let previousWidth = 0, previousHeight = 0;
  function apply() {
    const { w, h, width, height } = geometry();
    if (previousWidth && previousHeight) {
      tx *= width / scale / previousWidth;
      ty *= height / scale / previousHeight;
    }
    previousWidth = width / scale;
    previousHeight = height / scale;
    tx = clamp(tx, Math.max(0, (width - w) / 2));
    ty = clamp(ty, Math.max(0, (height - h) / 2));
    img.style.transform = `translate(${tx}px,${ty}px) scale(${scale})`;
    stage.dataset.zoomed = String(scale > 1);
    level.value = `${Math.round(scale * 100)}%`;
    toggle?.setAttribute('aria-pressed', String(visible));
    pins.forEach((pin, i) => {
      const { x, y, r } = marks[i];
      const px = w / 2 + tx + (x - 0.5) * width;
      const py = h / 2 + ty + (y - 0.5) * height;
      // Don't leave keyboard targets outside the clipped viewport.
      pin.hidden = !visible || !img.naturalWidth || px < 0 || px > w || py < 0 || py > h;
      pin.style.left = px + 'px';
      pin.style.top = py + 'px';
      const radius = Math.min(width, height) * r;
      pin.style.setProperty('--ring', 2 * radius + 'px');
      pin.classList.toggle('lens-low', py < radius + 25);
      pin.setAttribute('aria-pressed', String(i === active));
    });
  }
  function focusMark(index: number) {
    const point = marks[index];
    if (!point) return;
    visible = true;
    active = index;
    scale = Math.max(2, Math.min(5, 0.22 / point.r));
    const { width, height } = geometry();
    tx = (0.5 - point.x) * width;
    ty = (0.5 - point.y) * height;
    requestFull();
    apply();
    opts.onInspect?.(index);
  }
  function reset() {
    scale = 1;
    tx = ty = 0;
    apply();
  }
  // Anchor zoom at the pointer or the midpoint of a pinch, in stage-centred pixels.
  function zoom(factor: number, x = 0, y = 0) {
    const next = Math.max(1, Math.min(6, scale * factor));
    tx = x + (tx - x) * (next / scale);
    ty = y + (ty - y) * (next / scale);
    scale = next;
    if (scale > 1) requestFull();
    apply();
  }
  stage.addEventListener('keydown', e => {
    if (e.target !== stage || e.altKey || e.ctrlKey || e.metaKey) return;
    switch (e.key) {
      case '+': case '=': zoom(1.4); break;
      case '-': zoom(1 / 1.4); break;
      case '0': reset(); break;
      case 'ArrowLeft': tx += 36; break;
      case 'ArrowRight': tx -= 36; break;
      case 'ArrowUp': ty += 36; break;
      case 'ArrowDown': ty -= 36; break;
      default: return;
    }
    e.preventDefault();
    apply();
  });

  const pointers = new Map<number, { x: number; y: number }>();
  function point(e: MouseEvent) {
    const rect = stage.getBoundingClientRect();
    return { x: e.clientX - rect.left - rect.width / 2, y: e.clientY - rect.top - rect.height / 2 };
  }
  function gesture() {
    const [a, b = a] = pointers.values();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.hypot(a.x - b.x, a.y - b.y) };
  }
  stage.addEventListener('pointerdown', e => {
    if (e.button || e.target !== stage || pointers.size >= 2) return;
    pointers.set(e.pointerId, point(e));
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    const prev = gesture();
    pointers.set(e.pointerId, point(e));
    const next = gesture();
    tx += next.x - prev.x;
    ty += next.y - prev.y;
    if (prev.span && next.span) zoom(next.span / prev.span, next.x, next.y);
    else apply();
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    stage.addEventListener(event, e => pointers.delete(e.pointerId));
  }
  stage.addEventListener('wheel', e => {
    if (!e.deltaY || (scale === 1 && e.deltaY > 0 && !e.ctrlKey)) return;
    e.preventDefault();
    const { x, y } = point(e);
    zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, x, y);
  }, { passive: false });
  stage.addEventListener('dblclick', e => {
    if (e.target !== stage) return;
    const { x, y } = point(e);
    if (scale === 1) zoom(2.2, x, y);
    else reset();
  });
  new ResizeObserver(apply).observe(stage);
  apply();
  return Object.assign(wrap, { focusMark });
}

export function assetUrl(rel: string): string {
  const base = import.meta.env.BASE_URL || '/';
  return base + rel.replace(/^\//, '');
}

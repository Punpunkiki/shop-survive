import { play, unlockAudio } from './sound';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let layer: HTMLDivElement | null = null;

/** ชั้นบนสุดเหนือ dialog สำหรับเศษพิกเซล */
function topLayer() {
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'fx-layer';
    layer.setAttribute('aria-hidden', 'true');
    if ('showPopover' in layer) layer.popover = 'manual';
    document.body.append(layer);
  }
  if ('showPopover' in layer) { if (layer.matches(':popover-open')) layer.hidePopover(); layer.showPopover(); }
  return layer;
}

export function burst(x: number, y: number, { color = '#ccff00', count = 8, spread = 46 } = {}) {
  if (calm()) return;
  const host = topLayer();
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i');
    const size = 4 + Math.random() * 6;
    p.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${color}`;
    host.append(p);
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.6;
    const r = spread * (0.6 + Math.random() * 0.7);
    p.animate(
      [{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px) scale(.2)`, opacity: 0 }],
      { duration: 380 + spread * 2, easing: 'cubic-bezier(.1,.7,.3,1)' },
    ).finished.finally(() => p.remove());
  }
}

export function burstAt(el: Element | null, opts?: Parameters<typeof burst>[2]) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, opts);
}

/** จอสั่น + แฟลชแดง ตอนโดนโกง */
export function scamHit() {
  navigator.vibrate?.([60, 40, 140]);
  if (calm()) return;
  document.getElementById('root')?.animate(
    [0, -10, 9, -7, 6, -3, 0].map((x, i) => ({ transform: `translate(${x}px, ${i % 2 ? 3 : -2}px)` })), { duration: 420 });
  const flash = document.createElement('b');
  topLayer().append(flash);
  flash.animate([{ opacity: 0.55 }, { opacity: 0 }], { duration: 450, easing: 'ease-out' }).finished.finally(() => flash.remove());
}

/** ทุกปุ่มในเกมเด้ง มีเสียง และมีเศษพิกเซล โดยไม่ต้องใส่ทีละปุ่ม ใช้ data-quiet เพื่อปิดเสียงกด */
export function installPressFx() {
  document.addEventListener('click', (e) => {
    unlockAudio();
    const el = (e.target as Element).closest?.('button, a.btn');
    if (!el) return;
    if (!el.hasAttribute('data-quiet')) play('tap');
    if (calm()) return;
    const wide = el.getBoundingClientRect().height > 100;
    el.animate(
      wide ? [{ transform: 'scale(1)' }, { transform: 'scale(.985)' }, { transform: 'scale(1)' }]
        : [{ transform: 'scale(1)' }, { transform: 'scale(.93)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }],
      { duration: 240, easing: 'ease-out' });
    // กดด้วยคีย์บอร์ดจะไม่มีพิกัด จึงใช้กลางปุ่ม
    if (e.detail === 0) burstAt(el); else burst(e.clientX, e.clientY);
  }, true);
}

/* 끌어 옮기기: 나눔판(js/board.js)의 카드와 칸이 함께 쓴다
   마우스는 조금 움직이면 바로 들리고, 손가락은 잠깐 누르고 있으면 들린다(그냥 밀면 화면이 넘어간다).
   손잡이(now)는 손가락으로도 바로 들린다. Esc 를 누르면 제자리로 돌아간다. */
(() => {
  const UI = window.UI, calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* host 안에서 누르기를 지켜본다
     pick(e)        → { node, now, … } 를 주면 들 수 있는 것, 없으면 그냥 둔다
     lift(w, x, y)  → 들었다   move(w, x, y) → 드는 동안 화면이 그려질 때마다   drop(w, ok) → 놓았다(ok 가 false 면 그만둠) */
  UI.grab = (host, { pick, lift, move, drop }) => {
    let g = null, raf = 0;
    const loop = () => { if (!g?.up) return; move(g.w, g.x, g.y); raf = requestAnimationFrame(loop); };
    const raise = () => { clearTimeout(g.t); g.up = true; getSelection()?.removeAllRanges(); try { host.setPointerCapture(g.id); } catch { /* 이미 뗀 손가락 */ } if (g.touch) navigator.vibrate?.(12); lift(g.w, g.x0, g.y0); loop(); };
    const end = ok => { if (!g) return; const { up, w, t } = g; clearTimeout(t); cancelAnimationFrame(raf); if (up) { try { host.releasePointerCapture(g.id); } catch { /* 이미 놓임 */ } if (ok) move(w, g.x, g.y); } g = null; if (!up) return; document.addEventListener('click', mute, true); setTimeout(() => document.removeEventListener('click', mute, true), 60); drop(w, ok); };
    const mute = e => { e.stopPropagation(); e.preventDefault(); };                 /* 끌고 놓은 자리의 단추가 눌리지 않게 */
    const on = {
      pointerdown: e => { if (g || e.button || !host.contains(e.target)) return; const w = pick(e); if (!w) return; const touch = e.pointerType === 'touch'; g = { id: e.pointerId, w, touch, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, up: false }; if (touch && !w.now) g.t = setTimeout(raise, 260); },
      pointermove: e => { if (!g || e.pointerId !== g.id) return; g.x = e.clientX; g.y = e.clientY; if (g.up) return; const d = Math.hypot(g.x - g.x0, g.y - g.y0); if (g.touch && !g.w.now) { if (d > 10) end(false); } else if (d > 6) raise(); },
      pointerup: e => { if (g && e.pointerId === g.id) { g.x = e.clientX; g.y = e.clientY; end(true); } },
      pointercancel: e => { if (g && e.pointerId === g.id) end(false); },
      touchmove: e => { if (g?.up && e.cancelable) e.preventDefault(); },
      contextmenu: e => { if (g?.touch) e.preventDefault(); },
      dragstart: e => { if (g) e.preventDefault(); },
      selectstart: e => { if (g?.up) e.preventDefault(); },
      keydown: e => { if (g?.up && e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); end(false); } }
    };
    for (const [k, f] of Object.entries(on)) document.addEventListener(k, f, { capture: true, passive: false });
    return { get up() { return !!g?.up; }, stop: () => { end(false); for (const [k, f] of Object.entries(on)) document.removeEventListener(k, f, { capture: true }); } };
  };

  /* 자리가 바뀐 것들을 옛 자리에서 새 자리로 미끄러지게 한다 */
  const run = new WeakMap();
  UI.flip = (nodes, change) => {
    if (calm.matches) return change(); const old = nodes.map(n => n.getBoundingClientRect()); change();
    nodes.forEach((n, i) => { run.get(n)?.cancel(); const r = n.getBoundingClientRect(), dx = old[i].left - r.left, dy = old[i].top - r.top; if (!n.isConnected || !(Math.abs(dx) + Math.abs(dy) > 1)) return; run.set(n, n.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 170, easing: 'cubic-bezier(.2,.8,.3,1)' })); });
  };
  UI.glide = (n, to, ms = 160) => calm.matches ? Promise.resolve() : n.animate([{ transform: getComputedStyle(n).transform }, { transform: to }], { duration: ms, easing: 'cubic-bezier(.2,.8,.3,1)' }).finished.catch(() => {});
  /* 가장자리에 가까울수록 빨리 넘긴다. a, b 는 양 끝, v 는 지금 자리 */
  UI.edge = (v, a, b, zone = 70) => v < a + zone ? -Math.min(1, (a + zone - v) / zone) * 16 : v > b - zone ? Math.min(1, (v - b + zone) / zone) * 16 : 0;
})();

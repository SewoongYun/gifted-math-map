/* 문서 미리 보기: PDF 와 한글(hwp · hwpx)을 그림으로 그린다. 나눔판(js/board.js)이 쓴다.
   파일은 이 기기 안에서만 풀어 그린다. 다른 곳으로 보내지 않는다.
   그리는 도구는 파일을 올리거나 크게 열 때 처음 한 번만 받는다(PDF 약 0.6MB, 한글 약 9MB).
     PDF  — pdf.js (Mozilla, Apache-2.0)
     한글 — rhwp (Edward Kim, MIT) */
(() => {
  const UI = window.UI, { el, $ } = UI.kit, CDN = 'https://cdn.jsdelivr.net/npm/', PDF = CDN + 'pdfjs-dist@6.5.438/', HWP = CDN + '@rhwp/core@0.9.3/';
  const nap = ms => new Promise(r => setTimeout(r, ms)), once = f => { let p = null; return () => p ||= f().catch(e => { p = null; throw e; }); };
  const pdf = once(async () => { const m = await import(PDF + 'legacy/build/pdf.min.mjs'); m.GlobalWorkerOptions.workerSrc = PDF + 'legacy/build/pdf.worker.min.mjs'; return m; });
  const hwp = once(async () => {
    let c = null, was = ''; globalThis.measureTextWidth = (font, t) => { c ||= document.createElement('canvas').getContext('2d'); if (font !== was) c.font = was = font; return c.measureText(t).width; };   /* rhwp 가 글자 폭을 물어볼 때 쓴다 */
    const m = await import(HWP + 'rhwp.min.js'); await m.default({ module_or_path: HWP + 'rhwp_bg.wasm' }); return m;
  });
  const P = UI.peek = { can: ext => /^(pdf|hwpx?)$/.test(ext) };

  /* 열기: { n 쪽수, size(i) → [너비, 높이], draw(i, canvas, 배율), close } */
  P.open = async (bytes, ext) => {
    if (ext === 'pdf') {
      const m = await pdf(), task = m.getDocument({ data: bytes.slice(), cMapUrl: PDF + 'cmaps/', cMapPacked: true, standardFontDataUrl: PDF + 'standard_fonts/', wasmUrl: PDF + 'wasm/' }); let d; try { d = await task.promise; } catch (e) { task.destroy(); throw e; }
      return { n: d.numPages, size: async i => { const v = (await d.getPage(i + 1)).getViewport({ scale: 1 }); return [v.width, v.height]; }, close: () => task.destroy(),
        draw: async (i, canvas, k) => { const p = await d.getPage(i + 1), v = p.getViewport({ scale: k }); canvas.width = Math.round(v.width); canvas.height = Math.round(v.height); await p.render({ canvas, viewport: v }).promise; } };
    }
    const m = await hwp(), d = new m.HwpDocument(bytes); let dead = false;
    return { n: d.pageCount(), size: async i => { const s = JSON.parse(d.getPageInfo(i)); return [s.width, s.height]; }, close: () => { if (!dead) { dead = true; d.free(); } },
      draw: async (i, canvas, k) => { if (dead) return; d.renderPageToCanvas(i, canvas, k); await nap(150); if (!dead) d.renderPageToCanvas(i, canvas, k); } };      /* 늦게 풀리는 그림이 있어 한 번 더 그린다 */
  };

  /* 카드에 보일 첫 쪽. 시트에 담을 수 있게 작게 만든다. 아주 긴 쪽은 A4 비율까지만 담는다 */
  P.thumb = async (bytes, ext) => {
    const d = await P.open(bytes, ext); try {
      const [w] = await d.size(0), a = document.createElement('canvas'), b = document.createElement('canvas'); await d.draw(0, a, 1200 / w);
      for (const [W, q] of [[640, .72], [600, .6], [520, .55], [420, .5], [320, .45]]) { b.width = W; b.height = Math.round(Math.min(W * a.height / a.width, W * 1.43)); const x = b.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, b.width, b.height); x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, W, W * a.height / a.width); const s = b.toDataURL('image/jpeg', q).split(',')[1]; if (s.length < 88000) return s; }
      return '';
    } finally { d.close(); }
  };

  /* 크게 보기: 쪽을 세로로 늘어놓고, 화면 가까이 온 쪽만 그린다. 멀어진 쪽은 비워 휴대폰이 버겁지 않게 한다 */
  P.view = async (host, bytes, ext, bar, gone) => {
    const d = await P.open(bytes, ext); if (gone()) { d.close(); return () => {}; }
    let zoom = 1, over = false, chain = Promise.resolve(), tm = 0; const near = new Set(), first = await d.size(0), pages = Array.from({ length: d.n }, (_, i) => { const n = el('div', 'pg'); n.dataset.i = i; n.style.aspectRatio = first[0] / first[1]; n.setAttribute('role', 'img'); n.setAttribute('aria-label', `${i + 1}쪽`); return n; });
    host.replaceChildren(...pages); host.classList.add('pages'); host.tabIndex = 0;
    const tool = el('span', 'zoom', '<button type="button" class="btn sm" aria-label="작게">－</button><em></em><button type="button" class="btn sm" aria-label="크게">＋</button>'), [out, now, inn] = tool.children; bar.insertBefore(tool, bar.children[1]);
    const wide = () => { host.style.setProperty('--pw', Math.round(Math.min(host.clientWidth - 20, 900) * zoom) + 'px'); };
    const paint = n => { chain = chain.then(async () => {
      if (over || !near.has(n)) return; const i = +n.dataset.i, [w, h] = await d.size(i); n.style.aspectRatio = w / h; const px = Math.min(n.clientWidth * Math.min(devicePixelRatio || 1, 2.5), 3000, Math.sqrt(12e6 * w / h)); if (n.px === px) return; const c = document.createElement('canvas'); await d.draw(i, c, px / w); if (over || !near.has(n)) return; n.px = px; n.replaceChildren(c);
    }).catch(() => { if (!over) n.textContent = '이 쪽은 그리지 못했어요.'; }); };
    const io = new IntersectionObserver(es => es.forEach(e => { const n = e.target; if (e.isIntersecting) { near.add(n); paint(n); } else { near.delete(n); n.px = 0; n.replaceChildren(); } }), { root: host, rootMargin: '700px 200px' });
    const where = () => { const y = host.scrollTop + host.clientHeight / 3; let k = 0; pages.forEach((n, i) => { if (n.offsetTop - host.offsetTop <= y) k = i; }); now.textContent = `${k + 1} / ${d.n}쪽`; };
    const set = z => { const at = (host.scrollTop + host.clientHeight / 2) / host.scrollHeight; zoom = Math.min(3, Math.max(.5, z)); wide(); host.scrollTop = at * host.scrollHeight - host.clientHeight / 2; host.scrollLeft = (host.scrollWidth - host.clientWidth) / 2; out.disabled = zoom <= .5; inn.disabled = zoom >= 3; clearTimeout(tm); tm = setTimeout(() => near.forEach(paint), 160); where(); };
    out.onclick = () => set(zoom / 1.25); inn.onclick = () => set(zoom * 1.25); host.onscroll = where; const onSize = () => set(zoom); addEventListener('resize', onSize);
    wide(); where(); pages.forEach(n => io.observe(n));
    return () => { over = true; io.disconnect(); clearTimeout(tm); removeEventListener('resize', onSize); chain.then(() => d.close()); };
  };
})();

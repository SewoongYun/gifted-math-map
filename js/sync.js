/* 구글 시트로 기록 보내기
   data/world.js 의 sheet.url 이 비어 있으면 아무것도 보내지 않는다(이 기기에만 저장).
   주소가 있고 sheet.log 가 true 면: 방문·펼친 책·푼 자물쇠·수첩·소감을 차례로 쌓아 두었다가 보낸다. 못 보낸 것은 남겨 두고 다시 보낸다. */
(() => {
  const cfg = (window.WORLD && window.WORLD.sheet) || {}, QK = 'gifted-map:queue';
  let q = []; try { q = JSON.parse(localStorage.getItem(QK)) || []; } catch { q = []; }
  const keep = () => { try { localStorage.setItem(QK, JSON.stringify(q.slice(-400))); } catch { /* 저장 못 해도 계속 */ } };
  /* 기기 번호: 뜻 없는 글자. 같은 기기의 글을 알아보고, 자기가 쓴 글만 지울 수 있게 하는 데만 쓴다 */
  const DK = 'gifted-map:dev', rnd = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => (b % 36).toString(36)).join(''); let dev = ''; try { dev = localStorage.getItem(DK) || ''; if (!dev) localStorage.setItem(DK, dev = rnd()); } catch { dev ||= rnd(); }
  const linked = /^https:\/\/script\.google\.com\//.test(cfg.url || '');
  const S = window.SYNC = { dev, linked, on: linked && cfg.log === true, last: 0, fail: false, who: null, stats: null, onchange: null };
  const ready = () => S.on && S.who && S.who.nick;
  let timer = 0, busy = false; const waiting = new Map();
  const later = ms => { clearTimeout(timer); timer = setTimeout(S.flush, ms); };
  const body = batch => JSON.stringify({ key: cfg.key || '', who: S.who, stats: S.stats ? S.stats() : null, events: batch });

  S.log = (kind, o = {}) => { if (!ready()) return; q.push({ t: new Date().toISOString(), kind, ...o }); keep(); later(900); if (S.onchange) S.onchange(); };
  /* 글은 한 글자마다 보내지 않고, 손을 멈춘 뒤 마지막 것만 보낸다 */
  S.text = (kind, o) => { if (!ready()) return; const k = [kind, o.place, o.book, o.field].join('|'), old = waiting.get(k); if (old) clearTimeout(old.id); waiting.set(k, { kind, o, id: setTimeout(() => { waiting.delete(k); S.log(kind, o); }, 2500) }); };
  const settle = () => { for (const w of waiting.values()) { clearTimeout(w.id); q.push({ t: new Date().toISOString(), kind: w.kind, ...w.o }); } waiting.clear(); keep(); };
  S.pending = () => q.length + waiting.size;
  S.flush = async () => {
    if (!ready() || busy || !q.length) return; busy = true; const batch = q.slice(0, 40), opt = { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body(batch) };
    try {
      let ok = false;
      try { const r = await fetch(cfg.url, opt); ok = r.ok && (await r.json()).ok === true; if (!ok) throw new Error('거절'); }
      catch (e) { if (e.message === '거절') throw e; await fetch(cfg.url, { ...opt, mode: 'no-cors' }); ok = true; }   /* 답을 읽을 수 없는 환경에서는 보내기만 한다 */
      q = q.slice(batch.length); keep(); S.last = Date.now(); S.fail = false;
    } catch { S.fail = true; }
    busy = false; if (S.onchange) S.onchange(); if (q.length) later(S.fail ? 20000 : 600);
  };
  S.now = () => { settle(); return S.flush(); };
  addEventListener('online', () => later(500));
  addEventListener('pagehide', () => { if (!ready()) return; settle(); if (q.length && navigator.sendBeacon) { const batch = q.slice(0, 40); if (navigator.sendBeacon(cfg.url, body(batch))) { q = q.slice(batch.length); keep(); } } });
  if (q.length) later(4000);
})();

/* 그림 파일 입히기: img/ 의 그림(제미나이로 그려 tools/slice.mjs 로 오려 낸 것)이 있으면
   건물·나무·소품·책 표지·책 받침대를 그 그림으로 바꾼다. 그림이 없거나 못 읽으면 원래 도트 그림을 그대로 쓴다.
   ASSETS.ready 가 끝난 뒤에 섬을 짓는다(game.js).
   그림은 두 배 크기로 오려 두고 k = .5 를 붙인다: 땅 위에서는 원래 크기로 서고, 화면을 키워도 덜 깨진다.
   그래서 ax · ay · w · h · depth 는 모두 땅의 단위(그림 칸 × k)로 적는다. */
(() => {
  const A = ART.A, B = ART.B;
  const NAMES = [
    'b-truss', 'b-temple', 'b-clinic', 'b-market', 'b-barn', 'b-harbor', 'b-works', 'b-hq', 'b-archive', 'b-light', 'b-cave',
    't-round', 't-fruit', 't-pine', 't-pine2', 't-autumn',
    'n-bush', 'n-bush2', 'n-flowers', 'n-rock', 'n-rock2', 'n-rock3', 'n-crystal', 'n-reed', 'n-stump', 'n-mush', 'n-grass',
    'p-lamp', 'p-sign', 'p-barrel', 'p-crates', 'p-well', 'p-bench', 'p-fence', 'p-pot', 'p-sailboat', 'p-rowboat', 'p-post', 'p-fire', 'p-cart', 'p-flag',
    'c-story', 'c-lab', 'c-lock', 'c-note', 'c-guide', 'l-story', 'l-lab', 'l-lock', 'l-note', 'l-guide',
    'j-hero', 'j-warrior', 'j-sword', 'j-mage', 'j-archer', 'j-bard', 'x-hero', 'x-warrior', 'x-sword', 'x-mage', 'x-archer', 'x-bard', ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => 'v' + i)
  ];
  const IMG = {}, HI = .5;
  const load = n => new Promise(res => {
    const im = new Image();
    im.onload = () => { const c = PX.cv(im.width, im.height); PX.ctx(c).drawImage(im, 0, 0); c.k = n.startsWith('c-') ? 1 : HI; IMG[n] = c; res(); };
    im.onerror = () => res();
    im.src = 'img/' + n + '.png';
  });

  /* 세우는 그림: 아래 가운데(또는 fx 비율 자리)가 땅에 닿는다 */
  const stand = (c, o = {}) => { const k = c.k || 1; return { img: c, ax: Math.round(c.width * (o.fx ?? .5)) * k, ay: (c.height - 1) * k, ...o }; };

  /* 건물: fx 문 자리(왼쪽에서 비율), depth 막히는 깊이(높이 비율), door 문 너비, lamp 불빛 높이, smoke 굴뚝 [가로 비율, 높이 비율] */
  const HOUSE = {
    truss: { fx: .5, depth: .36, door: 26 }, temple: { fx: .5, depth: .34, door: 20, lamp: .6 },
    clinic: { fx: .47, depth: .38, door: 14, smoke: [.69, .9] }, market: { fx: .5, depth: .42, door: 28 },
    barn: { fx: .45, depth: .5, door: 22 }, harbor: { fx: .55, depth: .4, door: 16 },
    works: { fx: .5, depth: .36, door: 16, smoke: [.72, .98] }, hq: { fx: .6, depth: .34, door: 16 },
    archive: { fx: .68, depth: .36, door: 16 }, light: { fx: .49, depth: .3, door: 14, lamp: .81 },
    cave: { fx: .62, depth: .42, door: 20, lamp: .3 }
  };

  /* 책 받침대: 펼친 책(ready) 그림에서 덮인 책·빈 받침을 만든다 */
  const WOOD = ['#8a5a3c', '#a9703f', '#c08650', '#d9a066'];
  function board(src) {   /* 위쪽 밝은 종이를 나무판으로 덮는다 */
    const c = PX.cv(src.width, src.height), q = PX.ctx(c); q.drawImage(src, 0, 0);
    const im = q.getImageData(0, 0, c.width, c.height), d = im.data, lim = Math.round(c.height * .5);
    for (let y = 0; y < lim; y++) for (let x = 0; x < c.width; x++) {
      const i = (y * c.width + x) * 4; if (!d[i + 3]) continue; const l = (d[i] * 3 + d[i + 1] * 4 + d[i + 2]) / 8;
      if (l > 150) { const [r, g, b] = PX.rgb(WOOD[Math.min(3, ((l - 150) / 26) | 0)]); d[i] = r; d[i + 1] = g; d[i + 2] = b; }
    }
    q.putImageData(im, 0, 0); return c;
  }
  const lecterns = new Map();
  function lectern(kind, state) {
    const key = kind + state; if (lecterns.has(key)) return lecterns.get(key);
    const src = IMG['l-' + kind] || IMG['l-story']; let c = src;
    if (state !== 'ready') {
      c = board(src);
      if (state === 'planned') { const cv = IMG['c-' + kind], q = PX.ctx(c), w = Math.round(c.width * .44), h = Math.round(w * 46 / 38); q.imageSmoothingEnabled = true; q.drawImage(cv, Math.round((c.width - w) / 2), 0, w, h); }
    }
    if (c !== src) c.k = src.k; const z = c.k || 1, o = { img: c, ax: Math.round(c.width / 2) * z, ay: (c.height - 1) * z, r: 7 }; lecterns.set(key, o); return o;
  }

  function patch() {
    const has = n => !!IMG[n];
    /* 건물 */
    for (const [k, o] of Object.entries(HOUSE)) if (has('b-' + k) && B[k]) B[k] = () => {
      const c = IMG['b-' + k], z = c.k || 1, w = c.width * z, h = c.height * z;
      return { img: c, ax: Math.round(c.width * o.fx) * z, ay: (c.height - 1) * z, w, h, door: o.door, depth: Math.round(h * o.depth),
        fx: { lamp: o.lamp ? Math.round(h * o.lamp) : null, smoke: o.smoke ? [Math.round(w * o.smoke[0]), Math.round(h * o.smoke[1])] : null } };
    };
    /* 나무: 가을빛을 달라 하면 단풍나무, 몇 그루는 열매나무 */
    const AUTUMN = ['#e0a84a', '#d98a45', '#c9b04a'];
    if (has('t-round')) {
      const old = A.tree;
      A.tree = (seed = 0, c) => { const n = AUTUMN.includes(c) ? 't-autumn' : seed === 5 ? 't-fruit' : 't-round'; return has(n) ? stand(IMG[n], { r: 5 }) : old(seed, c); };
    }
    if (has('t-pine')) { let i = 0; A.pine = () => stand(IMG[(i++ % 2 && has('t-pine2')) ? 't-pine2' : 't-pine'], { r: 4 }); }
    if (has('n-bush')) { const BUSH = ['n-bush', 'n-bush2', 'n-flowers']; A.bush = (seed = 0) => stand(IMG[BUSH[seed % 3]] || IMG['n-bush'], { r: 5 }); }
    if (has('n-rock')) A.rock = (seed = 0) => stand(IMG[seed % 2 ? 'n-rock' : 'n-rock3'] || IMG['n-rock'], { r: seed % 2 ? 7 : 4 });
    /* 소품 */
    const swap = (key, n, o) => { if (has(n)) A[key] = () => stand(IMG[n], o); };
    swap('lamp', 'p-lamp', { fx: .17, r: 2, gx: 9, gh: 25 });
    swap('signpost', 'p-sign', { r: 2 });
    swap('barrel', 'p-barrel', { r: 5 });
    swap('crate', 'p-crates', { r: 6 });
    swap('well', 'p-well', { r: 10 });
    swap('boat', 'p-sailboat', { bob: true });
    if (has('p-fence')) A.fence = (len = 3) => { const w = len * 12 + 2, src = IMG['p-fence'], W2 = w / HI, H2 = Math.round(src.height * W2 / src.width), c = PX.cv(W2, H2), q = c.getContext('2d'); q.imageSmoothingEnabled = true; q.drawImage(src, 0, 0, W2, H2); c.k = HI; return { img: c, ax: len * 6 + 1, ay: (H2 - 1) * HI, box: [w, 4] }; };
    /* 새로 생긴 소품(그림이 있을 때만 쓰인다) */
    const extra = { bench: ['p-bench', { r: 5 }], pot: ['p-pot', { r: 3 }], fire: ['p-fire', { r: 6, glow: '#ffb04a', gh: 8 }], cart: ['p-cart', { r: 7 }], flag: ['p-flag', { fx: .2, r: 2 }],
      rowboat: ['p-rowboat', { bob: true }], post: ['p-post', { r: 4 }], stump: ['n-stump', { r: 5 }], mush: ['n-mush', {}], grass: ['n-grass', {}], reed: ['n-reed', {}], crystal: ['n-crystal', { r: 4, glow: '#8fe8ff', gh: 10 }] };
    for (const [k, [n, o]] of Object.entries(extra)) if (has(n)) A[k] = () => stand(IMG[n], o);
    /* 책 표지(화면 위에서 쓰는 그림): 원래 18×22 크기에 맞춰 보이도록 k 를 붙인다 */
    if (has('c-story')) { const old = A.cover; A.cover = kind => { const c = IMG['c-' + kind]; if (!c) return old(kind); const out = PX.cv(c.width, c.height); out.getContext('2d').drawImage(c, 0, 0); out.k = 18 / c.width; out.smooth = true; return out; }; }
    if (has('l-story')) A.lectern = lectern;
  }

  /* ══ 사람: 제미나이 캐릭터 그림을 SPR 의 한 칸(W×H, 발바닥은 FOOT 바로 위 줄)에 세운다 ══
     용사는 걷는 그림(앞·옆·뒤 4장씩)이 있고, 다른 직업과 주민은 앞모습 한 장이라 걸을 때 살짝 들썩이게 한다. */
  /* 사람 칸도 두 배로: 칸 100×148, 발바닥 140, 무대 배율은 반으로 */
  const Z = 2; SPR.W *= Z; SPR.H *= Z; SPR.FOOT *= Z; SPR.K /= Z;
  const FW = SPR.W, FH = SPR.H, FOOT = SPR.FOOT;
  const up = f => { const c = PX.cv(FW, FH), q = PX.ctx(c); q.imageSmoothingEnabled = false; q.drawImage(f, 0, 0, f.width * Z, f.height * Z); return c; };
  const upSheet = new WeakMap(), bigger = sh => { if (!upSheet.has(sh)) { const o = {}; for (const d of 'dulr') o[d] = sh[d].map(up); o.blink = {}; for (const d of 'dulr') o.blink[d] = up(sh.blink[d]); upSheet.set(sh, o); } return upSheet.get(sh); };
  /* 다리 나누기: 아래 22% 를 다리로 보고, 그 줄들의 무게중심에서 왼발 · 오른발을 가른다 */
  const legs = new Map();
  const legOf = src => {
    if (legs.has(src)) return legs.get(src);
    const w = src.width, h = src.height, hip = Math.round(h * .78), d = PX.ctx(src).getImageData(0, hip, w, h - hip).data; let sx = 0, n = 0;
    for (let y = 0; y < h - hip; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { sx += x; n++; }
    const o = { hip, cx: n ? Math.round(sx / n) : w >> 1 }; legs.set(src, o); return o;
  };
  /* 한 칸 그리기. step: 0 서기, -1 왼발 들기, 1 오른발 들기.
     든 발은 무릎을 굽힌 듯 다리를 짧게 해 바닥에서 띄우고, 디딘 발은 몸이 올라간 만큼 늘려 땅에 붙인다 */
  const frame = (src, { flip = false, step = 0, hue = 0 } = {}) => {
    const c = PX.cv(FW, FH), q = PX.ctx(c), w = src.width, h = src.height, x = Math.round((FW - w) / 2), top = FOOT - h;
    q.imageSmoothingEnabled = false;
    if (flip) { q.translate(FW, 0); q.scale(-1, 1); }
    const X = flip ? FW - x - w : x;
    if (!step) q.drawImage(src, X, top);
    else {
      const { hip, cx } = legOf(src), bob = 2, lift = 6, lh = h - hip;
      q.drawImage(src, 0, 0, w, hip, X, top - bob, w, hip);                                   /* 몸 */
      for (const [sx, sw, side] of [[0, cx, -1], [cx, w - cx, 1]]) {
        if (sw <= 0) continue;
        const up = side === step, y0 = top - bob + hip, y1 = up ? FOOT - lift : FOOT, nudge = up ? side * -1 : 0;   /* 든 발은 안쪽으로 살짝 */
        q.drawImage(src, sx, hip, sw, lh, X + sx + nudge, y0, sw, y1 - y0);
      }
    }
    q.setTransform(1, 0, 0, 1, 0, 0);
    if (hue) recolor(c, hue);
    return c;
  };
  /* 옷·머리 색만 돌리고 살빛은 그대로 둔다: 한 그림으로 다른 사람처럼 보이게 */
  function recolor(c, deg) {
    const q = PX.ctx(c), im = q.getImageData(0, 0, c.width, c.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue; const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, ch = mx - mn;
      if (ch < .08) continue; const sat = ch / (1 - Math.abs(2 * l - 1) || 1);
      let h = mx === r ? ((g - b) / ch) % 6 : mx === g ? (b - r) / ch + 2 : (r - g) / ch + 4; h *= 60; if (h < 0) h += 360;
      if (h > 4 && h < 56 && sat > .12) continue;                         /* 살빛·금발·갈색 가죽은 그대로 */
      if (l < .2) continue;                                                 /* 윤곽선 */
      h = (h + deg) % 360; const C = ch, X = C * (1 - Math.abs((h / 60) % 2 - 1)), m = mn, k = h / 60 | 0;
      const [rr, gg, bb] = [[C, X, 0], [X, C, 0], [0, C, X], [0, X, C], [X, 0, C], [C, 0, X]][k];
      d[i] = (rr + m) * 255; d[i + 1] = (gg + m) * 255; d[i + 2] = (bb + m) * 255;
    }
    q.putImageData(im, 0, 0);
  }
  /* 앞모습 한 장 → 여덟 장 한 벌 (SPR.sheet 와 같은 모양) */
  function oneSheet(src, o = {}) {
    const st = frame(src, o), a = frame(src, { ...o, step: -1 }), b = frame(src, { ...o, step: 1 });
    const sl = frame(src, { ...o, flip: !o.flip }), al = frame(src, { ...o, flip: !o.flip, step: -1 }), bl = frame(src, { ...o, flip: !o.flip, step: 1 });
    const s = { d: [st, a, st, b], u: [st, a, st, b], r: [st, a, st, b], l: [sl, al, sl, bl] };
    s.blink = { d: st, r: st, l: sl, u: st }; return s;
  }
  const JOBPIC = { hero: 'j-hero', warrior: 'j-warrior', sword: 'j-sword', mage: 'j-mage', archer: 'j-archer', bard: 'j-bard' };
  /* 주민: 이름 → [그림, 색 돌리기, 좌우 뒤집기] */
  const FOLK = {
    '다리 목수': ['v0'], '사원지기': ['v1'], '방역 대장': ['v2'], '주사위 상인': ['v3'], '콩밭 주인': ['v4'], '항구 관리인': ['v5'],
    '공방 기술자': ['v0', 0, 1], '탐험대장': ['v7'], '기록관': ['v1', 150], '등대지기': ['v5', 140, 1],
    '나루지기': ['v5', 0, 1], '섬 주민': ['v4', 200, 1], '마을 할머니': ['v6'], '시장 손님': ['v3', 170, 1], '연못지기': ['v4'],
    '뱃사람': ['v5', 250], '늙은 탐험가': ['v7', 0, 1], '다리 일꾼': ['v0', 0, 1]
  };
  const sheets = new Map(), memo = (k, f) => { if (!sheets.has(k)) sheets.set(k, f()); return sheets.get(k); };
  const picOf = spec => {
    if (spec.pic && IMG[spec.pic[0]]) return spec.pic;
    if (JOBPIC[spec.job] && IMG[JOBPIC[spec.job]]) return [JOBPIC[spec.job]];
    return null;
  };
  /* 복셀 모형 재료: 직업은 x-* (도트 한 칸 = 큐브 한 개), 주민은 그림을 반으로 줄여 쓴다 */
  /* 3D 꼬마 인형 재료(chibi.js): 직업은 이름, 주민은 그림 번호(v0…v7)로 설계도를 고른다 */
  const voxOf = p => { const size = IMG[p[0]].height * SPR.K, id = p[0].startsWith('j-') ? p[0].slice(2) : p[0];
    return p[0].startsWith('n-') ? { name: p[0].slice(2), size } : id === p[0] ? { critter: id, size } : { job: id, size }; };   /* 수학 월드의 동물 친구들(critters.js): 직업은 차림을 입힌 동물, 주민은 섬 주민 동물 */
  const sheetOf = p => memo(p.join(','), () => Object.assign(oneSheet(IMG[p[0]], { hue: p[1] || 0, flip: !!p[2] }), { vox: voxOf(p) }));
  const S = { sheet: SPR.sheet, npc: SPR.npc, custom: SPR.custom, job: SPR.job, look: SPR.look };
  SPR.npc = o => { const spec = S.npc(o); spec.pic = IMG['n-' + o.name] ? ['n-' + o.name] : FOLK[o.name] || ['v' + (Math.abs([...(o.name || '')].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7)) % 8), 120]; return spec; };
  SPR.custom = o => ({ ...S.custom(o), job: (o && o.job) || 'hero' });
  SPR.sheet = (spec, key) => { const p = picOf(spec); return p ? sheetOf(p) : bigger(S.sheet(spec, key)); };
  SPR.job = id => { const p = picOf({ job: id }); return p ? sheetOf(p) : bigger(S.job(id)); };
  SPR.look = o => SPR.sheet(SPR.custom(o || {}));
  Object.defineProperty(SPR, 'fixed', { get: () => !!IMG['j-hero'] });   /* 그림 캐릭터는 차림을 바꾸지 않는다 */
  Object.defineProperty(SPR, 'FACE', { get: () => IMG['j-hero'] ? [18, FOOT - 108, 64, 60] : [18, 4, 64, 64] });

  window.ASSETS = { IMG, recolor, ready: Promise.all(NAMES.map(load)).then(patch).catch(e => console.warn('그림 파일을 쓰지 못했어요', e)) };
})();

/* 바깥 지도: 건물 하나가 하늘에 떠 있는 섬 하나. 섬과 섬은 출렁다리로 이어진다. 크기·자리·높이는 여기서 정한다 */
(() => {
  const { pencil, sheet, dk, lt, hash, noise, mix, FOL } = ISO;
  const TS = 212, PITCH = 326, GH = 486, PA = 146, TW = 444, TH = 380, TX = 222, TY = 146, BK = 1.25, BO = 22, FAR = 160;   /* BO: 건물을 뒤 모서리에서 떼어 놓는 만큼, FAR: 앞쪽 띠가 시작하는 자리 */   /* PA: 길이 지나는 자리 */
  const INK = '#2f2b2a', CR = '#fbf3df', W1 = '#e9dcc0', WOOD = '#8a5f45', DARK = '#5a3b32', RED = '#d65442', TEAL = '#4e7f86', MINT = '#8cc3a9', GOLD = '#e8b84a', OL = '#a7a04f';

  /* ── 자리 ── 차시마다 섬 하나. 화면에는 지금 있는 차시의 섬만 뜬다. 여기 칸은 어느 쪽에 다음 차시로 가는 다리가 놓이는지만 정한다 ── */
  const FARP = 476, CELL = { home: [0, 0], truss: [1, 0], temple: [1, -1], clinic: [2, -1], market: [2, -2], barn: [3, -2], harbor: [4, -2], works: [4, -1], hq: [4, 0], archive: [4, 1], light: [3, 1], gap: [2, -3], cave: [5, -1] }, GRID = Object.fromEntries(Object.entries(CELL).map(([k, [a, b]]) => [k, [a * FARP, b * FARP]]));
  /* 구역: 어느 막에 드는 섬인가 */
  const ZONE = { home: 'pro', truss: 'pro', temple: 'one', clinic: 'one', market: 'two', barn: 'two', harbor: 'two', works: 'two', gap: 'sci', hq: 'three', archive: 'three', light: 'three', cave: 'extra' };
  /* 구역의 빛깔: c 깃발·관문, r 바위 [밝은 쪽, 그늘] ── 같은 막의 섬은 바위가 같다 */
  const ZC = { pro: { c: '#6a9a5b', r: ['#a89584', '#7b6d70'] }, one: { c: '#dd8d4c', r: ['#cf9a72', '#99645a'] }, two: { c: '#c9515f', r: ['#9294b0', '#666784'] }, sci: { c: '#3f8f8a', r: ['#93a6a0', '#62726f'] }, three: { c: '#5b82b5', r: ['#b9c4cc', '#8593a6'] }, extra: { c: '#9b86c4', r: ['#b1a2cc', '#7c6ea2'] } };
  const ROUTE = ['home', 'truss', 'temple', 'clinic', 'market', 'barn', 'harbor', 'works', 'hq', 'archive', 'light'];
  /* 섬마다 떠 있는 높이 */
  const RISE = { home: 0, truss: 10, temple: 30, clinic: 16, market: 34, barn: 20, harbor: 2, works: -12, hq: 4, archive: -18, light: -6, gap: 52, cave: 24 };
  const SAG = 11, span = (k, dz) => dz * k - SAG * 4 * k * (1 - k), sagAt = (k, dz, L = 114) => L < 200 ? span(k, dz) : k < .5 ? span(k * 2, dz / 2) : dz / 2 + span(k * 2 - 1, dz / 2);   /* k: 다리 위에서 온 만큼(0~1). 긴 다리는 가운데 돌섬에서 한 번 쉰다 */
  /* 섬 둘레: 모서리는 둥글고 가장자리는 울퉁불퉁, 길이 닿는 곳만 반듯하다 */
  /* 모서리 둥글기 [뒤, 오른쪽, 왼쪽, 앞], 가장자리 굴곡, 파인 만 [x, y, 반지름] */
  const SHAPE = { home: [60, 50, 54, 56, 8], truss: [40, 34, 56, 40, 14], temple: [20, 22, 22, 22, 5], clinic: [84, 56, 56, 56, 9, [0, 204, 46]], market: [30, 56, 40, 56, 6], barn: [40, 26, 26, 30, 8], harbor: [36, 30, 54, 30, 8, [14, 212, 40]], works: [26, 40, 34, 26, 17], hq: [70, 52, 56, 52, 12], archive: [80, 56, 56, 56, 6], light: [64, 44, 56, 54, 15, [0, 176, 26]], gap: [70, 56, 56, 56, 16], cave: [60, 50, 50, 56, 19] };
  const inside = (id, x, y, m = 0) => { const S = SHAPE[id], q = ids0.indexOf(id) * 11 + 5, w = (t, k) => (1.5 + noise(t / 17, q + k * 9, 3) * S[4] + noise(t / 5, q + k * 5, 8) * 3) * Math.max(0, Math.min(1, (Math.abs(t - PA) - 15) / 16)); const l = w(y, 1) + m, r = TS - w(y, 2) - m, t = w(x, 3) + m, b = TS - w(x, 4) - m; if (x < l || x > r || y < t || y > b) return false; if (S[5] && Math.hypot(x - S[5][0], y - S[5][1]) < S[5][2] + m + noise(x / 9, y / 9, 4) * 6) return false; const R = x < TS / 2 ? (y < TS / 2 ? S[0] : S[2]) : y < TS / 2 ? S[1] : S[3], cx = x < l + R ? l + R : x > r - R ? r - R : x, cy = y < t + R ? t + R : y > b - R ? b - R : y; return Math.hypot(x - cx, y - cy) <= R; };
  const ids0 = Object.keys(GRID), org = id => GRID[id];

  /* ── 땅빛 ── */
  const grass = F => (x, y) => { const k = noise(x / 9, y / 9, 7) * .8 + hash(x / 2 | 0, y | 0, 3) * .34; return k > .84 ? F[0] : k > .5 ? F[1] : k > .26 ? mix(F[1], F[2], .5) : F[2]; };
  const flag = c => (x, y) => { const r = y / 12 | 0, o = r % 2 * 7; if (y % 12 < 1 || (x + o) % 14 < 1) return dk(c, .14); const k = hash((x + o) / 14 | 0, r, 4); return k > .7 ? lt(c, .16) : k < .2 ? dk(c, .06) : c; };
  const sand = c => (x, y) => hash(x | 0, y | 0, 6) > .95 ? dk(c, .12) : noise(x / 10, y / 10, 2) > .6 ? lt(c, .16) : c;
  const boards = c => (x, y) => (x | 0) % 8 < 1 ? dk(c, .22) : hash(x / 8 | 0, y / 22 | 0, 3) > .6 ? lt(c, .1) : (y + (x / 8 | 0) * 9 | 0) % 26 < 1 ? dk(c, .18) : c;
  const water = c => (x, y) => { const k = noise(x / 8, y / 4, 5); return k > .72 ? lt(c, .45) : k > .56 ? lt(c, .16) : k < .24 ? dk(c, .1) : c; };
  /* 섬마다 다른 땅: 모래언덕, 눈밭, 밀밭, 용암 바위, 돌마당과 낙엽 */
  const dune = c => (x, y) => { const k = Math.sin((y + noise(x / 26, y / 26, 3) * 34) / 4.2); return k > .82 ? lt(c, .34) : k < -.86 ? dk(c, .1) : hash(x | 0, y | 0, 6) > .97 ? dk(c, .14) : c; };
  const snow = (x, y) => { const k = noise(x / 14, y / 14, 7); return hash(x | 0, y | 0, 5) > .985 ? '#ffffff' : k > .66 ? '#ffffff' : k > .36 ? '#f3f7f6' : k > .22 ? '#e2ecee' : '#d3e1e6'; };
  const field = (x, y) => { const r = ((y + noise(x / 30, 2, 4) * 5) % 11 + 11) % 11; return r < 2.2 ? '#b98a52' : r < 3.2 ? '#cda05a' : hash(x / 2 | 0, y | 0, 3) > .72 ? '#f4dd8c' : hash(x | 0, y / 2 | 0, 8) > .7 ? '#d9b04e' : '#e8c866'; };
  const lava = (x, y) => { const k = Math.abs(noise(x / 19, y / 19, 9) - .5), n = noise(x / 8, y / 8, 2); return k < .012 ? '#ffd98a' : k < .026 ? '#f2934e' : k < .045 ? '#a34a3c' : n > .62 ? '#86808c' : n < .32 ? '#5f5a68' : hash(x | 0, y | 0, 6) > .94 ? '#99929d' : '#726c79'; };
  const plaza = (a, b, R) => (x, y) => Math.hypot(x - PA + 34, y - PA + 24) + noise(x / 9, y / 9, 6) * 26 < R ? a(x, y) : b(x, y);
  const amethyst = (x, y) => { const k = noise(x / 11, y / 11, 7); return k > .64 ? '#d9cfea' : k > .42 ? '#c3b6dc' : hash(x | 0, y | 0, 5) > .93 ? '#efe8fa' : '#ab9ccb'; };
  const G1 = ['#d6cf86', '#bcb765', '#9fa152', '#7d8043'], G2 = ['#c8d391', '#a6ba73', '#88a25f', '#5f7d4c'], G3 = ['#cfe6cf', '#a9cfb4', '#8cbb9f', '#5f9c88'], G4 = ['#ecc88a', '#dfae6c', '#cc9356', '#a8632f'], G5 = ['#e3eaa6', '#c6d889', '#a9c272', '#7d9c5a'], G6 = ['#bfe0d6', '#8fc7bd', '#6fada8', '#4b8587'];
  /* g 땅, p 길, a 수정, lip 가장자리 흙 위 띠, soil 흙 [밝음, 그늘], hang 늘어진 것 */
  const LOOK = {
    home: { g: grass(G2), p: sand('#e4d0a2'), a: '#e8b84a', hang: 'vine' }, truss: { g: grass(G1), p: sand('#dcc598'), a: '#a7a04f', hang: 'vine' },
    temple: { g: dune('#efcf92'), p: flag('#f3e4c2'), a: '#e2a24a', lip: '#e0b878', soil: ['#d3a066', '#ab7650'] }, clinic: { g: grass(G3), p: flag('#efe6d2'), a: '#8cc3a9', hang: 'moss' },
    market: { g: plaza(flag('#dcbf94'), grass(G4), 92), p: flag('#efdcb4'), a: '#d65442', hang: 'leaf' }, barn: { g: field, p: sand('#d9b27c'), a: '#c9b45c', lip: '#d9b04e', soil: ['#a8744a', '#7d5340'] },
    harbor: { g: plaza(boards('#c9a27a'), sand('#f0dcae'), 104), p: boards('#dcbd92'), a: '#5fa3a8', lip: '#e0c48c', soil: ['#cfae7a', '#a08460'] }, works: { g: lava, p: flag('#b9b6b0'), a: '#f2934e', lip: '#5f5a68', soil: ['#55505e', '#403c49'], hang: 'lava' },
    hq: { g: snow, p: flag('#d8d2c6'), a: '#a9d3e6', lip: '#ffffff', soil: ['#8f98a6', '#6d7688'], hang: 'ice' }, archive: { g: grass(G5), p: flag('#f0e2c8'), a: '#f0a9b8', hang: 'petal' }, light: { g: sand('#f1e0b4'), p: flag('#f7efdb'), a: '#d65442', lip: '#e6cd94', soil: ['#d2b27e', '#a68c68'] },
    gap: { g: grass(G6), p: sand('#c9d2c0'), a: '#5fc2b8', hang: 'moss' }, cave: { g: amethyst, p: sand('#cfc6dc'), a: '#b79cf0', lip: '#9a89bd', soil: ['#7f709f', '#64577f'] }
  };
  const tone = { shut: c => mix(c, '#e6ddca', .66) };

  /* 건물은 1.5배로: 자리와 크기만 키우고, 벽돌·널빤지 무늬는 한 점 그대로 또렷하게 */
  const big = (I, k = BK) => { const r = Math.round, f = fn => typeof fn === 'function' ? (u, v) => fn(Math.floor(u / k), Math.floor(v / k)) : fn, p3 = p => [p[0] * k, p[1] * k, p[2] * k], G = {
    raw: I, k, P: I.P, g: I.g, leaf: I.leaf, pr: (x, y, z = 0) => I.pr(x * k, y * k, z * k),
    flat: (x, y, w, d, z, fn) => (I.flat(x * k, y * k, w * k, d * k, r(z * k), f(fn)), G), disc: (x, y, R, z, fn) => (I.disc(x * k, y * k, R * k, r(z * k), typeof fn === 'function' ? (a, b) => fn(a / k, b / k) : fn), G),
    faceL: (y, x, w, z, h, fn) => (I.faceL(r(y * k), r(x * k), r(w * k), r(z * k), r(h * k), f(fn)), G), faceR: (x, y, d, z, h, fn) => (I.faceR(r(x * k), r(y * k), r(d * k), r(z * k), r(h * k), f(fn)), G),
    box: (x, y, z, w, d, h, c, o) => { const X = r(x * k), Y = r(y * k), Z = r(z * k); I.box(X, Y, Z, r((x + w) * k) - X, r((y + d) * k) - Y, Math.max(1, r((z + h) * k) - Z), c, o); return G; },
    cyl: (x, y, z, R, h, c, o = {}) => (I.cyl(x * k, y * k, r(z * k), R * k, r(h * k), c, { ...o, side: o.side && ((a, v) => o.side(a, Math.floor(v / k))) }), G), cone: (x, y, z, R, h, c) => (I.cone(x * k, y * k, r(z * k), R * k, r(h * k), c), G),
    ball: (x, y, z, R, c) => (I.ball(x * k, y * k, z * k, Math.max(1, r(R * k * .8)), c), G), poly: (ps, c) => (I.poly(ps.map(p3), c), G), line: (a, b, c, t) => (I.line(p3(a), p3(b), c, t), G),
    gable: (x, y, z, w, d, h, c, o) => (I.gable(r(x * k), r(y * k), r(z * k), r(w * k), r(d * k), r(h * k), c, { o: 3, ...o }), G), spire: (x, y, z, w, d, h, c) => (I.spire(x * k, y * k, r(z * k), w * k, d * k, r(h * k), c), G), tree: (x, y, z, R, F, s, h) => (I.tree(x * k, y * k, z, r(R * 1.2), F, s, h + 3), G) }; return G; };

  /* ── 벽에 창과 문 ── */
  const sc = (I, a) => a.map(v => Math.round(v * I.k));
  const wl = (I, y1, x, z, w, h, on, f = CR) => { [y1, x, z, w, h] = sc(I, [y1, x, z, w, h]); I.raw.box(x - 2, y1, z - 2, w + 4, 2, 1, dk(f, .06)); I.raw.faceL(y1, x - 1, w + 2, z - 1, h + 2, (u, v) => u < 1 || v < 1 || u > w || v > h ? f : u === (w + 1 >> 1) || v === (h * .62 | 0) ? dk(f, .1) : on ? (v > h - 3 ? '#ffefb8' : '#ffd36a') : (v > h - 3 ? '#8fb0aa' : (u + v) % 9 < 2 ? '#667a75' : '#4e5d59')); };
  const wr = (I, x1, y, z, d, h, on, f = CR) => { [x1, y, z, d, h] = sc(I, [x1, y, z, d, h]); I.raw.faceR(x1, y - 1, d + 2, z - 1, h + 2, (u, v) => u < 1 || v < 1 || u > d || v > h ? dk(f, .14) : u === (d + 1 >> 1) || v === (h * .62 | 0) ? dk(f, .24) : on ? '#f7c25a' : v > h - 3 ? '#6f8f8a' : '#3f4d4a'); };
  const door = (I0, y1, x, w, h, c, z = 0) => { [y1, x, w, h, z] = sc(I0, [y1, x, w, h, z]); const I = I0.raw; I.faceL(y1, x - 1, w + 2, z, h + 1, (u, v) => u < 1 || u > w || v > h - 1 ? CR : u === w - 1 && v === (h >> 1) - 1 ? GOLD : v > h - 7 && v < h - 2 && u > 2 && u < w - 1 ? (I_ON ? '#ffd36a' : '#a9c8c0') : u % 5 === 0 ? dk(c, .2) : c); I.box(x - 2, y1, z, w + 4, 4, 1, '#e4d3b2'); };
  const chim = (I, x, y, z, h, c) => { I.box(x, y, z, 5, 5, h, c); I.box(x - 1, y - 1, z + h, 7, 7, 2, dk(c, .12)); };
  const pole = (I, x, y, z, h, c, dir = 1) => { const [sx, sy] = I.pr(x, y, z).map(Math.round); h = h * 1.5 | 0; I.P.r(sx, sy - h, 1, h, INK); I.P.poly([[sx + dir, sy - h], [sx + 13 * dir, sy - h + 4], [sx + dir, sy - h + 9]], c); I.P.p(sx, sy - h - 1, GOLD); };
  const brick = c => (u, v) => { const r = v / 4 | 0; return v % 4 < 1 || (u + r % 2 * 4) % 8 < 1 ? dk(c, .16) : hash((u + r % 2 * 4) / 8 | 0, r, 5) > .8 ? lt(c, .14) : c; };
  const plank = c => (u, v) => v % 5 < 1 ? dk(c, .16) : c;
  const bat = c => (u, v) => u % 6 < 1 ? dk(c, .16) : c;
  const both = f => c => ({ l: f(c), r: f(dk(c, .22)) });
  const PK = both(plank), BR = both(brick), BT = both(bat);

  /* ── 건물: 뒤쪽 [6..72]² 에. dr: 문 x, fy: 문 앞 y ── lit 이면 창에 불 ── */
  const B = {
    truss: { dr: 40, fy: 60, draw(I, on) {
      I.box(14, 16, 0, 50, 44, 26, '#b98a5e', PK('#b98a5e')); I.gable(14, 16, 26, 50, 44, 20, on ? '#5f9c88' : '#5f7d4c', { wall: '#d9b98c' });
      door(I, 60, 34, 12, 17, DARK); wl(I, 60, 20, 9, 8, 8, on); wl(I, 60, 51, 9, 8, 8, on); wr(I, 64, 28, 9, 9, 9, on); wr(I, 64, 44, 9, 9, 9, on); wr(I, 64, 35, 30, 7, 6, on);
      chim(I, 20, 22, 36, 14, '#a86a50');
    }, more: [[8, 62, 24, 12, I => { for (let i = 0; i < 4; i++) I.box(8, 64 + i % 2 * 4 - (i > 1 ? 2 : 0), i > 1 ? 3 : 0, 24, 3, 3, i % 2 ? '#e2bf8a' : '#c9a27a'); }], [74, 30, 8, 34, I => { const A = (a, b) => { I.line([78, a[0], a[1]], [78, b[0], b[1]], dk('#8a5f45', .3), 3); I.line([78, a[0], a[1] + 1], [78, b[0], b[1] + 1], '#e2bf8a', 1); }; A([28, 1], [66, 1]); A([37, 16], [57, 16]); A([28, 1], [37, 16]); A([37, 16], [47, 1]); A([47, 1], [57, 16]); A([57, 16], [66, 1]); for (const p of [[28, 1], [47, 1], [66, 1], [37, 16], [57, 16]]) I.ball(78, p[0], p[1] - 1, 2, RED); }]] },

    temple: { dr: 40, fy: 64, draw(I, on) {
      I.box(6, 8, 0, 66, 58, 4, '#cdbb95'); I.box(10, 12, 4, 58, 50, 4, '#dccda9'); I.box(22, 20, 8, 38, 30, 26, '#d9c7a3'); door(I, 50, 34, 12, 20, on ? '#4e8f86' : '#b9473a', 8);
      for (const [x, y] of [[14, 56], [26, 56], [50, 56], [62, 56], [62, 42], [62, 28], [62, 16]]) { I.box(x - 1, y - 1, 8, 7, 6, 2, '#ece0c2'); I.box(x, y, 10, 5, 4, 22, '#f3e8cc', { l: (u, v) => u % 2 ? '#dccda9' : '#f3e8cc', r: (u, v) => u % 2 ? '#b8a47c' : '#cdbb95' }); }
      I.box(8, 10, 32, 62, 54, 5, '#ece0c2'); I.gable(10, 12, 37, 58, 50, 14, on ? '#4e8f86' : '#c2694a', { wall: '#ece0c2' }); I.box(28, 26, 48, 22, 20, 10, '#dccda9'); wl(I, 46, 33, 50, 11, 5, on, '#ece0c2'); I.spire(26, 24, 58, 26, 24, 24, on ? '#5f9c88' : '#d17a52'); I.ball(39, 36, 80, 2, GOLD);
    }, more: [[94, 14, 18, 40, I => { I.box(94, 14, 0, 18, 42, 3, '#cdbb95'); for (const [k, y] of [[0, 22], [1, 35], [2, 48]]) { const [a, b] = I.pr(103, y, 3).map(Math.round); I.P.r(a, b - 18, 1, 18, DARK); if (!k) [6, 5, 3].forEach((r, i) => I.cyl(103, y, 3 + i * 4, r, 3, [RED, GOLD, MINT][i])); } }]] },

    clinic: { dr: 30, fy: 60, draw(I, on) {
      const rf = on ? '#5fae9c' : RED; I.box(38, 14, 0, 32, 40, 34, CR, BT(CR)); I.gable(38, 14, 34, 32, 40, 16, rf, { wall: CR, dir: 'y' }); I.box(12, 20, 0, 28, 40, 22, CR, BT(CR)); I.gable(12, 20, 22, 28, 40, 14, rf, { wall: CR, dir: 'y' });
      door(I, 60, 20, 12, 16, '#5f8f7d'); wl(I, 54, 45, 6, 7, 9, on); wl(I, 54, 58, 6, 7, 9, on); wl(I, 54, 45, 22, 7, 8, on); wl(I, 54, 58, 22, 7, 8, on); for (const y of [20, 38]) { wr(I, 70, y, 6, 8, 9, on); wr(I, 70, y, 22, 8, 8, on); }
      I.raw.faceL(82, 73, 17, 51, 17, (u, v) => { const a = Math.abs(u - 8), b = Math.abs(v - 8); return Math.hypot(a, b) > 8.4 ? null : (a < 2 && b < 6) || (b < 2 && a < 6) ? RED : '#ffffff'; });
    }, more: [[94, 20, 18, 34, I => { I.box(94, 20, 0, 18, 34, 4, WOOD); for (let i = 0; i < 26; i++) I.ball(96 + hash(i, 1, 1) * 14, 22 + hash(i, 2, 1) * 30, 3, 2 + i % 2, i % 5 ? ['#86a05a', '#a9bd7c'][i % 2] : [RED, '#ffffff', GOLD][i % 3]); }]] },

    market: { dr: 30, fy: 62, draw(I, on) {
      const c = on ? '#4e9a94' : RED, st = (a, k = 8) => (u, v) => (u / k | 0) % 2 ? CR : a; I.box(10, 14, 0, 38, 46, 28, '#e9d3a8', BT('#e9d3a8')); I.gable(10, 14, 28, 38, 46, 18, c, { wall: '#e9d3a8', dir: 'y' }); door(I, 60, 22, 14, 17, DARK);
      wl(I, 60, 13, 9, 6, 8, on); wl(I, 60, 39, 9, 6, 8, on); I.faceL(61, 21, 16, 21, 10, (u, v) => u < 1 || v < 1 || u > 14 || v > 8 ? DARK : (u === 4 || u === 11) && (v === 2 || v === 6) || (u === 7 && v === 4) ? INK : '#ffffff');
      I.box(52, 18, 0, 20, 36, 11, WOOD, BT(WOOD)); I.flat(53, 19, 18, 34, 12, (x, y) => ['#e8b84a', RED, '#86a05a', '#dd8d4c'][(y / 9 | 0) % 4]); for (let i = 0; i < 24; i++) I.ball(55 + hash(i, 4, 1) * 14, 21 + (i % 4) * 9 + hash(i, 5, 1) * 5, 11, 2, ['#f0cf6a', '#e2725e', '#a6ba73', '#efab6c'][i % 4]);
      for (const [x, y] of [[52, 53], [71, 53], [71, 18]]) { const [a, b] = I.pr(x, y, 0).map(Math.round); I.P.r(a, b - 28, 1, 28, DARK); }
      I.poly([[50, 14, 36], [76, 14, 28], [76, 58, 28], [50, 58, 36]], CR); for (let i = 0; i < 6; i += 2) I.poly([[50, 14 + i * 7.33, 36], [76, 14 + i * 7.33, 28], [76, 21.3 + i * 7.33, 28], [50, 21.3 + i * 7.33, 36]], c); I.faceR(76, 14, 44, 24, 5, (u, v) => v < 1 && u % 7 > 4 ? null : (u / 7.33 | 0) % 2 ? dk(CR, .14) : dk(c, .2)); I.poly([[50, 58, 36], [76, 58, 28], [76, 58, 25], [50, 58, 32]], dk(CR, .08));
    }, more: [[96, 24, 14, 14, I => { I.cyl(103, 31, 0, 2, 16, DARK); I.cone(103, 31, 15, 11, 9, on2(I) ? '#4e9a94' : RED); }], [98, 48, 12, 12, I => { I.box(98, 48, 0, 11, 11, 10, '#ffffff', { l: (u, v) => Math.hypot(u - 5, v - 5) < 1.8 ? RED : '#ffffff', r: (u, v) => (u === 2 || u === 3 || u === 7 || u === 8) && (v === 2 || v === 3 || v === 7 || v === 6) ? INK : dk('#ffffff', .16) }); }]] },

    barn: { dr: 28, fy: 50, draw(I, on) {
      const c = on ? '#4e8f86' : '#b9473a'; I.box(12, 10, 0, 34, 40, 24, c, BT(c)); I.gable(12, 10, 24, 34, 40, 20, '#8f8978', { wall: c, dir: 'y' }); I.faceL(50, 20, 18, 0, 18, (u, v) => u < 1 || u > 16 || v > 16 || Math.abs(u - v) < 1 || Math.abs(u - 17 + v) < 1 || u === 8 ? CR : dk(c, .24)); wl(I, 50, 25, 27, 7, 7, on); wr(I, 46, 18, 8, 8, 8, on); wr(I, 46, 34, 8, 8, 8, on);
      I.cyl(58, 18, 0, 9, 38, '#cfc6ac', { side: (k, v) => v % 7 < 1 ? '#a79f8c' : k > .4 ? '#b0a68e' : k < -.4 ? '#cfc6ac' : '#e4dcc6' }); I.cone(58, 18, 38, 10, 11, '#8f8978');
    }, more: [[48, 40, 28, 32, I => { I.disc(61, 57, 15, 0, '#a79f8c'); I.disc(61, 57, 13.4, 0, (x, y) => Math.hypot(x, y) > 11.6 ? '#4f9298' : hash(x / 3 | 0, y | 0, 4) > .9 ? '#d8f2ec' : '#7cc4c4'); for (let i = 0; i < 12; i++) I.ball(61 + Math.cos(i * .524) * 14.5, 57 + Math.sin(i * .524) * 14.5, -1, 2, i % 3 ? '#b8b09c' : '#948c7a'); }, 1], [94, 8, 24, 66, I => { for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const [a, b] = I.pr(98 + r * 8, 12 + i * 7, 0).map(Math.round); I.P.r(a, b - 6, 1, 6, '#5f7d4c').r(a - 2, b - 5, 2, 2, '#86a05a').r(a + 1, b - 7, 2, 2, '#a6ba73'); if ((i + r) % 3 === 0) I.P.r(a - 1, b - 8, 2, 2, GOLD); } }, 1]] },

    harbor: { dr: 40, fy: 58, draw(I, on) {
      const c = on ? '#6fb0b2' : '#7f9a96'; I.box(12, 18, 0, 56, 38, 24, c, PK(c)); I.gable(12, 18, 24, 56, 38, 17, RED, { wall: c }); door(I, 56, 33, 13, 17, CR); wl(I, 56, 18, 9, 8, 8, on); wl(I, 56, 53, 9, 8, 8, on); wr(I, 68, 25, 9, 8, 8, on); wr(I, 68, 41, 9, 8, 8, on);
      I.box(22, 26, 30, 14, 14, 24, CR, PK(CR)); wl(I, 40, 25, 43, 8, 7, on); wr(I, 36, 29, 43, 8, 7, on); I.spire(20, 24, 54, 18, 18, 14, RED); pole(I, 29, 33, 67, 10, GOLD);
    }, more: [[94, 0, 40, 170, I => { I.flat(94, 0, 40, 170, 0, water('#6fb9bd')); I.flat(93.4, 0, 1, 170, 0, DARK); const hull = (y, c) => { I.poly([[97, y, 1], [108, y, 1], [108, y + 24, 1], [102, y + 31, 1], [97, y + 24, 1]], dk(c, .3)); I.poly([[96, y, 6], [109, y, 6], [109, y + 24, 6], [102, y + 32, 6], [96, y + 24, 6]], c); I.poly([[98, y + 2, 6], [107, y + 2, 6], [107, y + 23, 6], [102, y + 29, 6], [98, y + 23, 6]], '#c9a27a'); }; hull(24, RED); hull(78, '#4e7f86'); const [a, b] = I.pr(102, 36, 6).map(Math.round); I.P.r(a, b - 34, 1, 34, DARK); I.P.poly([[a + 1, b - 33], [a + 1, b - 6], [a + 14, b - 6]], CR).poly([[a - 1, b - 28], [a - 1, b - 6], [a - 9, b - 8]], W1); }, 2], [8, 62, 18, 12, I => { I.box(8, 62, 0, 9, 9, 9, '#b98a5e'); I.box(19, 63, 0, 8, 8, 7, '#a87650'); I.box(11, 63, 9, 7, 7, 6, '#c9a27a'); }]] },

    works: { dr: 34, fy: 60, draw(I, on) {
      const c = '#a86a50'; I.box(10, 14, 0, 58, 46, 28, c, BR(c)); for (let i = 0; i < 3; i++) { const y = 14 + i * 15.33; I.poly([[10, y + 15.3, 28], [68, y + 15.3, 28], [68, y, 39], [10, y, 39]], on ? '#ffdf8a' : '#8fa39a'); I.poly([[68, y, 28], [68, y + 15.3, 28], [68, y, 39]], dk(c, .3)); I.line([10, y, 39], [68, y, 39], '#4e5d59', 2); for (let k = 0; k < 6; k++) I.line([10 + k * 11.6, y + 15.3, 28], [10 + k * 11.6, y, 39], '#4e5d59'); }
      door(I, 60, 27, 15, 18, '#4e5d59'); wl(I, 60, 14, 9, 9, 10, on); wl(I, 60, 48, 9, 14, 10, on); for (const y of [20, 34, 47]) wr(I, 68, y, 9, 8, 10, on);
      I.cyl(20, 22, 28, 5, 36, '#b9775a', { side: (k, v) => v > 30 && v < 34 ? CR : k > .4 ? '#8a5040' : '#b9775a', in: INK });
      const [a, b] = I.pr(54, 61, 26).map(Math.round); for (let j = -12; j <= 12; j++) for (let i = -12; i <= 12; i++) { const k = Math.hypot(i, j) / 1.5, t = Math.atan2(j, i); if (k > 2.4 && (k < 6 || k < 8 && Math.cos(t * 8) > 0)) I.P.p(a + i, b + j - 8, k < 4 ? '#c98a2b' : GOLD); }
    }, more: [[95, 22, 16, 30, I => { I.box(95, 22, 0, 15, 14, 10, '#6f837b'); I.box(97, 42, 0, 11, 11, 9, '#8fa39a', { l: (u, v) => v > 3 && v < 6 && (u === 3 || u === 7) ? '#ffe08a' : '#8fa39a' }); I.box(96, 41, 9, 13, 12, 8, '#c3d0c2', { l: (u, v) => v > 2 && v < 6 && (u > 1 && u < 5 || u > 7 && u < 11) ? '#2f3f3b' : '#c3d0c2' }); }]] },

    hq: { dr: 38, fy: 62, draw(I, on) {
      const c = '#dcc8a0', rf = on ? '#4e8f86' : '#6f9c84', T = (x, y, h) => { I.box(x, y, 0, 16, 16, h, c, { l: (u, v) => v % 9 < 1 ? dk(c, .1) : c }); I.box(x - 1, y - 1, h, 18, 18, 3, '#ece0c2'); I.spire(x - 1, y - 1, h + 3, 18, 18, 22, rf); pole(I, x + 8, y + 8, h + 24, 9, RED); };
      T(12, 14, 46); T(54, 14, 46); I.box(18, 20, 0, 46, 36, 30, c); I.gable(18, 20, 30, 46, 36, 16, rf, { wall: c }); T(12, 46, 40); T(54, 46, 40);
      door(I, 56, 34, 13, 19, DARK); I.disc; I.faceL(57, 35, 11, 22, 10, (u, v) => Math.hypot(u - 5, v - 4.5) < 5 ? (on ? '#ffd36a' : '#4e5d59') : null); for (const x of [12, 54]) { wl(I, 62, x + 4, 24, 7, 10, on); wl(I, 62, x + 4, 8, 7, 9, on); } for (const y of [18, 50]) { wr(I, 70, y, 24, 7, 10, on); wr(I, 70, y, 8, 7, 9, on); }
    }, more: [[94, 18, 20, 44, I => { for (let i = 0; i < 4; i++) { const [a, b] = I.pr(104, 22 + i * 12, 0).map(Math.round); I.leaf(a, b - 5, 7, FOL.snow, i + 3, .9); } }]] },

    archive: { dr: 40, fy: 64, draw(I, on) {
      const c = '#ead7b0', rf = on ? '#4e7f86' : '#c2694a'; I.box(8, 12, 0, 62, 50, 3, '#cdbb95'); I.box(12, 16, 3, 54, 42, 28, c, BR(c)); I.box(10, 14, 31, 58, 46, 4, '#f3e8cc');
      door(I, 58, 33, 13, 20, DARK, 3); for (const x of [16, 24, 51, 59]) wl(I, 58, x, 9, 5, 15, on); for (const y of [20, 30, 40, 50]) wr(I, 66, y, 9, 5, 15, on);
      for (const x of [30, 47]) I.box(x, 58, 3, 3, 3, 28, '#f3e8cc'); 
      I.cyl(38, 34, 35, 14, 8, '#e4d3b2'); const [a, b] = I.pr(38, 34, 43).map(Math.round); for (let j = -24; j < 11; j++) for (let i = -28; i <= 28; i++) { const top = j < 0; if (top ? Math.hypot(i / 28, j / 24) > 1 : Math.hypot(i / 28, j / 11) > 1) continue; const s = i / 28 + j / 60; I.P.p(a + i, b + j, Math.abs(Math.asin(Math.max(-1, Math.min(1, i / (28 * Math.sqrt(Math.max(.05, 1 - (Math.min(0, j) / 24) ** 2)))))) * 2.6 % 1) < .1 ? dk(rf, .16) : s > .45 ? dk(rf, .22) : s < -.5 ? lt(rf, .22) : rf); } I.P.r(a - 3, b - 32, 7, 9, '#f3e8cc').r(a - 2, b - 30, 5, 5, on ? '#ffd36a' : '#4e5d59').r(a - 4, b - 34, 9, 2, rf).r(a, b - 38, 1, 4, GOLD); I.gable(28, 50, 31, 24, 13, 12, rf, { wall: '#f3e8cc', dir: 'y' });
    }, more: [[96, 26, 12, 30, I => { I.tree(103, 32, 0, 11, FOL.pink, 5, 7); I.box(97, 48, 0, 6, 12, 4, '#cdbb95'); }]] },

    light: { dr: 26, fy: 58, draw(I, on) {
      I.box(12, 26, 0, 30, 30, 18, CR, PK(CR)); I.gable(12, 26, 18, 30, 30, 13, TEAL, { wall: CR, dir: 'y' }); door(I, 56, 20, 11, 15, RED); wr(I, 42, 34, 6, 8, 8, on);
      I.cyl(56, 28, 0, 15, 5, '#cfc6ac'); I.cyl(56, 28, 5, 11, 54, CR, { side: (k, v) => { const r = (v / 14 | 0) % 2 === 0; const c = r ? RED : CR; return Math.abs(k + .15) < .16 && v % 14 > 4 && v % 14 < 10 && !r ? (on ? '#ffd36a' : '#4e5d59') : k > .45 ? dk(c, .2) : k < -.6 ? dk(c, .06) : c; } });
      I.cyl(56, 28, 60, 13, 3, INK); I.cyl(56, 28, 63, 8, 14, '#bfe0dc', { side: (k, v) => Math.abs(k * 3 % 1) < .14 ? '#4e5d59' : on ? '#ffe9a0' : '#a9c8c4' }); I.cone(56, 28, 77, 10, 12, RED); I.ball(56, 28, 89, 2, GOLD);
    }, more: [[99, 0, 40, 94, I => { I.flat(94, 0, 40, 96, 0, (x, y) => { const e = 5 + noise(y / 9, 1, 3) * 8; return x < e ? null : x < e + 2 ? '#ffffff' : water('#6fb9bd')(x, y); }); }, 2], [8, 62, 20, 8, I => { for (const [x, y, r] of [[12, 66, 4], [20, 68, 3], [26, 66, 2]]) I.ball(x, y, 0, r, '#b8b09c'); }]] },

    cave: { dr: 36, fy: 60, draw(I, on) {
      const [a, b] = I.pr(39, 40, 0).map(Math.round), pk = [[-52, 0, 62], [8, 6, 104], [52, 2, 68]]; for (const [ox, oy, h] of pk) for (let j = 0; j < h; j++) { const w = Math.round(j * .62) + 1; for (let i = -w; i <= w; i++) { const n = noise((i + ox) / 6, j / 6, 6), snow = j < h * .22 + n * 10; I.P.p(a + ox + i, b + 32 + oy - h + j, snow ? (i > w * .1 ? '#dfe4dd' : '#fbf8ee') : i > w * .1 + n * 5 - 2 ? (n > .5 ? '#66736e' : '#5a6661') : (n > .55 ? '#a2ada3' : '#8b978f')); } }
      I.P.ell(a - 4, b + 22, 13, 16, INK).r(a - 17, b + 22, 27, 17, INK); for (const [x, y, c] of [[-13, 36, '#9fd4d6'], [3, 33, '#c5a9d6'], [-5, 38, '#9fd4d6']]) I.P.poly([[a + x, b + y - 15], [a + x + 5, b + y - 7], [a + x + 4, b + y + 1], [a + x - 3, b + y + 1], [a + x - 5, b + y - 7]], c).line(a + x, b + y - 13, a + x, b + y, '#ffffff'); I.P.line(a - 18, b + 14, a + 10, b + 36, '#b98a5e', 3).line(a - 18, b + 36, a + 10, b + 14, '#c9a27a', 3);
    }, more: [] },

    gap: { dr: 0, fy: 0, draw(I) {
      for (const [x, y] of [[16, 20], [56, 20], [16, 60], [56, 60]]) I.box(x, y, 0, 3, 3, 40, '#c9a27a'); for (const z of [14, 28, 40]) { I.box(16, 60, z, 43, 3, 2, '#b98a5e'); I.box(56, 20, z, 3, 43, 2, '#a87650'); } I.line([18, 62, 0], [58, 62, 28], '#c9a27a', 1); I.box(18, 22, 28, 40, 40, 1, '#d9b98c', { t: (x, y) => (x | 0) % 6 < 1 ? '#b98a5e' : '#d9b98c' }); I.box(26, 30, 29, 20, 20, 8, '#ece0c2');
      pole(I, 57, 21, 40, 12, GOLD);
    }, more: [] },

    home: { dr: 33, fy: 50, draw(I, on) {
      I.box(16, 18, 0, 34, 32, 18, CR, PK(CR)); I.gable(16, 18, 18, 34, 32, 16, TEAL, { wall: CR }); door(I, 50, 27, 11, 14, RED); wl(I, 50, 19, 7, 5, 7, true); wl(I, 50, 42, 7, 5, 7, true); wr(I, 50, 26, 7, 6, 7, true); wr(I, 50, 38, 7, 6, 7, true); chim(I, 22, 22, 26, 12, '#a86a50');
    }, more: [[68, 58, 34, 6, I => { }]] }
  };
  const on2 = () => I_ON; let I_ON = false;

  /* 네 귀퉁이의 나무와 풀: 앞쪽 두 띠에 */
  const DECO = {
    home: [['tree', 12, 104, 12, 'green'], ['tree', 34, 112, 9, 'olive'], ['bush', 106, 106, 6, 'green'], ['flowers', 60, 108], ['lamp', 104, 70], ['tree', 106, 24, 11, 'green'], ['sign', 84, 64]],
    truss: [['tree', 14, 108, 11, 'olive'], ['stump', 38, 106], ['tree', 104, 106, 9, 'olive'], ['tree', 106, 14, 11, 'olive'], ['flowers', 60, 106], ['lamp', 72, 72]],
    temple: [['palm', 14, 106], ['palm', 108, 104], ['jar', 42, 104], ['jar', 50, 108], ['lamp', 74, 74]],
    clinic: [['tree', 14, 106, 10, 'mint'], ['tree', 36, 112, 8, 'mint'], ['bush', 104, 104, 6, 'mint'], ['flowers', 56, 108], ['lamp', 74, 70]],
    market: [['barrel', 14, 104], ['barrel', 24, 108], ['crate', 42, 102], ['tree', 108, 106, 10, 'autumn'], ['lamp', 74, 74]],
    barn: [['hay', 12, 100], ['hay', 36, 104], ['tree', 106, 106, 11, 'olive'], ['flowers', 62, 110]],
    harbor: [['barrel', 12, 104], ['crate', 28, 102], ['rope', 52, 108], ['lamp', 74, 74]],
    works: [['pine', 14, 104, 26], ['pine', 30, 110, 20], ['crate', 48, 104], ['lamp', 74, 74], ['barrel', 106, 104]],
    hq: [['pine', 12, 104, 30, 'snow'], ['pine', 28, 110, 22, 'snow'], ['bush', 50, 108, 6, 'snow'], ['tree', 106, 106, 10, 'snow'], ['lamp', 74, 74]],
    archive: [['tree', 14, 104, 13, 'pink'], ['tree', 38, 112, 9, 'pink'], ['bush', 106, 106, 6, 'pink'], ['lamp', 74, 74], ['flowers', 58, 108]],
    light: [['palm', 14, 106], ['parasol', 44, 106], ['bush', 106, 108, 5, 'olive'], ['lamp', 74, 74]],
    gap: [['crate', 90, 24], ['crate', 20, 98], ['cone', 84, 50], ['cone', 96, 90]],
    cave: [['pine', 100, 20, 24], ['pine', 14, 104, 28], ['rock', 40, 104], ['rock', 104, 104]]
  };
  const D = {
    tree: (I, x, y, r, f, i) => I.tree(x, y, 0, r + 1, FOL[f], i + x, 8), bush: (I, x, y, r, f, i) => { const [a, b] = I.pr(x, y, 0).map(Math.round); I.leaf(a, b - 4, r, FOL[f], i + x, .75); }, pine: (I, x, y, h, f, i) => I.pine(x, y, 0, h, f === 'snow' ? ['#ffffff', '#f3f8f8', '#8fb0a4', '#4f7a6c'] : f === 'ash' ? ['#8d8590', '#6f7a70', '#56605c', '#3f4547'] : ['#a6ba73', '#6f9468', '#4f7a5a', '#3a5c4a'], i),
    palm: (I, x, y) => { const [a, b] = I.pr(x, y, 0).map(Math.round); for (let j = 0; j < 24; j++) I.P.r(a + Math.round(Math.sin(j / 15) * 3) - 1, b - j, 2, 1, j % 4 ? '#a87650' : '#7a5542'); const tx = a + 2, ty = b - 24; for (const [dx, dy] of [[-12, 3], [-10, -5], [-3, -8], [6, -7], [12, -2], [10, 6], [-6, 8]]) { for (let k = 0; k <= 1; k += .06) { const px = tx + dx * k, py = ty + dy * k + k * k * 5; I.P.r(px, py, 2, 2, k > .7 ? '#a6ba73' : '#6f9468'); if ((k * 16 | 0) % 2) I.P.r(px, py + 2, 1, 2, '#4f7a5a'); } } I.P.r(tx - 1, ty + 1, 2, 2, '#8a5f2f'); },
    flowers: (I, x, y, a, f, i) => { for (let k = 0; k < 9; k++) { const [sx, sy] = I.pr(x + (hash(k, 1, i) - .5) * 22, y + (hash(k, 2, i) - .5) * 12, 0).map(Math.round); I.P.p(sx, sy - 1, '#5f7d4c').p(sx, sy - 2, '#5f7d4c').r(sx - (k % 2), sy - 4, 2, 2, (FLOW[f] || FLOW.base)[k % 3]); } },
    lamp: (I, x, y) => { const [a, b] = I.pr(x, y, 0).map(Math.round); I.P.r(a, b - 22, 1, 22, INK).r(a - 1, b - 1, 3, 1, INK).r(a - 2, b - 28, 5, 6, I_ON ? '#ffd36a' : '#e9dcc0').r(a - 2, b - 29, 5, 1, INK).p(a, b - 30, INK); },
    stump: (I, x, y) => { I.cyl(x, y, 0, 5, 5, WOOD, { t: '#d9b98c', in: '#c9a27a' }); }, jar: (I, x, y) => { I.cyl(x, y, 0, 3, 7, '#c2694a', { t: DARK }); }, barrel: (I, x, y) => I.cyl(x, y, 0, 4, 10, '#a87650', { side: (k, v) => v === 2 || v === 7 ? '#5a4a3a' : k > .4 ? '#8a5f45' : '#b98a5e' }), crate: (I, x, y) => { I.box(x, y, 0, 10, 10, 9, '#b98a5e', { l: (u, v) => u < 1 || v < 1 || u > 8 || v > 7 ? '#d9b98c' : '#a87650' }); },
    hay: (I, x, y) => I.box(x, y, 0, 16, 11, 10, '#dcb95c', { l: (u, v) => v === 3 || v === 7 ? '#a87650' : hash(u, v, 2) > .7 ? '#efd68a' : '#dcb95c' }), rope: (I, x, y) => { const [a, b] = I.pr(x, y, 0).map(Math.round); for (let i = 0; i < 3; i++) I.P.ell(a, b - 2 - i * 2, 6, 3, i % 2 ? '#d9c08c' : '#b89a62'); I.P.ell(a, b - 7, 3, 1, '#6b5236'); },
    parasol: (I, x, y) => { I.cyl(x, y, 0, 1, 18, DARK); I.cone(x, y, 16, 11, 8, GOLD); I.box(x + 6, y - 4, 0, 5, 12, 3, CR); }, cone: (I, x, y) => { I.box(x - 3, y - 3, 0, 6, 6, 1, '#c2694a'); I.cone(x, y, 1, 2.4, 8, '#dd8d4c'); }, rock: (I, x, y) => { I.ball(x, y, -1, 5, '#949f95'); I.ball(x + 7, y + 2, -1, 3, '#a9b3a9'); },
    sign: (I, x, y) => { const [a, b] = I.pr(x, y, 0).map(Math.round); I.P.r(a, b - 18, 2, 18, WOOD).r(a - 8, b - 20, 18, 7, '#d9b98c').r(a - 8, b - 13, 18, 1, WOOD).r(a - 5, b - 18, 9, 1, DARK).r(a - 5, b - 16, 12, 1, DARK); }
  };

  const FLOW = { base: [RED, '#ffffff', GOLD], olive: [GOLD, '#fbf3df', '#dd8d4c'], mint: ['#ffffff', '#b9a4dc', '#f6e08a'], autumn: ['#d65442', '#f0c27a', '#a8503a'], pink: ['#f8c3cd', '#ffffff', '#e898ab'], snow: ['#cfe6f2', '#ffffff', '#a9c8e0'], teal: ['#f6e08a', '#ffffff', '#e98ab0'], ash: ['#f2934e', '#ffd98a', '#c25a3c'] };
  /* 땅마다 하나뿐인 것들 */
  D.cactus = (I, x, y, a, f, i) => { const [sx, sy] = I.pr(x, y, 0).map(Math.round), h = 13 + i % 3 * 3; const col = (px, py, w, q) => { I.P.r(px, py - q, w, q, '#6f9468').r(px, py - q, 1, q, '#a6ba73').r(px + w - 1, py - q + 1, 1, q - 1, '#4f7a5a'); }; col(sx - 2, sy, 5, h); col(sx - 7, sy - 6, 3, 6); I.P.r(sx - 6, sy - 7, 4, 2, '#6f9468'); col(sx + 5, sy - 8, 3, 5); I.P.r(sx + 2, sy - 9, 5, 2, '#4f7a5a'); I.P.r(sx - 1, sy - h - 2, 3, 2, '#e98a78'); };
  D.ruin = (I, x, y, a, f, i) => { const h = 10 + i % 3 * 6; I.box(x - 4, y - 4, 0, 9, 9, 2, '#e4d2a8'); I.cyl(x, y, 2, 3, h, '#ecdcb4', { side: (k, v) => v % 7 < 1 ? '#c4ae80' : k > .4 ? '#c9b487' : k < -.5 ? '#fff3d2' : '#ecdcb4', t: '#d8c498' }); if (i % 2) I.box(x + 7, y + 3, 0, 8, 4, 3, '#dcc99c'); };
  D.reed = (I, x, y, a, f, i) => { const [sx, sy] = I.pr(x, y, 0).map(Math.round); for (let k = 0; k < 7; k++) { const h = 8 + hash(k, i, 3) * 9 | 0, px = sx + (k - 3) * 2; I.P.r(px, sy - h + (k % 2), 1, h, k % 2 ? '#5f9c88' : '#7fb89c'); if (k % 2) I.P.r(px - 1, sy - h - 2, 2, 4, '#8a5f45'); } };
  D.wheat = (I, x, y, a, f, i) => { for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { const [px, py] = I.pr(x - 9 + k * 3.6, y - 6 + r * 6, 0).map(Math.round), h = 7 + hash(k, r, i) * 4 | 0; I.P.r(px, py - h, 1, h, '#c99a3e').r(px - 1, py - h - 3, 2, 4, k % 2 ? '#f4dd8c' : '#e8b84a'); } };
  D.sunflower = (I, x, y, a, f, i) => { for (let k = 0; k < 3; k++) { const [px, py] = I.pr(x - 6 + k * 6, y + (k % 2) * 5, 0).map(Math.round), h = 13 + hash(k, i, 5) * 5 | 0; I.P.r(px, py - h, 1, h, '#5f7d4c').r(px + 1, py - 6, 2, 1, '#86a05a').r(px - 2, py - 8, 2, 1, '#86a05a'); I.P.ell(px, py - h, 4, 4, '#e8b84a').ell(px, py - h, 2, 2, '#7a4a2f'); } };
  D.shellrock = (I, x, y, a, f, i) => { I.ball(x, y, -1, 4, '#c9b9a0'); const [sx, sy] = I.pr(x + 6, y + 4, 0).map(Math.round); for (const [dx, h] of [[-3, 6], [0, 10], [3, 7]]) { I.P.r(sx + dx, sy - h, 2, h, '#e98a78').r(sx + dx - 1, sy - h, 4, 2, '#f6b0a0'); } };
  D.gear = (I, x, y, a, f, i) => { const [cx, cy] = I.pr(x, y, 0).map(Math.round), R = 6 + i % 3 * 2; for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { const d = Math.hypot(u, v), t = Math.atan2(v, u), out = Math.cos(t * 8) > 0 ? R : R - 2; if (d < out && d > R * .3) I.P.p(cx + u, cy - R + 1 + v, d > out - 1.5 ? '#6b4a3a' : u + v < 0 ? '#d9a25e' : '#b1764a'); } };
  D.spike = (I, x, y, a, f, i) => { const [sx, sy] = I.pr(x, y, 0).map(Math.round); for (const [dx, h, w] of [[-5, 9, 4], [0, 18, 5], [5, 12, 4]]) I.P.poly([[sx + dx - w, sy], [sx + dx, sy - h], [sx + dx + w, sy]], '#5b5663').poly([[sx + dx, sy - h], [sx + dx + w, sy], [sx + dx, sy]], '#45404d').r(sx + dx - 1, sy - 2, 2, 2, '#f2934e'); };
  D.snowman = (I, x, y) => { I.ball(x, y, -1, 7, '#f7fbfb'); I.ball(x, y, 9, 5, '#ffffff'); const [sx, sy] = I.pr(x, y, 0).map(Math.round); I.P.r(sx - 5, sy - 11, 10, 2, '#d65442').r(sx + 2, sy - 10, 2, 5, '#b9473a').r(sx - 2, sy - 16, 1, 1, INK).r(sx + 2, sy - 16, 1, 1, INK).r(sx, sy - 14, 4, 1, '#dd8d4c').r(sx - 3, sy - 22, 7, 3, '#4e7f86').r(sx - 4, sy - 19, 9, 1, '#3a5f66'); };
  D.mush = (I, x, y, a, f, i) => { const [sx, sy] = I.pr(x, y, 0).map(Math.round), h = 9 + i % 3 * 5, w = 8 + i % 3 * 3, c = ['#e98ab0', '#f2b56b', '#8f86d0'][i % 3]; I.P.r(sx - 2, sy - h, 4, h, '#f3e8cc').r(sx + 1, sy - h, 1, h, '#cdbb95').ell(sx, sy - h, w, 5, dk(c, .22)).ell(sx, sy - h - 2, w, 5, c).r(sx - w / 2 | 0, sy - h - 4, 3, 2, '#fffdf6').r(sx + 2, sy - h - 5, 2, 2, '#fffdf6').r(sx + w - 4, sy - h - 2, 2, 1, '#fffdf6'); };
  D.crystal = (I, x, y, a, f, i) => { const [sx, sy] = I.pr(x, y, 0).map(Math.round); for (const [dx, h, w] of [[-6, 10 + i % 3 * 3, 3], [6, 12, 3], [0, 20 + i % 3 * 5, 4]]) I.P.poly([[sx + dx - w, sy - 2], [sx + dx - w, sy - h + 5], [sx + dx, sy - h], [sx + dx + w, sy - h + 5], [sx + dx + w, sy - 2], [sx + dx, sy]], '#9b7fe0').poly([[sx + dx - w, sy - 2], [sx + dx - w, sy - h + 5], [sx + dx, sy - h], [sx + dx - 1, sy]], '#d6c7fb').poly([[sx + dx + 1, sy - h + 4], [sx + dx + w, sy - h + 5], [sx + dx + w, sy - 2]], '#7a5fc4'); };
  /* 못: 땅에 붙은 물. lily 연잎, sea 물결, ice 얼음, hot 온천빛 용암 */
  const POOLC = { lily: ['#5f9c88', '#8fd0cf', '#b9e6df'], sea: ['#d8c088', '#6fc3c6', '#c4ecea'], ice: ['#b9cbd6', '#bfe2ee', '#f3fbfd'], hot: ['#4a4552', '#f2934e', '#ffd98a'], oasis: ['#c9a867', '#58b7b4', '#a9e2dc'] };
  D.pool = (I, x, y, r, f, i) => { const [e, c, h] = POOLC[f]; I.flat(x - r - 3, y - r - 3, r * 2 + 6, r * 2 + 6, 0, (a0, b0) => { const px = a0 + x - r - 3, py = b0 + y - r - 3, u = px - x, v = py - y, d = Math.hypot(u, v * 1.15) + noise(px / 7, py / 7, i) * 7; return d > r + 2 ? null : d > r ? e : d > r - 1.6 ? h : hash(px / 5 | 0, py | 0, 4) > .9 ? h : c; }); if (f === 'lily') for (const [u, v, k] of [[-.35, .1, 1], [.2, .35, 0], [.25, -.35, 1]]) { const [a, b] = I.pr(x + u * r, y + v * r, 0).map(Math.round); I.P.ell(a, b, 4, 2, '#4f7a5a').ell(a, b - 1, 3, 1, '#86c08a'); if (k) I.P.r(a - 1, b - 4, 3, 2, '#f8c3cd').r(a, b - 5, 1, 1, '#ffffff'); } };
  const POOL = { temple: [24, 'oasis'], clinic: [25, 'lily'], hq: [23, 'ice'], works: [18, 'hot'], light: [17, 'sea'], archive: [20, 'lily'], gap: [18, 'lily'] };
  D.tuft = (I, x, y, a, f, i) => { const [sx, sy] = I.pr(x, y, 0).map(Math.round), c = FOL[f] || FOL.green; I.P.r(sx, sy - 4, 1, 4, c[2]).r(sx - 2, sy - 3, 1, 3, c[1]).r(sx + 2, sy - 3, 1, 3, c[2]).p(sx - 3, sy - 4, c[1]).p(sx + 3, sy - 4, c[1]); };
  /* 땅마다 자라는 것 [나무 종류, 잎빛] */
  const NATURE = { home: ['tree', 'green', 'bush'], truss: ['tree', 'olive', 'stump'], temple: ['cactus', 'olive', 'ruin', 'palm'], clinic: ['tree', 'mint', 'reed'], market: ['tree', 'autumn', 'bush'], barn: ['wheat', 'olive', 'sunflower'], harbor: ['palm', 'green', 'shellrock'], works: ['spike', 'ash', 'gear', 'pine'], hq: ['pine', 'snow', 'bush'], archive: ['tree', 'pink', 'bush'], light: ['palm', 'olive', 'shellrock'], gap: ['mush', 'teal', 'bush'], cave: ['crystal', 'mint', 'rock'] };

  /* 다리가 이어지는 쪽 */
  const LINKS = {}; const link = (a, b) => { const [ax, ay] = GRID[a], [bx, by] = GRID[b], d = bx > ax ? 'E' : bx < ax ? 'W' : by > ay ? 'S' : 'N', o = { E: 'W', W: 'E', S: 'N', N: 'S' }[d]; (LINKS[a] ||= {})[d] = b; (LINKS[b] ||= {})[o] = a; };
  for (let i = 1; i < ROUTE.length; i++) link(ROUTE[i - 1], ROUTE[i]); link('market', 'gap');

  /* 앞쪽 띠에 놓이는 것은 그만큼 x 로 민다 */
  const sheetAt = (I, sx, sy) => pencil(I.g, I.CX + Math.round(sx - sy), I.CY + Math.round((sx + sy) / 2));
  const spread = v => v >= 92 ? FAR + 6 + (v - 92) * 1.7 : v * 1.8;
  const memo = new Map(), ids = Object.keys(GRID);
  /* 한 장: 땅 그림 + 서 있는 것들(자리 상자 box 와 함께) */
  function build(id, on, shut) {
    const key = id + (on ? 1 : 0) + (shut ? 's' : ''); if (memo.has(key)) return memo.get(key); I_ON = on;
    const L = LOOK[id], b = B[id], K = LINKS[id] || {}, W2 = 8, DR = b.dr * BK + BO, FY = b.fy * BK + BO, wash = c => c && (shut ? tone.shut(c) : c);
    const gnd = PX.cv(TW, GH), top = PX.cv(TW, GH), g = PX.ctx(top), I = pencil(g, TX, TY), acc = on ? '#ffd25e' : L.a;
    const road = (x, y) => { const a = Math.abs(x - PA), c = Math.abs(y - PA); if (Math.hypot(x - PA, y - PA) < 13) return true; if (a < W2 && ((K.N && y < PA) || (K.S && y > PA))) return true; if (c < W2 && ((K.W && x < PA) || (K.E && x > PA))) return true; return DR && ((Math.abs(x - DR) < 8 && y > FY - 6 && y < PA + W2) || (c < W2 && x > DR - 8 && x < PA)); };
    I.flat(0, 0, TS, TS, 0, (x, y) => { let c; if (road(x, y)) { c = L.p(x, y); if (!road(x - 1.6, y) || !road(x, y - 1.6)) c = dk(c, .14); } else { c = L.g(x, y); if (road(x + 1.5, y) || road(x, y + 1.5) || road(x - 1.5, y) || road(x, y - 1.5)) c = dk(c, .1); } if (!inside(id, x + 1.6, y) || !inside(id, x, y + 1.6)) c = lt(c, .34); return inside(id, x, y) ? wash(c) : null; });
    /* 건물 그림자: 오른쪽 앞으로 */
    if (b.dr) I.flat(BO + 90, BO + 14, 11, 62, 0, (x, y) => (x + y | 0) % 2 ? 'rgba(47,43,42,.18)' : null);
    const objs = [], put = (box, fn, flat) => { const s = sheet(TW, TH, TX, TY, fn, flat ? 0 : .3); let c = s.c; if (shut) { c = PX.cv(s.c.width, s.c.height); const q = PX.ctx(c); q.drawImage(s.c, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(230,221,202,.66)'; q.fillRect(0, 0, c.width, c.height); } if (flat) g.drawImage(c, TX - s.ax, TY - s.ay); objs.push({ ...crop(c), ox: 0, box, flat, solid: flat !== 1 || id === 'barn' }); if (flat) objs[objs.length - 1].c = null; };
    put(id === 'gap' ? [14, 18, 62, 66] : id === 'home' ? [14, 16, 54, 54] : id === 'light' ? [10, 12, 72, 60] : id === 'barn' ? [10, 8, 70, 54] : [8, 12, 72, Math.max(b.fy - 2, 56)], q => b.draw(big(sheetAt(q, BO, BO)), on));
    objs[0].box = objs[0].box.map(v => v * BK + BO); objs[0].main = true;
    for (const [x, y, w, d, fn, flat] of b.more) if (w && !(id === 'home')) { const far = x >= 94, k = BK, sh = far ? FAR + 2 - 94 * k : BO, sy = flat === 2 ? 0 : BO; put([x * k + sh, y * k + sy, (x + w) * k + sh, (y + d) * k + sy], q => fn(big(sheetAt(q, sh, sy), k)), flat); }
    (DECO[id] || []).forEach(([k, x, y, a, f], i) => { if (k === 'lamp') { x = 131; y = 131; } else { x = spread(x); y = spread(y); if (!inside(id, x, y, 7)) return; } const r = k === 'crate' ? [x, y, x + 10, y + 10] : k === 'hay' ? [x, y, x + 16, y + 11] : k === 'flowers' ? null : [x - 4, y - 4, x + 4, y + 4]; put(r || [x - 11, y - 6, x + 11, y + 6], q => D[k](q, x, y, a, f, i + 1)); if (!r) objs[objs.length - 1].solid = false; });
    /* 벤치 하나, 그리고 빈 자리에 나무·덤불·꽃·풀 */
    if (id !== 'gap' && id !== 'cave') put([92, 159, 114, 165], q => { q.box(93, 160, 0, 2, 5, 4, DARK); q.box(111, 160, 0, 2, 5, 4, DARK); q.box(92, 159, 4, 22, 6, 1, '#c9a27a', { t: (u, v) => (v | 0) % 3 === 2 ? '#a87650' : '#d9b98c' }); q.box(92, 159, 6, 22, 1, 5, '#b98a5e'); });
    const N = NATURE[id] || NATURE.home, spots = [], seed = ids.indexOf(id) + 3, bare = ['temple', 'works', 'cave', 'light', 'harbor'].includes(id);
    const free = (x, y, r) => { if (!inside(id, x, y, r * .7 + 2)) return false; for (const [a, c] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (road(x + a, y + c)) return false; for (const o of objs) if (x > o.box[0] - r && x < o.box[2] + r && y > o.box[1] - r && y < o.box[3] + r) return false; if (Math.hypot(x - PA, y - PA) < 26 || (x > 82 && x < 132 && y > 164 && y < 196) || (x > TS - 30 && Math.abs(y - PA) < 22) || (y > TS - 30 && Math.abs(x - PA) < 22)) return false; if (((window.WORLD?.folk) || []).some(f => f.on === id && Math.hypot(f.at[0] - x, f.at[1] - y) < r + 9)) return false; return spots.every(p => Math.hypot(p[0] - x, p[1] - y) > r + p[2]); };
    /* 못 하나: 가장 너른 빈터에. 놓을 데가 없으면 조금씩 줄인다 */
    if (POOL[id]) { let R = POOL[id][0], best = null; for (; R > 9 && !best; R -= 2) for (let i = 0; i < 160 && !best; i++) { const x = 10 + hash(i, seed, 51) * (TS - 20), y = 10 + hash(i, seed, 52) * (TS - 20); if (free(x, y, R + 3)) best = [x, y, R]; } if (best) { const [x, y, r] = best; put([x - r + 3, y - r + 3, x + r - 3, y + r - 3], q => D.pool(q, x, y, r, POOL[id][1], seed), 2); } }
    if (id === 'hq') for (let i = 0; i < 90; i++) { const x = 60 + hash(i, 4, 51) * 130, y = 100 + hash(i, 4, 52) * 90; if (free(x, y, 11)) { put([x - 5, y - 5, x + 5, y + 5], q => D.snowman(q, x, y)); break; } }
    for (let i = 0; i < 90; i++) { const x = hash(i, seed, 11) * TS, y = hash(i, seed, 12) * TS, back = x < 22 || y < 22, w = hash(i, seed, 13), k = i < 38 ? (back || w < .42 ? N[0] : w < .62 ? N[2] : w < .74 ? N[3] || N[2] : bare ? N[2] : 'flowers') : bare ? (id === 'cave' || id === 'works' ? 'none' : 'tuft') : w < .5 ? 'flowers' : 'tuft', r = k === 'flowers' ? 9 : k === 'tuft' ? 4 : k === 'bush' || k === 'stump' ? 7 : k === 'ruin' ? 9 : 10; if (k === 'none' || (bare && k === 'tuft' && w < .7)) continue; if (bare && i > 60) continue; if (!free(x, y, r)) continue; spots.push([x, y, r]);
      const size = k === 'pine' ? 22 + hash(i, seed, 14) * 12 : k === 'bush' ? 5 + hash(i, seed, 14) * 2 : 8 + hash(i, seed, 14) * 5; const fn = q => D[k](q, x, y, Math.round(size), N[1], i + 2); if (k === 'flowers' || k === 'tuft') { const s = sheet(TW, TH, TX, TY, fn, 0); if (shut) g.globalAlpha = .35; g.drawImage(s.c, 0, 0); g.globalAlpha = 1; } else { put([x - 3, y - 3, x + 3, y + 3], fn); if (k === 'tree' || k === 'pine' || k === 'palm') objs[objs.length - 1].tree = N[1]; } }
    /* 땅 윗면을 섬 모양으로 오려 내고, 그 아래에 바위를 매단다 */
    const cut = PX.cv(TW, GH); pencil(PX.ctx(cut), TX, TY).flat(0, 0, TS, TS, 0, (x, y) => inside(id, x, y) ? '#000000' : null); g.globalCompositeOperation = 'destination-in'; g.drawImage(cut, 0, 0); g.globalCompositeOperation = 'source-over'; under(PX.ctx(gnd), cut, id, { L, acc, wash, seed, on }); PX.ctx(gnd).drawImage(top, 0, 0);
    const out = { id, gnd, objs, dr: DR, fy: FY, spots }; memo.set(key, out); return out;
  }
  /* 폭포가 떨어지는 자리(화면 가로 자리) */
  const FALL = { harbor: [74, 116], light: [120, 150] };
  /* 섬 밑: 풀 끝자락 → 흙 → 거꾸로 선 바위. 수정은 불을 밝힌 섬에서 금빛으로 빛난다 */
  function under(g, cut, id, { L, acc, wash, seed, on }) {
    const d = PX.ctx(cut).getImageData(0, 0, TW, GH).data, F = FALL[id], edge = [], put = (x, y, c) => { g.fillStyle = wash(c); g.fillRect(x, y, 1, 1); }; let x0 = TW, x1 = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) { const x = (i >> 2) % TW; if (x < x0) x0 = x; if (x > x1) x1 = x; } const lean = (hash(seed, 1, 9) - .5) * 50, big = 92 + hash(seed, 2, 9) * 26, H = L.hang, lip = L.lip || dk(L.g(20, 20), .16), soil = L.soil || ['#8a6350', '#6e4c3e'], [RK, RD] = ZC[ZONE[id]].r;
    const k2 = (x, j) => noise(x / 15, j / 21, 9);
    for (let x = 0; x < TW; x++) { let y = GH - 1; while (y > 0 && !d[(y * TW + x) * 4 + 3]) y--; edge[x] = y; if (!y) continue; const s = x - TX, u = Math.min(1, Math.abs(s - lean) / (s < lean ? TX - x0 + lean : x1 - TX - lean)), q = Math.floor(x / 3); let dep = big * (1 - u ** 1.5) + 10 + (noise(x / 13, seed, 5) - .45) * 44 * (1 - u * .6) + (hash(q, seed, 7) - .5) * 7; dep = Math.max(9 + hash(q, seed, 3) * 4, dep);
      for (let j = 1; j < dep; j++) { const right = s > lean * .4 + (noise(j / 9, seed, 6) - .5) * 46, drip = 3 + hash(x >> 1, seed, 2) * 4; let c; if (j < drip) c = right ? dk(lip, .2) : lip; else if (j < 11 + noise(x / 9, seed, 4) * 5) c = hash(q, j >> 1, 5) > .78 ? lt(soil[0], .16) : right ? soil[1] : soil[0]; else { const k = noise((x + j * .5) / 12, (j + seed * 9) / 19, 6), v = noise((x - j * .4) / 6, j / 11 + seed, 2); c = right ? RD : RK; c = k > .62 ? lt(c, .16) : k < .36 ? dk(c, .16) : c; if (v > .74) c = lt(c, .1); if (Math.abs(k - .62) < .018 || Math.abs(k - .36) < .018) c = dk(c, .22); c = mix(c, '#6d6f86', Math.min(.6, j / dep * .5)); } if (id === 'works' && j > 12 && Math.abs(k2(x, j) - .5) < .022) c = Math.abs(k2(x, j) - .5) < .01 ? '#ffd98a' : '#e2743f'; if (id === 'cave' && hash(x >> 2, j >> 2, 9) > .93) c = '#d6c7fb'; if (j > dep - 1.6) c = '#4d4348'; put(x, y + j, c); } }
    /* 덩굴 */
    const HC = { vine: ['#5f7d4c', '#a6ba73', '#88a25f'], moss: ['#5f9c88', '#a9dcc4', '#8cc3a9'], leaf: ['#8a4434', '#f0c27a', '#dd8d4c'], petal: ['#7d9c5a', '#ffd9df', '#f0a9b8'] }[H];
    if (HC) for (let i = 0; i < (H === 'moss' ? 26 : 16); i++) { const x = 30 + hash(i, seed, 21) * (TW - 60) | 0, n = 9 + hash(i, seed, 22) * (H === 'moss' ? 36 : 24); if (!edge[x] || x < x0 + 6 || x > x1 - 6) continue; for (let j = 0; j < n; j++) { const w = Math.round(Math.sin(j / 4 + i) * 1.2); put(x + w, edge[x] + j, HC[0]); if (j % 3 === 1) put(x + w + (j % 2 ? 1 : -1), edge[x] + j, HC[j % 2 ? 1 : 2]); } }
    if (H === 'ice') for (let i = 0; i < 46; i++) { const x = x0 + 6 + hash(i, seed, 21) * (x1 - x0 - 12) | 0, n = 5 + hash(i, seed, 22) * 17; if (!edge[x]) continue; for (let j = 0; j < n; j++) { const w = j < n * .35 ? 2 : j < n * .7 ? 1 : 0; for (let k = 0; k <= w; k++) put(x + k - (w >> 1), edge[x] + 2 + j, k ? '#a9cfe0' : '#eefafd'); } }
    if (H === 'lava') for (let i = 0; i < 4; i++) { const x = x0 + 50 + hash(i, seed, 21) * (x1 - x0 - 100) | 0, n = 34 + hash(i, seed, 22) * 40; if (!edge[x]) continue; for (let j = -2; j < n; j++) for (let k = -3; k <= 3; k++) { if (Math.abs(k) > 3 * (1 - j / n) + .6) continue; put(x + k, edge[x + k] + j, Math.abs(k) < 1 ? '#ffe9a8' : Math.abs(k) < 2 ? '#ffb45c' : '#e2743f'); } }
    /* 수정 */
    for (let i = 0; i < 6; i++) { const x = TX + Math.round((hash(i, seed, 31) - .5) * 230), y = edge[x] + 20 + hash(i, seed, 32) * 34 | 0, h = 5 + hash(i, seed, 33) * 5 | 0; for (let j = -h; j <= h; j++) { const w = Math.round((1 - Math.abs(j) / h) * 3); for (let k = -w - 1; k <= w + 1; k++) put(x + k, y + j, Math.abs(k) > w ? dk(acc, .55) : k < 0 ? lt(acc, .4) : k === 0 ? acc : dk(acc, .18)); } if (on) { g.fillStyle = 'rgba(255,225,130,.3)'; g.fillRect(x - 6, y - 3, 13, 7); g.fillRect(x - 4, y - 7, 9, 15); } }
    /* 폭포 */
    if (F) for (let x = F[0]; x < F[1]; x++) { const X = TX + x, e = Math.min(x - F[0], F[1] - 1 - x), n = 62 + e * 2 + hash(x, 1, 41) * 26; for (let j = -2; j < n; j++) { const k = hash(x >> 1, (j + hash(x >> 1, 3, 4) * 40) / 9 | 0, 42), a = 1 - Math.max(0, j - n * .5) / (n * .5); if (a < 1 && hash(x, j, 43) > a) continue; put(X, edge[X] + j, e < 1 ? '#e8f6f4' : k > .7 ? '#ffffff' : k > .4 ? '#c8ebe8' : '#8ccfd2'); } }
  }
  /* 먼 하늘의 작은 돌섬 */
  const islet = (id, k = 0) => { const r = 13 + k * 5, N = NATURE[id], t = LOOK[id].g, [RK, RD] = ZC[ZONE[id]].r, lip = LOOK[id].lip || dk(t(20, 20), .1), soil = (LOOK[id].soil || ['#8a6350'])[0]; return sheet(110, 130, 55, 48, I => { const [cx, cy] = I.pr(0, 0, 0).map(Math.round), W = Math.round(r * 1.41); for (let x = -W; x <= W; x++) { const u = Math.abs(x) / W, e = Math.sqrt(1 - u * u) * W / 2, dp = (1 - u ** 1.5) * (20 + k * 9) + hash(x >> 1, k, 3) * 5 + 3; for (let j = 0; j < dp; j++) { const n = noise((x + j * .5) / 6, j / 9 + k, 6), c = x > 0 ? RD : RK; I.g.fillStyle = j < 2 + hash(x, k, 2) * 2 ? lip : j < 6 ? soil : mix(n > .6 ? lt(c, .14) : n < .36 ? dk(c, .14) : c, '#8f93a8', j / dp * .5); I.g.fillRect(cx + x, Math.round(cy + e) + j, 1, 1); } } I.disc(0, 0, r, 0, (x, y) => t(x + 60, y + 60)); D[N[0]](I, -3, -3, N[0] === 'pine' ? 20 : 8, N[1], k + 3); if (k) D[N[2]](I, 7, 5, 5, N[1], k + 5); }, .2).c; };
  /* 빈 둘레를 잘라 둔다 */
  function crop(c) { const w = c.width, h = c.height, d = PX.ctx(c).getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < x0) return { c: null, dx: 0, dy: 0 }; const o = PX.cv(x1 - x0 + 1, y1 - y0 + 1); PX.ctx(o).drawImage(c, -x0, -y0); return { c: o, dx: x0 - TX - 1, dy: y0 - TY - 1 }; }

  /* 출렁다리: dir E(x 쪽) 또는 S(y 쪽), dz 는 건너편 섬과의 높이 차. 바닥과 앞난간을 따로 그려 사람이 그 사이를 걷는다 */
  /* side: 1 이면 관문까지의 앞쪽 반, 2 면 뒤쪽 반만 그린다 */
  function bridge(dir, broken, dz = 0, L = PITCH - TS, zone, side = 0) {
    const E = dir === 'E', long = L > 200, M = L / 2, SW = 2 * L + 90, SX = L + 45, SH = L / 2 + 200, SY = 110, gone = k => broken ? k > 30 && k < L - 22 || (side === 2 && k <= 30) || (side === 1 && k > 30) : side === 1 ? k > M + 14 : side === 2 ? k < M - 14 : false, zz = k => broken ? (k <= 30 ? -k * k / 60 : dz - (L - k) ** 2 / 40) : sagAt(k / L, dz, L);
    const at = (I, u, v, z) => E ? [I.CX + u - v, I.CY + Math.floor((u + v) / 2 - z)] : [I.CX + v - u, I.CY + Math.floor((u + v) / 2 - z)], dot = (I, u, v, z, c, w = 2, h = 1) => { const [x, y] = at(I, u, v, z); I.g.fillStyle = c; I.g.fillRect(x, y, w, h); };
    const rail = (I, v) => { for (const k of long && !broken ? (side === 1 ? [1, M - 17] : side === 2 ? [M + 15, L - 2] : [1, M - 17, M + 15, L - 2]) : side === 1 ? [1] : side === 2 ? [L - 2] : [1, L - 2]) { const z = zz(k); I.box(E ? k - 1 : v, E ? v : k - 1, Math.round(z) - 3, 3, 3, 16, WOOD); } for (let k = 0; k <= L; k++) { if (gone(k) || (long && !broken && Math.abs(k - M) < 16)) continue; const e = Math.min(1, Math.min(k, L - k, long && !broken ? Math.abs(k - M) - 15 : 99) / 26), r = zz(k) + 11 - (1 - (1 - e) ** 2) * 3; dot(I, k, v, r, '#d9b98c', 2, 1); dot(I, k, v, r - 1, '#8a5f45', 2, 1); if (k % 9 === 4) for (let j = 1; j < r - zz(k); j++) dot(I, k, v, zz(k) + j, '#b98a5e', 1, 1); } };
    /* 구역이 바뀌는 다리 가운데의 작은 돌섬과 관문 */
    const rest = long && !broken, zc = ZC[zone] || ZC.pro, mz = Math.round(zz(M)), gate = (I, front) => { const P = (k, v) => E ? [k, v] : [v, k], [px, py] = P(M - 2, front ? 13 : -17); I.box(px - 1, py - 1, mz, 6, 6, 3, '#cdbb95'); I.box(px, py, mz + 3, 4, 4, 41, '#e4d3b2'); I.box(px - 1, py - 1, mz + 44, 6, 6, 2, zc.c); I.ball(px + 2, py + 2, mz + 46, 2, GOLD); if (front) { const [bx, by] = P(M - 1, -13); I.box(bx, by, mz + 37, E ? 2 : 26, E ? 26 : 2, 4, zc.c); for (let v = -11; v < 13; v += 6) { const q = E ? [[M + 1, v, mz + 37], [M + 1, v + 5, mz + 37], [M + 1, v + 2.5, mz + 30]] : [[v, M + 1, mz + 37], [v + 5, M + 1, mz + 37], [v + 2.5, M + 1, mz + 30]]; I.poly(q, (v + 11) / 6 % 2 ? '#fbf3df' : zc.c); } } };
    const rock = I => { const [cx, cy] = at(I, M, 0, mz), W = 38; for (let x = -W; x <= W; x++) { const u = Math.abs(x) / W, e = Math.sqrt(1 - u * u) * W / 2, dp = (1 - u ** 1.5) * 44 + hash(x >> 1, L, 3) * 7 + 5; for (let j = 0; j < dp; j++) { const n = noise((x + j * .5) / 8, j / 11, 6), c = x > 0 ? zc.r[1] : zc.r[0]; I.g.fillStyle = j < 3 ? '#88a25f' : j < 9 ? '#8a6350' : mix(n > .6 ? lt(c, .14) : n < .36 ? dk(c, .14) : c, '#6d6f86', j / dp * .5); I.g.fillRect(Math.round(cx) + x, Math.round(cy + e) + j, 1, 1); } } const t = grass(G2); I.disc(E ? M : 0, E ? 0 : M, 27, mz, (x, y) => t(x + 60, y + 60)); };
    const deck = sheet(SW, SH + 80, SX, SY, I => { if (rest) { rock(I); gate(I, false); } rail(I, -7); for (let k = -2; k <= L + 1; k++) { if (gone(k) || (k % 6 === 5 && k > 3 && k < L - 4)) continue; const n = Math.floor(k / 6), c = ['#c9a27a', '#d9b98c', '#b98f66'][Math.floor(hash(n, 2, 8) * 3)], z = zz(Math.max(0, Math.min(L, k))); for (let v = 7; v >= -7; v--) { dot(I, k, v, z - 2, '#6b4a3a'); } for (let v = -7; v <= 7; v++) dot(I, k, v, z, v === 7 ? dk(c, .2) : k % 6 === 0 ? lt(c, .22) : c); } }, .3);
    return { deck, front: sheet(SW, SH + 80, SX, SY, I => { rail(I, 8); if (rest) gate(I, true); }, .3) };
  }

  /* 도감·첫 화면용: 타일 한 장을 통째로 */
  function shot(id, on, shut) { const t = build(id, on, shut), c = PX.cv(TW, GH), g = PX.ctx(c); g.drawImage(t.gnd, 0, 0); for (const o of [...t.objs].sort((a, b) => a.box[0] + a.box[1] + a.box[2] + a.box[3] - b.box[0] - b.box[1] - b.box[2] - b.box[3])) if (o.c) g.drawImage(o.c, TX + o.dx, TY + o.dy); return c; }
  window.TILE = { TS, PITCH, PA, TW, TH, TX, TY, GRID, ROUTE, LINKS, LOOK, FARP, ZONE, ZC, org, build, bridge, shot, G2, GH, RISE, sagAt, inside, islet, FALL };
})();

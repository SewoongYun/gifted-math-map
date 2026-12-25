/* 건물 안: 잘라 놓은 상자 같은 육각 방 열 곳. 방마다 쓰는 색을 정해 두고, 불이 켜지면(A) 강조색이 바뀐다 */
(() => {
  const { pencil, sheet, dk, lt, hash, noise, mix, FOL } = ISO;
  /* S: 바닥 한 변. MID: 가운데 체험물을 앞으로 민 만큼, STEP: 계단이 시작하는 자리 */
  const S = 190, WH = 106, VW = 440, VH = 364, CX = 220, CY = 120, MID = 24, STEP = 108;
  const INK = '#2f2b2a', CR = '#fbf3df', WOOD = '#8a5f45', DARK = '#5a3b32', TAN = '#c9a87c';
  const val = (c, u, v) => typeof c === 'function' ? c(u, v) : c;

  /* ── 벽에 칠하기: u 는 뒤 모서리에서 잰 가로, v 는 바닥에서 잰 높이 ── */
  function wallPen(I, side) {
    const L = side === 'L', shade = c => L ? c : dk(c, .1);
    const w = {
      side, I,
      r(u, v, ww, h, c, raw) { for (let i = Math.max(0, Math.round(u)); i < Math.min(S, Math.round(u + ww)); i++) { const sx = L ? CX - 1 - i : CX + i, b = CY + (i >> 1); for (let j = Math.max(0, Math.round(v)); j < Math.min(WH, Math.round(v + h)); j++) { const k = val(c, i - Math.round(u), j - Math.round(v)); if (k) { I.g.fillStyle = raw ? k : shade(k); I.g.fillRect(sx, b - 1 - j, 1, 1); } } } return w; },
      all(c) { return w.r(0, 0, S, WH, c); },
      /* 벽에 붙은 상자: u 자리, 튀어나온 만큼 d */
      box(u, v, ww, h, d, c, o) { if (L) I.box(0, u, v, d, ww, h, c, o); else I.box(u, 0, v, ww, d, h, c, o); return w; },
      /* 벽 앞 바닥 자리 → [x, y] */
      at(u, off) { return L ? [off, u] : [u, off]; },
      win(u, v, ww, h, o) {
        const f = o.f || CR, n = o.n || 2, m = o.m || 1, t = o.t || 3;
        w.r(u - 1, v - 1, ww + 2, h + 2, dk(f, .4)); w.r(u, v, ww, h, f); const cw = (ww - t * (n + 1)) / n, ch = (h - t * (m + 1)) / m;
        for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) { const x0 = Math.round(t + a * (cw + t)), y0 = Math.round(t + b * (ch + t)); w.r(u + x0, v + y0, Math.round(cw), Math.round(ch), (i, j) => val(o.see, i + x0, j + y0), true); w.r(u + x0, v + y0 + Math.round(ch) - 1, Math.round(cw), 1, dk(f, .3)); }
        w.r(u - 2, v - 3, ww + 4, 3, lt(f, .2)); w.r(u - 2, v - 4, ww + 4, 1, dk(f, .3)); return w;
      },
      frame(u, v, ww, h, f, c) { return w.r(u - 1, v - 1, ww + 2, h + 2, dk(f, .35)).r(u, v, ww, h, f).r(u + 2, v + 2, ww - 4, h - 4, c); },
      shelf(u, v, ww, c, items, d = 8) {
        w.r(u + 1, v - 3, ww, 3, dk(c, .35)); w.box(u, v, ww, 2, d, c);
        let k = u + 2; for (const [iw, ih, ic, gap = 1] of items) { if (k + iw > u + ww) break; const [x, y] = w.at(k, 2); I.box(x, y, v + 2, L ? 4 : iw, L ? iw : 4, ih, ic); k += iw + gap; } return w;
      }
    };
    return w;
  }

  /* ── 창밖 ── */
  const outside = (sky, F, horizon, seed) => (i, j) => { const e = horizon + noise(i / 6, 1, seed) * 12; if (j > e) return j > e + 16 && noise(i / 9, j / 4, seed + 5) > .66 ? '#ffffff' : sky; const k = noise(i / 2.4, j / 2.4, seed + 2) + (j - e) * .012; return F[k > .72 ? 0 : k > .5 ? 1 : k > .3 ? 2 : 3]; };
  const seaView = (sky, sea) => (i, j) => j > 17 ? (noise(i / 8, j / 3, 4) > .68 ? '#ffffff' : sky) : j === 17 ? lt(sea, .5) : hash(i >> 1, j, 3) > .9 ? lt(sea, .5) : j < 6 ? dk(sea, .1) : sea;

  /* ── 바닥 무늬 ── */
  const planks = (c, w = 10, dir = 'x') => (x, y) => { if (dir === 'y') [x, y] = [y, x]; const row = y / w | 0, off = row * 37 % 50; if (y % w < 1) return dk(c, .28); if ((x + off) % 50 < 1) return dk(c, .24); const k = hash(row, (x + off) / 50 | 0, 7); return hash(x / 7 | 0, row, 9) > .93 ? dk(c, .08) : k > .66 ? lt(c, .1) : k < .3 ? dk(c, .1) : c; };
  const tiles = (a, b, w = 12) => (x, y) => x % w < 1 || y % w < 1 ? mix(a, b, .5) : ((x / w | 0) + (y / w | 0)) % 2 ? a : b;
  const slabs = (c, w = 20) => (x, y) => { const r = y / w | 0, o = r % 2 * w / 2; if (y % w < 1 || (x + o) % w < 1) return dk(c, .22); const k = hash((x + o) / w | 0, r, 3); return hash(x | 0, y | 0, 2) > .985 ? dk(c, .16) : k > .6 ? lt(c, .14) : k < .3 ? dk(c, .07) : c; };
  /* ── 벽 무늬 ── */
  const boards = (c, w = 9) => (u, v) => u % w < 1 ? dk(c, .22) : u % w < 2 ? lt(c, .12) : hash(u / w | 0, 1, 5) > .6 ? dk(c, .05) : c;
  const logs = (c, h = 9) => (u, v) => v % h < 1 ? dk(c, .28) : v % h > h - 2 ? lt(c, .12) : hash(u / 23 | 0, v / h | 0, 4) > .66 ? dk(c, .07) : c;
  const brick = (c, m) => (u, v) => { const r = v / 6 | 0; if (v % 6 < 1 || (u + r % 2 * 6) % 12 < 1) return m || dk(c, .2); const k = hash((u + r % 2 * 6) / 12 | 0, r, 8); return k > .8 ? lt(c, .14) : k < .16 ? dk(c, .12) : c; };
  const stone = c => (u, v) => { const r = v / 11 | 0, o = r % 2 * 9; if (v % 11 < 1 || (u + o) % 18 < 1) return dk(c, .16); const k = hash((u + o) / 18 | 0, r, 6); return v % 11 > 9 ? lt(c, .2) : k > .72 ? lt(c, .1) : k < .22 ? dk(c, .07) : c; };
  const plain = c => (u, v) => hash(u >> 1, v >> 1, 3) > .985 ? dk(c, .06) : c;
  const wains = (top, low, h = 34) => (u, v) => v >= h + 3 ? val(top, u, v) : v >= h ? lt(low, .2) : u % 13 < 1 || u % 13 > 11 ? dk(low, .16) : v < 6 ? dk(low, .2) : v === h - 1 ? dk(low, .3) : low;

  /* 깔개 */
  const rug = (w, d, a, b, c) => (x, y) => { const e = Math.min(x, y, w - x, d - y); if (e < 2) return c; if (e < 4) return a; if (e < 6) return ((x + y) / 3 | 0) % 2 ? b : c; const m = Math.abs((x + 200 - w / 2) % 20 - 10) + Math.abs((y + 200 - d / 2) % 20 - 10); return m < 3 ? c : m < 6 ? b : a; };

  /* ── 소품 ── */
  const T = {
    pot(I, x, y, z, r, pot, F, seed, h = 14, n = 7) { I.cyl(x, y, z, r, r * 1.5 | 0, pot, { t: dk(pot, .5) }); const [cx, cy] = I.pr(x, y, z + (r * 1.5 | 0)).map(Math.round); for (let i = 0; i < n; i++) { const a = -Math.PI * (.08 + .84 * i / (n - 1)), l = h * (.7 + .4 * hash(i, seed, 1)), ex = cx + Math.cos(a) * l * .9, ey = cy + Math.sin(a) * l; I.P.line(cx, cy, ex, ey, F[2]); I.leaf(Math.round(ex), Math.round(ey), 3, F, seed + i, .7); I.leaf(Math.round((cx + ex) / 2), Math.round((cy + ey) / 2), 2, F, seed + i + 9, .8); } },
    blade(I, x, y, z, r, pot, F, seed, h = 26) { I.cyl(x, y, z, r, r * 1.6 | 0, pot, { t: dk(pot, .5) }); const [cx, cy] = I.pr(x, y, z + (r * 1.6 | 0)).map(Math.round); for (let i = 0; i < 8; i++) { const k = (i - 3.5) / 3.5, l = h * (1 - Math.abs(k) * .4) * (.85 + .3 * hash(i, seed, 2)); I.P.line(cx + k * r * .7, cy, cx + k * r * 2, cy - l, F[1 + i % 3], 2); I.P.line(cx + k * r * .7, cy, cx + k * r * 2, cy - l, F[i % 2]); } },
    vine(w, u, v, len, F, seed) { const I = w.I, [x, y] = w.at(u, 2); const [cx, cy] = I.pr(x, y, v).map(Math.round); for (let i = 0; i < 6; i++) { let px = cx - 5 + i * 2; for (let j = 0; j < len * (.5 + .5 * hash(i, seed, 3)); j++) { px += hash(i, j >> 2, seed) > .5 ? .25 : -.25; I.P.p(px, cy + j, F[(j >> 1) % 3 + 1]); if (j % 3 === i % 3) I.P.r(px - 1, cy + j, 3, 1, F[j % 2]); } } I.leaf(cx, cy, 6, F, seed, .6); },
    hang(I, x, y, z, len, c, on, kind) { const [cx, cy] = I.pr(x, y, z).map(Math.round); I.P.r(cx, cy - len, 1, len, INK); if (kind === 'bulb') { I.P.r(cx - 1, cy, 3, 2, DARK).ell(cx, cy + 4, 2, 3, on ? '#ffe9a8' : '#cfc6ac'); if (on) I.P.p(cx, cy + 4, '#fff'); } else { I.P.poly([[cx - 2, cy], [cx + 3, cy], [cx + 9, cy + 8], [cx - 8, cy + 8]], c); I.P.poly([[cx + 1, cy], [cx + 3, cy], [cx + 9, cy + 8], [cx + 3, cy + 8]], dk(c, .22)); I.P.r(cx - 7, cy + 8, 16, 1, on ? '#ffe9a8' : dk(c, .4)); if (on) I.P.r(cx - 4, cy + 9, 10, 1, '#fff6d6'); } },
    table(I, x, y, w, d, h, c) { for (const [a, b] of [[1, 1], [w - 4, 1], [1, d - 4], [w - 4, d - 4]]) I.box(x + a, y + b, 0, 3, 3, h - 3, dk(c, .22)); I.box(x, y, h - 3, w, d, 3, c); },
    stool(I, x, y, r, h, c) { const [cx, cy] = I.pr(x, y, 0).map(Math.round); for (const i of [-4, 0, 4]) I.P.r(cx + i, cy - h, 1, h + (i ? 0 : 2), dk(c, .4)); I.cyl(x, y, h - 2, r, 2, c); },
    barrel(I, x, y, z, r, h, c, top) { I.cyl(x, y, z, r, h, c, { side: (k, v) => v === 2 || v === h - 3 ? dk('#7d7a70', .2) : Math.abs(k * 4 % 1) < .12 ? dk(c, .3) : k > .5 ? dk(c, .2) : k < -.2 ? lt(c, .12) : c, t: top || lt(c, .2) }); },
    crate(I, x, y, z, s, c) { const f = (u, v) => u < 2 || v < 2 || u > s - 3 || v > s - 3 ? lt(c, .16) : Math.abs(u - v) < 2 ? lt(c, .08) : dk(c, .2); I.box(x, y, z, s, s, s, c, { l: f, r: (u, v) => dk(f(u, v), .2), t: (u, v) => u % 5 < 1 ? dk(c, .1) : lt(c, .24) }); },
    books(I, x, y, z, w, d, cols, n) { for (let i = 0; i < n; i++) I.box(x + hash(i, x, 1) * 2, y + hash(i, y, 2) * 2, z + i * 3, w - (i % 2) * 2, d - (i % 3), 3, cols[i % cols.length], { r: (u, v) => v === 1 ? CR : dk(cols[i % cols.length], .2) }); },
    dice(I, x, y, z, s, c, n, pip = INK) { const at = { 1: [[.5, .5]], 2: [[.25, .25], [.75, .75]], 3: [[.22, .22], [.5, .5], [.78, .78]], 5: [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], 6: [[.25, .2], [.25, .5], [.25, .8], [.75, .2], [.75, .5], [.75, .8]] }; const f = (m, col) => (u, v) => at[m].some(([a, b]) => Math.hypot(u + .5 - a * s, v + .5 - b * s) < s * .13) ? pip : col; I.box(x, y, z, s, s, s, c, { t: f(n[0], lt(c, .3)), l: f(n[1], c), r: f(n[2], dk(c, .18)) }); }
  };
  const BK = ['#b9603c', '#5f7d4c', '#c9a87c', '#4e5d59', '#d65442', '#a7a04f', '#8a5f45', '#e9dcc0'];
  const row = (n, seed, cols = BK, lo = 8, hi = 13) => Array.from({ length: n }, (_, i) => [2 + (hash(i, seed, 1) * 3 | 0), lo + (hash(i, seed, 2) * (hi - lo) | 0), cols[hash(i, seed, 3) * cols.length | 0], hash(i, seed, 4) > .85 ? 4 : 0]);
  const bookcase = (w, u, ww, h, c, seed, cols) => { const n = Math.floor((h - 4) / 17); w.box(u, 0, ww, h, 10, c, { [w.side === 'L' ? 'r' : 'l']: (i, j) => { const uu = i, s = (j - 3) % 17, r = (j - 3) / 17 | 0; if (uu < 2 || uu > ww - 3 || j < 3 || r >= n || s >= 14) return s === 14 ? lt(c, .2) : w.side === 'L' ? dk(c, .1) : c; const k = uu / 3 | 0, bh = 8 + hash(k, r, seed) * 5; if (s >= bh || hash(k, r, seed + 4) > .93) return dk(c, .5); const b = (cols || BK)[hash(k, r, seed + 1) * (cols || BK).length | 0]; return uu % 3 === 0 ? dk(b, .28) : s === 3 && hash(k, r, 9) > .5 ? lt(b, .5) : b; } }); };

  /* ── 가운데 체험물 ── 자리 (42..78)² ── */
  const TOY = {
    truss(I, A) { T.table(I, 38, 46, 44, 30, 17, '#b98a5e'); const z = 17, ln = (a, b, c) => { I.line([a[0], 60, z + a[1]], [b[0], 60, z + b[1]], dk(c, .35), 3); I.line([a[0], 60, z + a[1] + 1], [b[0], 60, z + b[1] + 1], c, 2); }, W1 = '#e2bf8a'; ln([42, 1], [58, 1], W1); ln([42, 1], [48, 25], W1); ln([58, 1], [64, 25], W1); ln([48, 25], [64, 25], W1); ln([66, 1], [82, 1], W1); ln([66, 1], [74, 27], W1); ln([82, 1], [74, 27], W1); for (const p of [[42, 1], [58, 1], [48, 25], [64, 25], [66, 1], [82, 1], [74, 27]]) I.ball(p[0], 60, z + p[1] - 1, 2, A ? '#8cc3a9' : '#d65442'); I.box(40, 70, 17, 10, 4, 1, CR); },
    temple(I, A) { I.box(38, 38, 0, 44, 44, 5, '#cdbb95'); I.box(43, 43, 5, 34, 34, 7, '#dccda9'); I.box(43, 43, 12, 34, 34, 2, '#ece0c2'); const ps = [[50, 70], [60, 60], [70, 50]], D = ['#5f7d4c', '#a7a04f', '#dd8d4c', '#d65442', '#8cc3a9']; ps.forEach(([x, y], i) => { const [cx, cy] = I.pr(x, y, 14).map(Math.round); I.P.r(cx - 1, cy - 32, 2, 32, '#8a5f45').r(cx, cy - 32, 1, 32, '#5a3b32'); if (!i) for (let k = 0; k < 5; k++) I.cyl(x, y, 14 + k * 5, 8 - k * 1.3, 4, D[k]); I.P.ell(cx, cy - 32, 1, 1, '#f0d27a'); }); },
    clinic(I, A) { T.table(I, 38, 38, 44, 44, 13, '#c9a87c'); I.flat(41, 41, 38, 38, 13, (x, y) => (Math.abs(x - 19) < 2 || Math.abs(y - 19) < 2) ? '#e9dcc0' : hash(x | 0, y | 0, 4) > .9 ? '#a9bd7c' : '#93ab6b'); [[44, 44, '#d65442'], [64, 44, '#d65442'], [44, 64, '#4e7f86'], [64, 64, '#d65442']].forEach(([x, y, c], i) => { I.box(x, y, 13, 11, 10, 7, CR, { r: (u, v) => u > 3 && u < 7 && v < 5 ? (A ? '#ffdf8a' : '#5a3b32') : dk(CR, .16) }); I.gable(x, y, 20, 11, 10, 6, c, { wall: CR, o: 1 }); }); const [cx, cy] = I.pr(60, 60, 30).map(Math.round); I.P.r(cx, cy, 1, 12, DARK).r(cx - 4, cy - 6, 9, 7, CR).r(cx - 1, cy - 5, 3, 5, '#d65442').r(cx - 2, cy - 4, 5, 3, '#d65442'); },
    market(I, A) { I.box(38, 38, 0, 44, 44, 14, '#5a3b32'); I.box(36, 36, 14, 48, 48, 3, '#8a5f45', { t: (u, v) => Math.min(u, v, 48 - u, 48 - v) < 4 ? '#a87650' : hash(u | 0, v | 0, 5) > .94 ? '#527a5a' : '#45694e' }); T.dice(I, 42, 52, 17, 15, CR, [6, 5, 3], '#d65442'); T.dice(I, 62, 46, 17, 11, '#e9dcc0', [1, 2, 5]); T.dice(I, 66, 66, 17, 9, '#d65442', [3, 6, 2], CR); for (let i = 0; i < 4; i++) I.cyl(46, 78, 17 + i * 2, 3, 1, '#e8b84a'); },
    barn(I, A) { const w = A ? '#8fd6cf' : '#8db8a8'; I.disc(60, 60, 25, 0, '#b89a72'); I.disc(60, 60, 23, 0, (x, y) => { const k = Math.hypot(x, y); return k > 21 ? dk(w, .3) : hash(x / 3 | 0, y | 0, 5) > .93 ? lt(w, .6) : k > 17 ? dk(w, .12) : w; }); for (let i = 0; i < 30; i++) { const a = hash(i, 1, 2) * 6.28, r = hash(i, 2, 2) * 21; const [sx, sy] = I.pr(60 + Math.cos(a) * r, 60 + Math.sin(a) * r); I.P.r(sx, sy, 2, 1, '#e8b84a'); } for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; I.ball(60 + Math.cos(a) * 25, 60 + Math.sin(a) * 25, -1, 3 + i % 2, i % 3 ? '#a79f8c' : '#8f8978'); } T.barrel(I, 86, 78, 0, 6, 8, '#a87650', '#e8b84a'); },
    harbor(I, A) { I.box(40, 40, 0, 40, 40, 10, '#6b4a3a', { l: (u, v) => u % 10 < 1 ? '#4a322a' : '#7a5542', r: (u, v) => u % 10 < 1 ? '#3a2824' : '#5f4236' }); I.box(38, 38, 10, 44, 44, 3, '#c9a87c'); I.flat(41, 41, 38, 38, 13, (x, y) => { const s = A ? '#9fd4d6' : '#a9c0b8'; return noise(x / 9, y / 9, 8) > .52 ? '#e0cf9f' : hash(x / 2 | 0, y | 0, 3) > .93 ? CR : s; }); for (let i = 0; i < 13; i++) { const x = 45 + hash(i, 1, 6) * 30, y = 45 + hash(i, 2, 6) * 30, c = i % 3 ? '#d65442' : '#4e7f86'; I.cyl(x, y, 13, 1.6, 5, c); I.ball(x, y, 18, 2, '#f0d2a8'); } const [cx, cy] = I.pr(60, 60, 34).map(Math.round); I.P.r(cx - 12, cy - 10, 25, 13, INK).r(cx - 11, cy - 9, 23, 11, CR).poly([[cx - 3, cy + 2], [cx + 4, cy + 2], [cx - 2, cy + 8]], CR); for (const i of [-6, 0, 6]) I.P.r(cx + i - 1, cy - 5, 3, 3, INK); },
    works(I, A) { I.box(40, 40, 0, 40, 40, 6, '#4e5d59'); I.box(43, 43, 6, 34, 34, 2, '#a7a04f'); I.box(48, 50, 8, 24, 20, 20, '#8fa39a', { l: (u, v) => u < 2 || v < 2 || u > 21 ? '#6f837b' : v > 12 ? '#8fa39a' : (u - 8) ** 2 + (v - 7) ** 2 < 9 ? '#d65442' : u > 13 && v % 4 < 2 ? '#5a6b65' : '#a9bbb0' }); I.box(45, 48, 28, 30, 24, 20, '#c3d0c2', { l: (u, v) => { if (u < 3 || u > 26 || v < 4 || v > 16) return '#a9bbb0'; const e = Math.min(Math.hypot(u - 9.5, v - 10), Math.hypot(u - 20.5, v - 10)); return e < 2.6 ? (A ? '#ffe08a' : '#c5ece4') : v === 6 && u > 10 && u < 20 ? '#8cc3a9' : '#2f3f3b'; } }); const [cx, cy] = I.pr(60, 60, 48).map(Math.round); I.P.r(cx, cy - 10, 1, 10, INK).ell(cx, cy - 12, 2, 2, A ? '#ffdf6a' : '#d65442'); I.cyl(78, 56, 14, 3, 12, '#8fa39a'); },
    hq(I, A) { I.cyl(60, 60, 0, 6, 14, DARK); I.cyl(60, 60, 14, 25, 3, '#a87650', { t: '#c08e62' }); I.flat(44, 46, 26, 26, 17, (x, y) => x < 1 || y < 1 || x > 25 || y > 25 ? '#c9b48a' : (y | 0) % 5 === 0 ? '#d5c49c' : CR); const [cx, cy] = I.pr(60, 60, 18).map(Math.round); I.P.line(cx - 8, cy + 1, cx + 2, cy - 4, '#d65442').line(cx + 2, cy - 4, cx + 7, cy + 2, '#4e7f86'); for (const [x, y, z] of [[70, 50, 17], [74, 64, 17]]) I.box(x, y, z, 9, 8, 3, '#dd9c56', { t: (u, v) => Math.min(u, v, 9 - u, 8 - v) < 1.4 ? '#a8632f' : '#f0d27a' }); I.box(68, 74, 17, 6, 4, 1, CR); I.cyl(48, 76, 17, 3, 5, '#8cc3a9', { in: '#5a3b32' }); },
    archive(I, A) { I.box(36, 42, 0, 48, 34, 15, '#6b4a3a', { l: (u, v) => u % 16 < 1 || v > 13 ? '#4a322a' : v > 6 && v < 9 && Math.abs(u % 16 - 8) < 2 ? '#e8b84a' : '#7a5542' }); I.box(34, 40, 15, 52, 38, 3, '#a87650', { t: (u, v) => Math.min(u, v, 52 - u, 38 - v) < 3 ? '#b98a5e' : '#5f7d4c' }); I.flat(42, 46, 24, 26, 18, (x, y) => { if (x < 1 || y < 1 || x > 23 || y > 25) return '#cbb98f'; const c = x / 6 | 0, h = [10, 16, 8, 20][c]; return x % 6 > 1 && y > 24 - h && y < 24 ? ['#d65442', '#4e7f86', '#a7a04f', '#dd8d4c'][c] : CR; }); T.books(I, 72, 46, 18, 9, 11, ['#d65442', '#a7a04f', '#4e5d59'], 3); const [cx, cy] = I.pr(76, 68, 18).map(Math.round); I.P.r(cx - 3, cy - 1, 7, 2, '#e8b84a').r(cx, cy - 13, 1, 12, '#c98a2b').poly([[cx - 5, cy - 12], [cx + 6, cy - 12], [cx + 3, cy - 18], [cx - 2, cy - 18]], '#5f7d4c').r(cx - 5, cy - 12, 11, 1, A ? '#fff0b0' : '#3f5a42'); },
    light(I, A) { I.cyl(60, 60, 0, 21, 5, '#d8ccb0', { t: '#ece0c2' }); I.cyl(60, 60, 5, 12, 9, '#d65442', { side: (k, v) => v > 2 && v < 6 ? CR : k > .4 ? '#a83f36' : '#d65442' }); I.cyl(60, 60, 14, 9, 24, A ? '#ffe9a0' : '#bfe0dc', { side: (k, v) => Math.abs(k * 3 % 1) < .1 ? '#5a6b65' : v % 8 === 0 ? '#8fa39a' : A ? (Math.abs(k) < .4 ? '#fffbe6' : '#ffe08a') : (k < -.3 ? '#e6f5f0' : '#b4d6d0'), t: '#4e5d59' }); I.cone(60, 60, 39, 11, 12, '#d65442'); const [cx, cy] = I.pr(60, 60, 51).map(Math.round); I.P.ell(cx, cy, 2, 2, '#e8b84a'); }
  };

  /* ── 방 열 곳 ── pal: 쓰는 색 띠 / L·R: 벽 / F: 바닥 / bg: 벽 쪽 가구 / ob: 앞에 서는 것 [깊이, 그리기] ── */
  const R = {
    truss: A => { const G = A ? '#5f9c88' : '#3f5145', b = '#a87650'; return {
      pal: [CR, '#e2bf8a', '#c9a87c', b, DARK, INK, '#a7a04f', '#5f7d4c', G, A ? '#c5ece4' : '#d65442'],
      L: wains(plain('#d9b98c'), b), R: (u, v) => v > 97 ? b : u % 15 < 1 || v % 15 < 1 ? lt(G, .14) : G, F: planks('#9b6d4e'),
      rug: [28, 80, 62, 30, '#4e5d59', '#c9a87c', '#3a4543'],
      bg(I, L, Rw) {
        L.win(24, 46, 44, 40, { f: '#e9dcc0', n: 3, see: outside(A ? '#c5ece4' : '#f4f1e4', FOL.olive, 10, 3) });
        L.frame(80, 52, 22, 28, DARK, (u, v) => (u + v) % 9 < 1 ? '#e2bf8a' : '#8cc3a9');
        /* 설계도 칠판 */
        Rw.frame(28, 42, 62, 44, b, (u, v) => { const w = '#f1e9d2', x = u - 6, y = v - 8, k = 11; if (y === 0 && x >= 0 && x <= 44 || y === 14 && x >= 5 && x <= 39) return w; if (x >= 0 && x <= 44 && y > 0 && y < 14) { const m = x % k, d = y * k / 28; if (Math.abs(m - d) < .6 || Math.abs(m - (k - d)) < .6) return w; } if (y > 19 && y < 27 && u > 8 && u < 30 && (v % 3 === 0)) return mix(w, G, .4); return dk(G, .28); });
        Rw.shelf(98, 56, 20, b, [[4, 7, '#d65442'], [3, 10, '#c9a87c'], [5, 5, '#a7a04f']]);
        Rw.r(28, 38, 62, 2, DARK); for (let i = 0; i < 5; i++) Rw.r(34 + i * 11, 26 - i % 2 * 3, 2, 12 + i % 2 * 3, i % 2 ? '#c9a87c' : '#8fa39a').r(32 + i * 11, 24 - i % 2 * 3, 6, 4, i % 2 ? '#d65442' : '#6f837b');
        I.box(0, 0, 0, 16, 16, 3, DARK); for (let i = 0; i < 6; i++) I.box(2 + i % 3 * 4, 2 + (i / 3 | 0) * 5, 3, 3, 3, 46 + hash(i, 2, 2) * 28, i % 2 ? '#c9a87c' : '#e2bf8a');
      },
      ob: [[30, I => T.crate(I, 3, 26, 0, 13, '#b98a5e')], [112, I => T.pot(I, 8, 108, 0, 6, '#b9603c', FOL.olive, 4, 17)]],
      lamps: [[44, 50, 84, 40, '#4e5d59'], [76, 74, 74, 50, '#4e5d59']] }; },

    temple: A => { const s = '#dccda9', c = A ? '#4e8f86' : '#b9473a'; return {
      pal: [CR, '#ece0c2', s, '#b89a72', '#8a5f45', INK, '#a7a04f', '#5f7d4c', c, '#e8b84a'],
      L: stone(s), R: stone('#d2c29c'), F: slabs('#cdbb95'), rug: [84, 40, 26, 72, c, '#e8b84a', dk(c, .3)],
      bg(I, L, Rw) {
        for (const [w, u] of [[L, 26], [L, 66]]) { w.r(u - 3, 24, 34, 58, dk(s, .12)); w.r(u, 26, 28, 60, (i, j) => { const top = 44 + Math.sqrt(Math.max(0, 196 - (i - 14) ** 2)); return j < top ? outside(A ? '#c5ece4' : '#f7eedb', FOL.olive, 16, u)(i, j) : j < top + 2 ? '#b89a72' : null; }, true); w.r(u - 3, 22, 34, 3, CR); w.r(u + 13, 26, 2, 56, s); }
        Rw.r(34, 12, 54, 78, (u, v) => { const e = Math.min(u, 53 - u), k = 16 + Math.sin(v / 78 * 3) * 3; if (v > 73) return u % 3 ? '#e8b84a' : '#c98a2b'; if (e < k) return u % 6 < 1 ? dk(c, .3) : u % 6 < 3 ? lt(c, .12) : c; const m = Math.hypot(u - 27, v - 40); return m < 9 ? (m < 6 ? '#e8b84a' : '#c98a2b') : v < 8 ? null : (u + v) % 11 < 1 ? dk(s, .24) : dk(s, .14); });
        for (const u of [14, 100]) { Rw.box(u, 0, 13, 8, 10, '#ece0c2'); Rw.box(u + 2, 8, 9, 82, 7, '#e4d6b3', { l: (i, j) => i % 3 < 1 ? '#c9b48a' : '#ece0c2' }); Rw.box(u - 1, 90, 15, 8, 10, '#ece0c2'); }
        L.box(102, 0, 13, 7, 10, '#ece0c2'); L.box(104, 7, 9, 82, 7, '#e4d6b3', { r: (i, j) => i % 3 < 1 ? '#b8a47c' : '#d5c49c' }); L.box(101, 89, 15, 8, 10, '#ece0c2');
        T.vine(L, 60, 98, 30, FOL.olive, 3); T.vine(Rw, 8, 100, 40, FOL.green, 6);
      },
      ob: [[110, I => T.blade(I, 9, 101, 0, 6, '#b9603c', FOL.olive, 4, 28)], [18, I => { T.barrel(I, 9, 9, 0, 6, 12, '#b89a72', '#e8b84a'); }]],
      lamps: [] , fire: [[12, 30, 26], [30, 12, 26]] }; },

    clinic: A => { const m = A ? '#a9dccf' : '#c98f70'; return {
      pal: ['#ffffff', CR, '#e9dcc0', '#d9c7a3', '#b89a72', WOOD, INK, '#86a05a', m, '#d65442'],
      L: wains(boards('#f4eddb', 7), '#e4d8bd', 30), R: wains(boards('#f4eddb', 7), '#e4d8bd', 30), F: tiles('#efe4cb', m, 12), rug: [84, 34, 24, 70, '#5f8f7d', CR, '#4a7264'],
      bg(I, L, Rw) {
        L.win(22, 44, 34, 42, { f: '#ffffff', n: 2, m: 2, t: 2, see: outside(A ? '#c5ece4' : '#ffffff', FOL.green, 12, 7) });
        L.shelf(66, 66, 46, '#c9a87c', [[4, 8, '#8cc3a9', 2], [3, 11, '#5f7d4c', 2], [5, 6, '#d65442', 2], [3, 9, '#e8b84a', 2], [4, 12, '#8cc3a9', 2], [5, 7, CR, 2]]);
        L.shelf(66, 46, 46, '#c9a87c', [[6, 6, '#e9dcc0', 2], [3, 10, '#4e7f86', 2], [3, 10, '#4e7f86', 2], [5, 8, '#a7a04f', 2], [4, 6, '#d65442', 2]]);
        Rw.r(14, 34, 38, 54, (u, v) => { const e = u % 7; return v > 50 ? '#b89a72' : e < 1 ? '#c3d6c8' : e < 3 ? '#e6f0e4' : '#d5e4d6'; });
        Rw.frame(68, 56, 26, 26, '#b89a72', (u, v) => Math.abs(u - 12.5) < 3.2 && Math.abs(v - 12.5) < 9 || Math.abs(v - 12.5) < 3.2 && Math.abs(u - 12.5) < 9 ? '#d65442' : '#ffffff');
        Rw.r(100, 50, 14, 30, (u, v) => v % 5 === 0 ? '#b9a987' : '#fffaf0');
        I.box(12, 2, 0, 46, 20, 9, '#c9a87c'); I.box(12, 2, 9, 46, 20, 6, '#ffffff'); I.box(28, 1, 15, 31, 22, 2, m); I.box(14, 5, 15, 10, 14, 3, CR);
      },
      ob: [[110, I => T.pot(I, 9, 102, 0, 6, '#ffffff', FOL.green, 2, 18)], [14, I => { I.box(2, 2, 0, 10, 10, 20, '#e9dcc0'); T.pot(I, 7, 7, 20, 4, '#b9603c', FOL.green, 8, 11); }]],
      lamps: [[60, 60, 84, 40, '#ffffff']] }; },

    market: A => { const r = A ? '#4e9a94' : '#c94a3b'; return {
      pal: [CR, '#e9dcc0', '#c9a87c', WOOD, DARK, INK, '#45694e', '#a7a04f', r, '#e8b84a'],
      L: (u, v) => v < 8 ? dk(r, .4) : v % 40 === 8 ? dk(r, .2) : u % 40 < 1 ? dk(r, .12) : r, R: (u, v) => v < 8 ? dk(r, .4) : u % 40 < 1 ? dk(r, .12) : r, F: planks('#4a3a35', 12), rug: [30, 84, 72, 26, '#e8b84a', r, dk(r, .4)],
      bg(I, L, Rw) {
        const st = (u, v) => (u / 8 | 0) % 2 ? CR : dk(r, .12);
        for (const w of [L, Rw]) { w.r(10, 78, 108, 20, (u, v) => { const e = Math.abs(u % 8 - 4); return v < 5 && e > v ? null : st(u, v); }); w.r(10, 97, 108, 2, DARK); }
        L.shelf(18, 54, 48, WOOD, [[6, 8, '#a7a04f', 2], [6, 10, CR, 2], [5, 7, '#e8b84a', 2], [7, 9, '#4e7f86', 2], [6, 6, '#a7a04f', 2]]);
        L.shelf(18, 32, 48, WOOD, [[8, 6, '#c9a87c', 2], [5, 11, '#5f7d4c', 2], [5, 11, '#b9603c', 2], [9, 7, CR, 2], [5, 9, '#e8b84a', 2]]);
        L.frame(80, 38, 28, 30, '#c9a87c', (u, v) => { const k = Math.hypot(u - 12, v - 13); return k < 9 ? (k < 7 && ((u / 3 | 0) + (v / 3 | 0)) % 2 ? '#e8b84a' : CR) : dk(r, .4); });
        Rw.frame(26, 40, 24, 30, DARK, (u, v) => v < 9 + (noise(u / 5, 1, 3) * 9) ? '#5f7d4c' : '#f0d27a');
        Rw.r(64, 0, 44, 70, (u, v) => u % 5 < 1 ? '#8f7d55' : u % 5 < 3 ? '#e0cf9f' : '#cdb985'); Rw.r(62, 70, 48, 2, DARK);
        T.barrel(I, 9, 32, 0, 6, 10, '#c9a87c', '#d65442'); T.barrel(I, 9, 19, 0, 6, 10, '#c9a87c', '#86a05a'); T.barrel(I, 36, 11, 0, 6, 10, '#c9a87c', '#e8b84a');
        for (const [x, y, c] of [[9, 32, '#d65442'], [9, 19, '#86a05a'], [36, 11, '#e8b84a']]) for (let i = 0; i < 6; i++) I.ball(x + Math.cos(i) * 4, y + Math.sin(i) * 4, 10, 2, c);
      },
      ob: [[110, I => { T.crate(I, 2, 98, 0, 14, '#a87650'); T.crate(I, 3, 100, 14, 9, '#c9a87c'); }], [16, I => T.blade(I, 8, 8, 0, 6, INK, FOL.olive, 3, 34)]],
      lamps: [[40, 40, 80, 44, '#e8b84a'], [84, 84, 70, 54, '#e8b84a']] }; },

    barn: A => { const sky = A ? '#c5ece4' : '#f4efe0', fr = '#3d3a30'; const V = s => (u, v) => { const g = u % 58, h = v; if (v > 98 || g < 3 || v < 10) return v < 10 && g >= 3 ? (v > 7 ? lt(fr, .16) : fr) : fr; if (v > 78 && v < 82) return fr; if (v >= 82) return (u + v) % 19 < 2 || (u - v + 200) % 19 < 2 ? fr : sky; return outside(sky, FOL.olive, 46, s)(u, v - 10); }; return {
      pal: [CR, '#e0cf9f', '#c9b45c', '#a7a04f', '#7d8043', '#565f3a', fr, '#a87650', A ? '#8fd6cf' : '#8db8a8', '#e8b84a'],
      L: V(3), R: V(9), F: (x, y) => { const e = Math.min(x, y, S - x, S - y); if (e < 9) return planks('#8a5f45', 9)(x, y); const k = noise(x / 5, y / 5, 4) + hash(x / 2 | 0, y | 0, 2) * .3; return [[104, 124], [113, 136], [118, 150], [120, 165]].some(([a, b]) => Math.hypot(x - a, y - b) < 5.5) ? (hash(x | 0, y | 0, 8) > .8 ? '#c9b48a' : '#d9c7a3') : k > .95 ? '#d3c878' : k > .6 ? '#b3ae55' : k > .34 ? '#9aa04c' : '#7d8a43'; }, open: true,
      bg(I, L, Rw) { Rw.box(70, 0, 30, 14, 12, '#a87650'); I.box(74, 3, 14, 20, 7, 6, '#e0cf9f'); T.pot(I, 100, 7, 0, 5, '#b9603c', FOL.green, 5, 14); },
      ob: [[20, I => { I.box(3, 3, 0, 20, 16, 13, '#d9b45a', { l: (u, v) => v === 4 || v === 9 ? '#a87650' : hash(u, v, 2) > .7 ? '#e8cf7a' : '#d9b45a', r: (u, v) => v === 4 || v === 9 ? '#7a5542' : hash(u, v, 3) > .7 ? '#cda94e' : '#b8943f' }); I.box(5, 5, 13, 13, 12, 10, '#d9b45a', { l: (u, v) => hash(u, v, 5) > .7 ? '#e8cf7a' : '#d9b45a' }); }], [50, I => { for (let i = 0; i < 4; i++) { const x = 28 + i * 11, y = 6; const [cx, cy] = I.pr(x, y, 0).map(Math.round); I.P.r(cx, cy - 14, 1, 14, '#5f7d4c'); I.leaf(cx, cy - 6, 3, FOL.green, i, .6); I.P.ell(cx, cy - 16, 4, 4, '#e8b84a').ell(cx, cy - 16, 2, 2, DARK); } }], [104, I => T.barrel(I, 9, 96, 0, 7, 13, '#a87650', '#8db8a8')]],
      lamps: [[60, 26, 88, 36, '#a87650']] }; },

    harbor: A => { const b = A ? '#6fb0b2' : '#7f9a96', s = A ? '#5fb3c0' : '#7ea6a2'; const port = (w, u, v, r) => w.r(u - r - 3, v - r - 3, r * 2 + 6, r * 2 + 6, (i, j) => { const k = Math.hypot(i - r - 2.5, j - r - 2.5); return k > r + 3 ? null : k > r ? (Math.atan2(j - r - 2.5, i - r - 2.5) * 4 % 1.57 < .3 ? '#8a5f2f' : '#c98a2b') : k > r - 1 ? INK : (() => { const c = seaView(A ? '#d8f2ec' : '#eef0e4', s)(i, j + 2); return c; })(); }); return {
      pal: [CR, '#e9dcc0', '#c9a87c', '#a87650', DARK, INK, b, s, '#d65442', '#e8b84a'],
      L: logs(b, 10), R: logs(b, 10), F: planks('#b98a5e', 9, 'y'), rug: [84, 36, 26, 66, '#4e7f86', CR, '#35595f'],
      bg(I, L, Rw) {
        port(L, 34, 62, 13); port(L, 78, 62, 13); port(Rw, 36, 62, 13);
        Rw.r(62, 24, 48, 66, (u, v) => { const sag = 58 - Math.sin(u / 48 * 3.14) * 12; return v > sag + 4 ? null : v < 12 + Math.sin(u / 9) * 5 ? null : (u + v) % 6 < 1 || (u - v + 99) % 6 < 1 ? '#e0cf9f' : null; });
        for (const [u, v, c] of [[70, 50, '#d65442'], [86, 34, CR], [98, 54, '#e8b84a']]) Rw.r(u, v, 8, 8, (i, j) => Math.hypot(i - 3.5, j - 3.5) < 4 ? c : null);
        L.r(0, 22, S, 3, '#e9dcc0'); Rw.r(0, 22, S, 3, '#e9dcc0');
        T.crate(I, 14, 2, 0, 16, '#b98a5e'); T.crate(I, 32, 2, 0, 13, '#a87650'); T.crate(I, 16, 4, 16, 11, '#c9a87c'); T.barrel(I, 104, 9, 0, 7, 17, '#a87650');
        Rw.r(10, 84, 100, 1, DARK); for (let i = 0; i < 9; i++) Rw.r(14 + i * 11, 76, 8, 8, (u, v) => v > 7 - Math.abs(u - 3.5) * 2 ? ['#d65442', CR, '#e8b84a', '#4e7f86'][i % 4] : null);
      },
      ob: [[14, I => { const [cx, cy] = I.pr(7, 7, 0).map(Math.round); I.P.r(cx - 1, cy - 58, 2, 58, WOOD); I.P.ring(cx, cy - 46, 12, 12, '#d65442').ring(cx, cy - 46, 11, 11, '#d65442').ring(cx, cy - 46, 10, 10, CR).ring(cx, cy - 46, 9, 9, '#a83f36'); }], [112, I => { for (let i = 0; i < 4; i++) { const [cx, cy] = I.pr(10, 102, i * 3).map(Math.round); I.P.ell(cx, cy - 2, 10, 5, '#a88a5c').ell(cx, cy - 3, 10, 5, '#d9c08c').ell(cx, cy - 3, 5, 2, '#6b5236'); } }]],
      lamps: [[70, 40, 78, 46, '#c98a2b'], [36, 84, 72, 52, '#c98a2b']] }; },

    works: A => { const g = '#3f5145', x = A ? '#8cc3a9' : '#b9603c'; return {
      pal: [CR, '#d9c7a3', '#8fa39a', '#4e5d59', g, INK, '#a87650', DARK, x, A ? '#ffdf6a' : '#d65442'],
      L: (u, v) => v > 92 ? '#d9c7a3' : v > 90 ? INK : v < 7 ? dk(g, .4) : plain(g)(u, v), R: (u, v) => v > 92 ? '#c9b48a' : v > 90 ? INK : v < 7 ? dk(g, .4) : brick(dk(g, .06), dk(g, .3))(u, v), F: planks('#7a5040', 11), rug: [28, 84, 70, 26, '#5a6b65', x, INK],
      bg(I, L, Rw) {
        L.shelf(20, 70, 52, INK, row(14, 3, ['#8cc3a9', '#d9c7a3', '#b9603c', '#a7a04f'], 5, 10)); L.shelf(20, 50, 52, INK, row(14, 6, ['#8fa39a', x, '#e8b84a', '#d9c7a3'], 5, 10));
        const gear = (w, u, v, r, c) => w.r(u - r - 2, v - r - 2, r * 2 + 5, r * 2 + 5, (i, j) => { const a = i - r - 2, b = j - r - 2, k = Math.hypot(a, b), t = Math.atan2(b, a); return k < r * .3 ? null : k < r || (k < r + 2.4 && Math.cos(t * 9) > .1) ? (k < r * .45 || k > r * .8 ? c : dk(c, .24)) : null; });
        gear(L, 96, 66, 12, '#a87650'); gear(L, 108, 44, 7, '#e8b84a'); gear(Rw, 34, 66, 14, '#8fa39a'); gear(Rw, 56, 50, 8, '#a87650');
        Rw.frame(72, 40, 36, 38, '#6f837b', (u, v) => { const s = v === 8 || u === 4; const y = 8 + 20 * (1 - Math.exp(-(u - 4) / 9)); return s ? '#8cc3a9' : u > 4 && Math.abs(v - y) < 1 ? (A ? '#ffdf6a' : '#d65442') : (u % 6 === 4 || v % 6 === 2) ? '#33473f' : '#26352f'; });
        I.box(16, 2, 0, 52, 14, 14, '#5a3b32', { l: (u, v) => u % 17 < 1 ? INK : v > 5 && v < 8 && Math.abs(u % 17 - 8) < 3 ? '#a87650' : '#6b4a3a' }); I.box(20, 4, 14, 12, 9, 8, '#8fa39a'); I.box(36, 5, 14, 9, 7, 4, x); I.cyl(54, 9, 14, 3, 9, '#d9c7a3', { in: INK });
        Rw.r(0, 84, 70, 4, '#8fa39a'); Rw.r(66, 16, 4, 72, '#8fa39a'); Rw.r(0, 84, 70, 1, '#5a6b65');
      },
      ob: [[110, I => { T.crate(I, 2, 100, 0, 12, '#6b4a3a'); T.pot(I, 8, 106, 12, 4, x, FOL.green, 3, 12); }], [12, I => T.blade(I, 8, 8, 0, 6, '#a87650', FOL.green, 5, 30)]],
      lamps: [[46, 46, 80, 44, '#4e5d59'], [80, 80, 70, 54, '#4e5d59']] }; },

    hq: A => { const w0 = '#a87a5c', r = A ? '#4e7f86' : '#a83f36'; return {
      pal: [CR, '#e9dcc0', '#d9c7a3', '#c9a87c', w0, WOOD, DARK, INK, r, '#a7a04f'],
      L: wains(plain('#c9b06a'), w0, 40), R: wains((u, v) => u % 12 < 6 ? '#a5785a' : '#966b50', '#7a5542', 40), F: planks('#7a4a3a', 10), rug: [28, 84, 74, 26, r, '#e8b84a', dk(r, .4)],
      bg(I, L, Rw) {
        L.win(22, 48, 34, 40, { f: CR, n: 2, m: 2, t: 3, see: outside(A ? '#c5ece4' : '#f7f1e2', FOL.olive, 6, 5) });
        L.frame(70, 54, 40, 30, DARK, (u, v) => { const k = noise(u / 7, v / 6, 12); return Math.abs(u - 8 - v * .8) < .8 && (v % 3) ? '#d65442' : k > .54 ? '#a7a04f' : k > .48 ? '#e0cf9f' : '#8db8a8'; });
        bookcase(Rw, 14, 34, 58, '#6b4a3a', 4);
        Rw.frame(62, 52, 20, 24, '#c9a87c', (u, v) => Math.hypot(u - 8, v - 13) < 5 ? '#f0d2a8' : v < 9 ? r : '#5f7d4c'); Rw.frame(92, 60, 18, 18, '#c9a87c', (u, v) => (u + v) % 6 < 2 ? '#e8b84a' : '#4e5d59');
        Rw.r(54, 4, 22, 28, '#4a322a').r(56, 4, 18, 24, (u, v) => A || v < 9 ? (hash(u, v, 2) * 14 > v ? '#ffc76a' : hash(u, v, 3) * 17 > v ? '#e0713a' : '#2f2422') : '#2f2422'); Rw.box(50, 32, 30, 3, 9, '#c9a87c');
        I.box(54, 3, 35, 4, 4, 8, '#e8b84a'); I.box(70, 3, 35, 5, 4, 6, '#8cc3a9');
      },
      ob: [[112, I => { I.box(2, 98, 0, 16, 18, 9, r); I.box(2, 98, 9, 5, 18, 12, r); }], [10, I => { const [cx, cy] = I.pr(7, 7, 0).map(Math.round); I.P.r(cx, cy - 74, 1, 74, DARK).poly([[cx + 1, cy - 72], [cx + 22, cy - 66], [cx + 1, cy - 58]], r).r(cx - 3, cy - 2, 7, 2, DARK); }]],
      lamps: [[56, 56, 82, 42, '#4a322a', 'ring']] }; },

    archive: A => { const w0 = '#d9cba5', g = A ? '#8a5f2f' : '#565f3a'; return {
      pal: [CR, w0, '#c9a87c', WOOD, DARK, INK, '#a7a04f', '#7d8043', g, '#d65442'],
      L: plain(w0), R: plain(w0), F: tiles('#c9b48a', '#a98d64', 15), rug: [28, 82, 74, 28, g, '#e0cf9f', dk(g, .4)],
      bg(I, L, Rw) {
        bookcase(L, 16, 46, 90, '#6b4a3a', 3); bookcase(Rw, 16, 52, 90, '#6b4a3a', 8); bookcase(Rw, 86, 30, 54, '#6b4a3a', 5);
        L.win(74, 46, 36, 40, { f: '#8a5f45', n: 2, m: 2, t: 3, see: outside(A ? '#fbe7b0' : '#f4efe0', FOL.olive, 8, 11) });
        Rw.frame(90, 66, 22, 20, '#c9a87c', (u, v) => v < 5 + u * .5 && u % 4 < 3 ? '#d65442' : CR);
        for (let i = 0; i < 2; i++) I.line([44 + i * 11, 26, 0], [44 + i * 11, 11, 78], '#c98a5c', 2); for (let i = 1; i < 8; i++) I.line([44, 26 - i * 1.9, i * 9.6], [55, 26 - i * 1.9, i * 9.6], '#e2bf8a', 1);
      },
      ob: [[110, I => { T.books(I, 3, 98, 0, 13, 14, BK, 5); }], [122, I => T.books(I, 3, 116, 0, 11, 12, ['#4e5d59', '#d65442', '#e9dcc0'], 3)], [22, I => T.pot(I, 9, 9, 0, 6, '#b9603c', FOL.olive, 6, 20)]],
      lamps: [[60, 60, 86, 38, g]] }; },

    light: A => { const s = A ? '#5fb3c0' : '#a9c8c0'; return {
      pal: ['#ffffff', CR, '#ece0c2', '#d9c7a3', '#b89a72', WOOD, INK, s, '#d65442', '#e8b84a'],
      L: plain('#f1e9d4'), R: plain('#f1e9d4'), F: planks('#d5bd93', 11), rug: [30, 84, 74, 26, '#f7f0df', '#d65442', '#b89a72'],
      bg(I, L, Rw) {
        L.win(12, 26, 100, 62, { f: '#ffffff', n: 5, t: 3, see: seaView(A ? '#d8f2ec' : '#f7f5ea', s) });
        Rw.win(20, 44, 32, 40, { f: '#ffffff', n: 2, m: 2, t: 3, see: seaView(A ? '#d8f2ec' : '#f7f5ea', s) });
        for (const [u, v, w, h, k] of [[64, 56, 20, 26, 0], [90, 50, 22, 30, 1]]) Rw.frame(u, v, w, h, '#b89a72', (i, j) => j > h - 9 ? (j === h - 7 && i > 2 && i < w - 7 ? INK : '#fffaf0') : k ? (i % 5 < 3 && j < 5 + (i / 5 | 0) * 4 ? ['#d65442', '#e8b84a', '#4e7f86', '#5f7d4c'][(i / 5 | 0) % 4] : '#fffaf0') : Math.hypot(i - 8, j - 7) < 6 ? (i > 8 && j > 7 ? '#d65442' : '#8cc3a9') : '#fffaf0');
        Rw.r(4, 92, 112, 1, '#8a5f45'); for (let i = 0; i < 11; i++) Rw.r(6 + i * 10, 84, 8, 8, (u, v) => v > 7 - Math.abs(u - 3.5) * 2 ? ['#d65442', '#e8b84a', '#8cc3a9', '#4e7f86'][i % 4] : null);
        for (const w of [L, Rw]) w.r(0, 0, S, 5, '#d9c7a3').r(0, 5, S, 1, '#b89a72');
        Rw.box(18, 0, 60, 10, 13, '#c9a87c', { l: (u, v) => u % 20 < 1 ? '#8a5f45' : '#d9b98c' }); I.box(22, 3, 10, 14, 8, 3, '#d65442'); I.box(58, 3, 10, 12, 8, 5, '#8cc3a9'); I.box(40, 3, 10, 12, 8, 2, CR);
      },
      ob: [[110, I => T.pot(I, 9, 101, 0, 7, '#d65442', FOL.olive, 7, 20)], [14, I => T.blade(I, 8, 8, 0, 6, '#ffffff', FOL.olive, 5, 32)]],
      lamps: [] }; }
  };

  /* ── 방에 놓이는 것(이야기·자물쇠·수첩·더 보기) ── 바닥 (0,0)..(14,14) 기준 ── */
  const THING = {
    story(I, x, y) { I.box(x + 3, y + 3, 0, 8, 8, 12, '#a87650'); I.box(x, y, 12, 14, 14, 2, '#c08e62'); I.flat(x + 1, y + 2, 12, 10, 15, (u, v) => u > 5.2 && u < 6.6 ? '#c9b48a' : (v | 0) % 3 === 1 && u > 1.4 && u < 10.6 && Math.abs(u - 6) > 1.4 ? '#b8a47c' : CR); I.box(x + 1, y + 11.6, 14, 12, 1, 1, '#d65442'); },
    lock(I, x, y, done) { const c = '#a87650', g = '#e8b84a', h = done ? 9 : 8; I.box(x, y, 0, 15, 13, h, c, { l: (u, v) => u < 1.5 || u > 13 || v < 1 ? g : Math.abs(u - 7) < 2.4 && v > 2 ? (done ? '#5a3b32' : g) : (v | 0) % 4 === 0 ? dk(c, .25) : c, r: (u, v) => u < 1.5 || u > 11 ? dk(g, .2) : dk(c, .24) }); if (done) { I.flat(x + 1, y + 1, 13, 11, h, '#4a322a'); I.box(x, y - 2, h, 15, 3, 13, c, { l: (u, v) => u < 1.5 || u > 13 || v > 11 ? g : '#6b4a3a' }); for (let i = 0; i < 8; i++) I.ball(x + 3 + i % 4 * 3, y + 4 + (i / 4 | 0) * 4, h - 1, 2, i % 3 ? '#ffdf6a' : '#8cc3a9'); } else { I.box(x, y, h, 15, 13, 5, lt(c, .06), { l: (u, v) => u < 1.5 || u > 13 || v > 3.6 ? g : Math.abs(u - 7) < 2.4 ? g : c }); const [cx, cy] = I.pr(x + 7, y + 13, 5).map(Math.round); I.P.r(cx - 2, cy - 2, 5, 5, '#c98a2b').r(cx - 2, cy - 2, 5, 1, '#ffe9a8').r(cx, cy, 1, 2, INK); } },
    note(I, x, y) { T.stool(I, x + 7, y + 7, 6, 11, '#a87650'); I.box(x + 3, y + 2, 11, 8, 10, 2, '#4e7f86'); I.flat(x + 4, y + 3, 6, 7, 13, (u, v) => (v | 0) % 2 ? '#c5d8cc' : CR); I.line([x + 11, y + 3, 13], [x + 7, y + 10, 15], '#e8b84a', 1); },
    page(I, x, y) { T.table(I, x, y, 15, 13, 11, '#a87650'); I.box(x + 3, y + 3, 11, 9, 2, 10, '#4e5d59', { l: (u, v) => u < 1 || v < 1 || u > 7 || v > 8 ? '#6f837b' : (u + v) % 4 < 1 ? '#c5ece4' : '#5f9c88' }); I.flat(x + 3, y + 7, 9, 4, 11, '#d9c7a3'); },
    video(I, x, y) { I.box(x + 1, y + 2, 0, 13, 10, 8, '#6b4a3a'); I.box(x + 1, y + 2, 8, 13, 9, 11, '#b9603c', { l: (u, v) => u > 1 && u < 9 && v > 1 && v < 9 ? ((u - 4) > 0 && Math.abs(v - 5) < 3 - (u - 4) ? CR : '#4e7f86') : u > 9 && v % 3 === 0 ? CR : '#b9603c' }); },
    guide(I, x, y) { T.books(I, x + 1, y + 2, 0, 12, 10, ['#d65442', '#e9dcc0', '#4e5d59'], 3); }
  };

  /* 방마다 걸어 다닐 수 없는 자리 [x0, y0, x1, y1] ── */
  const ROOMN = Object.keys(R), RED0 = '#d65442';
  const SOLID = { truss: [[0, 0, 17, 17], [3, 26, 16, 39], [2, 102, 14, 114]], temple: [[3, 3, 15, 15], [14, 0, 27, 11], [100, 0, 113, 11], [0, 101, 11, 116], [3, 95, 15, 107]], clinic: [[2, 2, 58, 24], [3, 96, 15, 108]], market: [[2, 2, 16, 38], [30, 5, 42, 17], [2, 98, 16, 112]], barn: [[3, 3, 24, 20], [24, 0, 66, 11], [70, 0, 106, 13], [2, 89, 16, 103], [80, 72, 92, 84]], harbor: [[0, 0, 46, 19], [2, 92, 20, 112], [97, 2, 111, 16]], works: [[2, 2, 14, 14], [16, 2, 69, 17], [2, 100, 15, 113]], hq: [[0, 0, 14, 14], [14, 0, 48, 11], [50, 0, 80, 10], [2, 98, 18, 117]], archive: [[0, 0, 15, 15], [0, 16, 11, 62], [16, 0, 68, 11], [42, 8, 58, 28], [86, 0, 116, 11], [3, 98, 17, 129]], light: [[2, 2, 14, 14], [18, 0, 78, 14], [2, 94, 16, 108]] };
  /* ── 벽이 길어진 만큼(u 136~184) 방마다 다른 장식 ── 바닥에 서는 것은 SIDE 에 자리를 적어 지나가지 못하게 한다 ── */
  const PAPER = [[3, 4, 9, 11, '#fffaf0'], [15, 3, 11, 9, '#ffe9a8'], [29, 5, 9, 12, '#c5ece4'], [4, 18, 12, 10, '#f6c9bd'], [19, 16, 9, 13, '#fffaf0'], [31, 20, 8, 8, '#ffe9a8']];
  const board = (w, u, v, c) => w.frame(u, v, 44, 36, '#b98a5e', (i, j) => { for (const [x, y, a, b, k] of PAPER) if (i >= x && j >= y && i < x + a && j < y + b) return j === y + b - 2 && Math.abs(i - x - a / 2) < 1 ? '#d65442' : (j - y) % 3 === 1 && i > x && i < x + a - 2 && j < y + b - 3 ? dk(k, .22) : k; return c; });
  const arch = (w, u, s, A) => { w.r(u - 3, 24, 34, 58, dk(s, .12)); w.r(u, 26, 28, 60, (i, j) => { const top = 44 + Math.sqrt(Math.max(0, 196 - (i - 14) ** 2)); return j < top ? outside(A ? '#c5ece4' : '#f7eedb', FOL.olive, 16, u)(i, j) : j < top + 2 ? '#b89a72' : null; }, true); w.r(u - 3, 22, 34, 3, CR); w.r(u + 13, 26, 2, 56, s); };
  const chest = (w, u, ww, h, c) => w.box(u, 0, ww, h, 11, c, { [w.side === 'L' ? 'r' : 'l']: (i, j) => i % 13 < 1 || j < 2 ? dk(c, .3) : j === (h >> 1) && i % 13 > 4 && i % 13 < 9 ? '#e8b84a' : c });
  const bench = (I, w, u, ww, c, a, b) => { w.box(u, 0, ww, 9, 12, c); for (let i = 0; i * 14 + 12 <= ww; i++) { const [x, y] = w.at(u + 2 + i * 14, 1); I.box(x, y, 9, w.side === 'L' ? 9 : 11, w.side === 'L' ? 11 : 9, 3, i % 2 ? b : a); } };
  const EXT = {
    truss(I, L, W, A) { board(L, 140, 44, '#c9a87c'); chest(L, 128, 34, 16, '#8a5f45'); W.win(128, 46, 40, 38, { f: '#e9dcc0', n: 2, see: outside(A ? '#c5ece4' : '#f4f1e4', FOL.olive, 10, 6) }); T.crate(I, 128, 2, 0, 14, '#b98a5e'); T.crate(I, 144, 2, 0, 12, '#c9a87c'); T.crate(I, 131, 3, 14, 9, '#a87650'); },
    temple(I, L, W, A) { const s = '#dccda9'; arch(L, 136, s, A); arch(W, 132, s, A); W.box(124, 0, 40, 9, 12, '#ece0c2'); L.box(124, 0, 38, 9, 12, '#ece0c2'); T.vine(L, 172, 96, 34, FOL.olive, 5); T.vine(W, 174, 98, 28, FOL.green, 8); },
    clinic(I, L, W, A) { L.shelf(138, 62, 42, '#ffffff', row(9, 5, ['#8cc3a9', '#d65442', '#c5ece4', '#e8b84a'], 6, 11)); L.shelf(138, 42, 42, '#ffffff', row(9, 8, ['#4e8f86', '#f6c9bd', '#8cc3a9'], 6, 11)); chest(L, 126, 36, 17, '#e9dcc0'); W.win(128, 46, 40, 38, { f: '#ffffff', n: 2, m: 2, see: outside(A ? '#c5ece4' : '#f7f1e2', FOL.green, 8, 7) }); bench(I, W, 124, 42, '#e9dcc0', '#8cc3a9', '#ffffff'); },
    market(I, L, W, A) { board(L, 140, 46, '#4a3a35'); chest(L, 126, 36, 15, '#8a5f45'); W.shelf(130, 62, 44, '#a87650', row(10, 4, ['#d65442', '#e8b84a', '#8cc3a9', CR], 6, 11)); W.shelf(130, 40, 44, '#a87650', row(10, 9, ['#e8b84a', '#4e7f86', '#d65442', CR], 6, 11)); T.barrel(I, 131, 9, 0, 7, 13, '#a87650', '#d65442'); T.barrel(I, 148, 9, 0, 7, 13, '#a87650', '#e8b84a'); },
    barn(I, L, W) { for (const w of [L, W]) { w.box(124, 0, 40, 8, 11, '#a87650'); for (let i = 0; i < 4; i++) { const [x, y] = w.at(129 + i * 10, 5), [cx, cy] = I.pr(x, y, 8).map(Math.round); I.P.r(cx, cy - 9, 1, 9, '#5f7d4c'); I.leaf(cx, cy - 4, 4, FOL.green, i + (w === L ? 0 : 7), .7); I.P.ell(cx, cy - 11, 3, 3, ['#d65442', '#e8b84a', '#f6c9bd', '#fffaf0'][i]); } } },
    harbor(I, L, W, A) { L.win(136, 44, 42, 40, { f: CR, n: 2, see: seaView(A ? '#d8f2ec' : '#f7f5ea', A ? '#5fb3c0' : '#a9c8c0') }); chest(L, 126, 36, 14, '#8a5f45'); board(W, 132, 42, '#c9a87c'); T.barrel(I, 131, 9, 0, 7, 14, '#a87650'); T.crate(I, 142, 2, 0, 14, '#c9a87c'); },
    works(I, L, W, A) { L.shelf(138, 62, 42, '#a87650', row(9, 3, ['#c98a2b', '#8fa39a', '#d65442', CR], 6, 11)); L.shelf(138, 42, 42, '#a87650', row(9, 6, ['#8cc3a9', '#c98a2b', '#8fa39a'], 6, 11)); chest(L, 126, 36, 17, '#5a6b65'); board(W, 132, 44, '#4e5d59'); chest(W, 124, 40, 15, '#5a6b65'); },
    hq(I, L, W, A) { const r = A ? '#4e7f86' : '#a83f36'; board(L, 140, 50, '#c9a87c'); chest(L, 126, 36, 17, '#6b4a3a'); W.win(130, 50, 38, 38, { f: CR, n: 2, m: 2, see: outside(A ? '#c5ece4' : '#f7f1e2', FOL.olive, 6, 9) }); bench(I, W, 124, 42, '#8a5f45', r, '#e8b84a'); },
    archive(I, L, W) { bookcase(L, 126, 38, 72, '#6b4a3a', 12); bookcase(W, 126, 38, 72, '#6b4a3a', 15); },
    light(I, L, W, A) { L.win(130, 34, 44, 52, { f: '#ffffff', n: 2, see: seaView(A ? '#d8f2ec' : '#f7f5ea', A ? '#5fb3c0' : '#a9c8c0') }); L.box(126, 0, 36, 10, 12, '#c9a87c', { r: (u, v) => u % 18 < 1 ? '#8a5f45' : '#d9b98c' }); board(W, 132, 46, '#e9dcc0'); bench(I, W, 124, 42, '#c9a87c', '#d65442', '#8cc3a9'); }
  };
  const SIDE = [[0, 124, 13, 164], [122, 0, 166, 14]];
  /* 앞쪽에 둘러앉는 자리(지나다닐 수 있다) */
  const MAT = [152, 150, 25];
  for (const id of ROOMN) { SOLID[id] = [...(id === 'barn' ? SOLID[id].map(b => b[0] === 80 ? b.map(v => v + MID) : b) : SOLID[id]), ...SIDE]; }
  /* ── 방 한 채 굽기 ── */
  const memo = new Map();
  function build(id, A) {
    const key = id + (A ? 1 : 0); if (memo.has(key)) return memo.get(key);
    const T0 = (R[id] || R.hq)(A), c = PX.cv(VW, VH), g = PX.ctx(c), I = pencil(g, CX, CY);
    /* 바닥 두께와 앞 계단 */
    const base = '#6b4a3a';
    const F = T0.F, sunL = T0.open ? null : { truss: [30, 62], temple: [30, 92], clinic: [24, 54], harbor: [30, 46], hq: [24, 54], archive: [78, 108], light: [16, 110] }[id];
    I.faceL(S, 0, S, -7, 7, (u, v) => v > 5 ? lt(base, .16) : (u % 24 < 1 ? dk(base, .3) : base)); I.faceR(S, 0, S, -7, 7, (u, v) => v > 5 ? lt(base, .05) : (u % 24 < 1 ? dk(base, .42) : dk(base, .26)));
    I.flat(0, 0, S, S, 0, (x, y) => { let k = val(F, x, y); if (T0.rug) { const [x0, y0, w0, d0, a, b, e] = T0.rug, rx = x0 + MID - 4, ry = y0 + MID, rw = w0 + 12, rd = d0 + 6; if (x >= rx && y >= ry && x < rx + rw && y < ry + rd) k = rug(rw, rd, a, b, e)(x - rx, y - ry); }
      if (sunL && x > 6 && x < 84) { const s = y - x * .42, n = id === 'light' ? 5 : 2, q = (s - sunL[0]) / (sunL[1] - sunL[0]); if (q > 0 && q < 1 && (q * n) % 1 > .12) k = lt(k, A ? .34 : .24); }
      const mr = Math.hypot(x - MAT[0], y - MAT[1]); if (mr < MAT[2]) { const mc = typeof T0.pal[8] === 'string' ? T0.pal[8] : RED0, a = (Math.atan2(y - MAT[1], x - MAT[0]) / Math.PI * 8 + 16 | 0) % 2; k = mr > MAT[2] - 1.5 ? dk(mc, .4) : mr > MAT[2] - 4 ? CR : mr < 6 ? CR : a ? lt(mc, .28) : mc; }
      if (x < 5 || y < 5) k = dk(k, .18); return k; });
    for (let i = 0; i < S; i++) { g.fillStyle = dk(DARK, .3); for (const sx of [CX + i, CX - 1 - i]) g.fillRect(sx, CY + (i >> 1) - 1, 1, 2); }
    /* 벽 */
    const L = wallPen(I, 'L'), Rw = wallPen(I, 'R'); L.all(T0.L); Rw.all(T0.R);
    for (const w of [L, Rw]) w.r(0, 0, S, 3, u => T0.open ? null : dk(DARK, .1)).r(0, 0, 2, WH, (u, v) => u < 1 ? 'rgba(47,43,42,.3)' : 'rgba(47,43,42,.14)', true);
    T0.bg(I, L, Rw); EXT[id]?.(I, L, Rw, A); if (!T0.open && id !== 'light' && id !== 'harbor') L.frame(120, 54, 14, 20, '#b98a5e', (u, v) => v < 5 + noise(u / 4, 1, id.length) * 9 ? FOL.olive[2] : lt(T0.pal[8], .5));
    /* 벽 윗면 두께 */
    for (let i = 0; i <= S; i++) { const y = CY + (i >> 1) - WH; g.fillStyle = INK; g.fillRect(CX - 1 - i, y - 1, 1, 1); g.fillRect(CX + i, y - 1, 1, 1); } g.fillStyle = INK; g.fillRect(CX - S - 1, CY + S / 2 - WH - 1, 1, WH + 8); g.fillRect(CX + S, CY + S / 2 - WH - 1, 1, WH + 8);
    /* 계단: 왼쪽 앞으로 내려간다 */
    for (let i = 0; i < 3; i++) I.box(STEP, S + i * 8, -7 - i * 6, 24, 8, 6, '#a87650', { t: (u, v) => u % 12 < 1 ? '#8a5f45' : v > 6.4 ? '#d9b98c' : '#b98a5e' });
    for (let i = 0; i < S; i++) { g.fillStyle = INK; if (i > 0) g.fillRect(CX + S - 1 - i, CY + ((S + i) >> 1) + 7, 1, 1); if (i < STEP || i >= STEP + 24) g.fillRect(CX - S + i, CY + ((S + i) >> 1) + 7, 1, 1); }
    for (const [a, b] of [[-17, 0], [0, -17], [17, 0], [0, 17]]) I.cyl(MAT[0] + a, MAT[1] + b, 0, 6, 3, a ? CR : lt(typeof T0.pal[8] === 'string' ? T0.pal[8] : RED0, .45), {});
    const things = [];
    const add = (depth, fn, line = .35) => things.push({ depth, ...sheet(VW, VH, CX, CY, fn, line) });
    for (const [d, fn] of T0.ob) add(d, fn);
    add(122 + MID * 2, I2 => TOY[id](I2, A)); { const t = things[things.length - 1]; t.ay -= MID; t.box = [38, 40, 84, 82].map(v => v + MID); }
    /* 넓어진 자리: 벽 끝의 화분·방석·작은 액자 */
    const F2 = { truss: FOL.olive, temple: FOL.olive, clinic: FOL.green, market: FOL.olive, barn: FOL.green, harbor: FOL.green, works: FOL.green, hq: FOL.olive, archive: FOL.olive, light: FOL.olive }[id], k = ROOMN.indexOf(id), c2 = T0.pal[8];
    add(S - 2, I2 => k % 2 ? T.blade(I2, S - 11, 9, 0, 6, k % 3 ? '#b9603c' : CR, F2, k + 3, 28) : T.pot(I2, S - 11, 9, 0, 6, k % 3 ? '#b9603c' : CR, F2, k + 3, 20)); things[things.length - 1].box = [S - 17, 3, S - 5, 15];
    if (id !== 'barn') { add(S - 6, I2 => { I2.cyl(10, S - 14, 0, 8, 6, typeof c2 === 'string' ? c2 : RED0, {}); I2.disc(10, S - 14, 5, 7, (x, y) => (Math.atan2(y, x) * 4 / Math.PI + 8 | 0) % 2 ? lt(c2, .3) : c2); }); things[things.length - 1].box = [3, S - 21, 17, S - 7]; }
    /* 등: 늘 맨 위 */
    const lamps = T0.lamps.map(([x, y, ...r]) => [x + MID, y + MID, ...r]);
    const over = sheet(VW, VH, CX, CY, I2 => { for (const [x, y, z, len, col, kind] of lamps) { if (kind === 'ring') { const [cx, cy] = I2.pr(x, y, z).map(Math.round); I2.P.r(cx, cy - len, 1, len, INK).ring(cx, cy + 4, 16, 6, INK).ring(cx, cy + 5, 16, 6, '#5a3b32'); I2.P.line(cx, cy - 4, cx - 15, cy + 4, INK).line(cx, cy - 4, cx + 15, cy + 4, INK); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, lx = Math.round(cx + Math.cos(a) * 16), ly = Math.round(cy + 4 + Math.sin(a) * 6); I2.P.r(lx - 1, ly - 5, 2, 5, CR).r(lx - 1, ly - 8, 2, 3, A ? '#ffd36a' : '#b9a987'); } } else T.hang(I2, x, y, z, len, col, A, kind); } });
    /* 빛: 불 켜진 방은 등 아래가 따뜻하게 */
    const glows = []; for (const [x, y, z] of lamps) { const [cx, cy] = I.pr(x, y, z); glows.push([Math.round(cx), Math.round(cy + 8)]); } if (id === 'light') { const [cx, cy] = I.pr(60 + MID, 60 + MID, 26); glows.push([cx, cy]); } if (T0.fire) for (const [x, y, z] of T0.fire) { const [cx, cy] = I.pr(x, y, z); glows.push([cx, cy - 40]); }
    const out = { id, A, bg: c, things, over, glows, pal: T0.pal, w: VW, h: VH, open: !!T0.open }; memo.set(key, out); return out;
  }
  /* 육각 상자 모양(어둠을 덮을 때 쓴다) */
  const hexPath = g => { g.beginPath(); g.moveTo(CX, CY - WH); g.lineTo(CX + S, CY - WH + S / 2); g.lineTo(CX + S, CY + S / 2 + 7); g.lineTo(CX, CY + S + 7); g.lineTo(CX - S, CY + S / 2 + 7); g.lineTo(CX - S, CY - WH + S / 2); g.closePath(); };

  const SPOT = { story: [14, 72], lock: [102, 26], note: [14, 44], more: [[62, 20], [160, 34], [160, 60], [40, 150], [72, 158], [160, 86]] };
  /* 책 → 자리. 학생에겐 자료가 든 것만, 선생님은 전부 */
  function slots(place, teacher) {
    const out = []; let m = 0; const used = new Set();
    place.books.forEach((b, idx) => {
      if (b.open?.type === 'toy') return; if (!teacher && (b.state !== 'ready' || b.kind === 'guide' || b.teacher)) return;
      const shape = b.open?.type === 'video' ? 'video' : b.open?.type === 'page' || b.open?.type === 'link' ? 'page' : b.kind === 'guide' ? 'guide' : b.state !== 'ready' ? 'guide' : b.kind;
      const key = b.state === 'ready' && SPOT[b.kind] && !used.has(b.kind) && !['page', 'video'].includes(shape) ? b.kind : null; let at; if (key) { used.add(key); at = SPOT[key]; } else at = SPOT.more[m++ % SPOT.more.length];
      out.push({ book: b, idx, shape, x: at[0], y: at[1] });
    });
    return out;
  }
  const thing = (shape, x, y, done) => sheet(VW, VH, CX, CY, I => (THING[shape] || THING.guide)(I, x, y, done), .3);

  /* 도감에 쓰는 작은 그림: 방 전체를 한 장에 */
  const shots = new Map();
  function shot(id, A, dim = 0) {
    const key = id + A + dim; if (shots.has(key)) { const s = shots.get(key), o = PX.cv(s.width, s.height); PX.ctx(o).drawImage(s, 0, 0); return o; }
    const r = build(id, A), c = PX.cv(VW, VH), g = PX.ctx(c); g.drawImage(r.bg, 0, 0);
    const extra = [['story', ...SPOT.story], ['lock', ...SPOT.lock], ['note', ...SPOT.note]].map(([s, x, y]) => ({ depth: x + y + 14, ...thing(s, x, y, A) }));
    for (const t of [...r.things, ...extra].sort((a, b) => a.depth - b.depth)) g.drawImage(t.c, CX - t.ax, CY - t.ay); g.drawImage(r.over.c, CX - r.over.ax, CY - r.over.ay);
    if (dim) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(239,231,214,${dim})`; g.fillRect(0, 0, VW, VH); g.restore(); }
    shots.set(key, c); const o = PX.cv(VW, VH); PX.ctx(o).drawImage(c, 0, 0); return o;
  }
  window.ROOM = { STEP, HUB: 61 + MID, MID, MAT, S, WH, VW, VH, CX, CY, build, slots, thing, shot, hexPath, SPOT, SOLID, ids: Object.keys(R) };
})();

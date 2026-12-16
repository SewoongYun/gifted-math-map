/* 건물 안: 바닥·뒷벽·옆벽 그림과, 책 받침대가 놓일 자리 */
(() => {
  const { make, ramp, hash, mix, lite, dark, outline } = PX;
  /* 깔개 짝꿍 색: 따뜻한 방엔 청록, 서늘한 방엔 주황 */
  const mate = c => { const [r, , b] = PX.rgb(c); return r > b ? '#2f7f86' : '#d9653b'; };
  const dia = (P, cx, cy, r, c) => { for (let dy = -r; dy <= r; dy++) { const w = r - Math.abs(dy); P.r(cx - w, cy + dy, 2 * w + 1, 1, c); } };
  const W = 224, D = 132, WH = 84;
  const THEME = {
    truss:   { floor: 'wood',  fc: '#c08650', wall: 'wood',    wc: '#cf9a62', accent: '#3c9685', emblem: 'tri' },
    temple:  { floor: 'stone', fc: '#cfc6b2', wall: 'stone',   wc: '#d8cfba', accent: '#d9a23a', emblem: 'disc' },
    clinic:  { floor: 'wood',  fc: '#b9773f', wall: 'plaster', wc: '#f1e3c4', accent: '#4fae6a', emblem: 'cross' },
    market:  { floor: 'wood',  fc: '#c89058', wall: 'cloth',   wc: '#d9534a', accent: '#d9534a', emblem: 'die' },
    barn:    { floor: 'wood',  fc: '#a9703f', wall: 'wood',    wc: '#c9473f', accent: '#d9a23a', emblem: 'bean' },
    harbor:  { floor: 'wood',  fc: '#b9895a', wall: 'wood',    wc: '#a9c0cf', accent: '#4a7fb5', emblem: 'anchor' },
    works:   { floor: 'tile',  fc: '#8f98ac', wall: 'brick',   wc: '#b8604a', accent: '#c98a2b', emblem: 'gear' },
    hq:      { floor: 'wood',  fc: '#b9773f', wall: 'stone',   wc: '#cbc3b2', accent: '#c9473f', emblem: 'compass' },
    archive: { floor: 'tile',  fc: '#d8ccb0', wall: 'shelf',   wc: '#8a5a3c', accent: '#3c9685', emblem: 'book' },
    light:   { floor: 'stone', fc: '#c4bcab', wall: 'plaster', wc: '#fbf6ea', accent: '#d2553f', emblem: 'star' },
    cave:    { floor: 'stone', fc: '#8f8a96', wall: 'stone',   wc: '#8f8a96', accent: '#6fe0e8', emblem: 'gem' }
  };

  function floor(t, spots) {
    return make(W, D, P => {
      const R = ramp(t.fc);
      if (t.floor === 'wood') {
        for (let j = 0, row = 0; j < D; j += 8, row++) {
          P.r(0, j, W, 8, hash(row, 1, 3) > .5 ? R[2] : mix(R[2], R[3], .45)).r(0, j, W, 1, R[1]).r(0, j + 7, W, 1, R[4]);
          for (let x = (row * 23) % 40; x < W; x += 40 + (hash(x, row, 5) * 16 | 0)) { P.r(x, j, 1, 8, R[4]); P.r(x + 1, j + 1, 1, 6, R[1]); if (hash(x, row, 6) > .6) P.r(x + 8, j + 3, 3, 2, R[3]); }
        }
      } else if (t.floor === 'stone') {
        P.r(0, 0, W, D, R[2]);
        for (let j = 0, row = 0; j < D; j += 14, row++) { P.r(0, j + 13, W, 1, R[4]); for (let x = (row % 2) * 12 - 6; x < W; x += 24) { P.r(x, j, 1, 13, R[4]); const k = hash(x, row, 7); P.r(x + 1, j, 23, 13, k > .66 ? R[1] : k < .3 ? R[3] : R[2]).r(x + 1, j, 23, 1, R[0]); if (k > .45 && k < .5) P.line(x + 5, j + 3, x + 12, j + 9, R[4]); } }
      } else {
        for (let j = 0; j < D; j += 16) for (let x = 0; x < W; x += 16) { const a = ((x + j) / 16) % 2 === 0; P.r(x, j, 16, 16, a ? R[1] : R[3]).r(x, j, 16, 1, a ? R[0] : R[2]).r(x, j + 15, 16, 1, a ? R[2] : R[4]).r(x + 15, j, 1, 16, a ? R[2] : R[4]); }
      }
      /* 깔개: 가장자리 술, 띠 무늬, 마름모가 줄지어 놓인 손뜨개 깔개 */
      const A = ramp(t.accent), B = ramp(mate(t.accent)), CR = '#f3dfae', PL = '#4d2a52', OR = '#ef9440', rx = 30, ry = 38, rw = W - 60, rh = 68;
      for (let x = rx + 1; x < rx + rw - 1; x += 2) { P.r(x, ry - 3, 1, 3, CR).r(x, ry + rh, 1, 3 + (hash(x, 1, 4) > .6 ? 1 : 0), CR); }
      P.r(rx, ry, rw, rh, PL).r(rx + 1, ry + 1, rw - 2, rh - 2, A[2]);
      for (let x = rx + 3; x < rx + rw - 6; x += 7) { dia(P, x + 3, ry + 4, 2, CR); dia(P, x + 3, ry + rh - 5, 2, CR); P.p(x + 3, ry + 4, B[2]).p(x + 3, ry + rh - 5, B[2]); }
      for (let y = ry + 10; y < ry + rh - 12; y += 7) { dia(P, rx + 4, y + 3, 2, CR); dia(P, rx + rw - 5, y + 3, 2, CR); }
      P.r(rx + 8, ry + 8, rw - 16, rh - 16, PL).r(rx + 9, ry + 9, rw - 18, rh - 18, B[3]).r(rx + 11, ry + 11, rw - 22, rh - 22, A[3]);
      for (let x = rx + 11; x < rx + rw - 11; x += 2) P.p(x, ry + 10, (x / 2 | 0) % 2 ? OR : B[1]).p(x + 1, ry + rh - 11, (x / 2 | 0) % 2 ? OR : B[1]);
      const cx = W / 2, cy = ry + rh / 2;
      for (const dx of [-62, -40, 40, 62]) { const x = cx + dx; dia(P, x, cy, 10, PL); dia(P, x, cy, 9, OR); dia(P, x, cy, 7, A[1]); dia(P, x, cy, 5, B[2]); dia(P, x, cy, 3, CR); P.p(x, cy, PL); }
      for (const dx of [-51, 51]) for (const dy of [-16, 16]) { dia(P, cx + dx, cy + dy, 3, OR); P.p(cx + dx, cy + dy, CR); }
      for (let i = 0; i < 260; i++) { const x = rx + 9 + (hash(i, 3, 9) * (rw - 18) | 0), y = ry + 9 + (hash(i, 5, 9) * (rh - 18) | 0); P.q.fillStyle = 'rgba(255,240,210,.12)'; P.q.fillRect(x, y, 1, 1); }
      P.ell(cx, cy, 18, 13, PL).ell(cx, cy, 17, 12, CR).ell(cx, cy, 15, 10, B[3]).ell(cx, cy, 12, 8, A[3]); ART.ICON[t.emblem]?.(P, cx, cy, '#f2bd45');
      /* 발자국 길: 문에서 1번 받침대로, 그다음 차례대로 */
      const way = [[W / 2, D - 15], ...spots.map(([x, z]) => [x, z + 10])];
      for (let i = 0; i + 1 < way.length; i++) { const [x0, y0] = way[i], [x1, y1] = way[i + 1], L = Math.hypot(x1 - x0, y1 - y0); for (let d = i ? 12 : 4; d < L - (i + 2 < way.length ? 12 : 10); d += 7) { const x = x0 + (x1 - x0) * d / L, y = y0 + (y1 - y0) * d / L, sd = ((d / 7) | 0) % 2 ? 2 : -2, fx = Math.round(x + sd), fy = Math.round(y); P.q.fillStyle = 'rgba(42,31,45,.45)'; P.q.fillRect(fx - 1, fy, 3, 3); P.q.fillStyle = 'rgba(255,214,130,.92)'; P.q.fillRect(fx - 1, fy - 1, 3, 2); P.q.fillRect(fx, fy + 1, 1, 1); } }
      /* 문 앞 깔판과 벽 그늘 */
      P.r(W / 2 - 16, D - 13, 32, 11, '#6b422e').r(W / 2 - 15, D - 12, 30, 9, '#96603c'); for (let x = W / 2 - 13; x < W / 2 + 13; x += 4) P.r(x, D - 11, 2, 7, '#b9773f');
      P.q.fillStyle = 'rgba(42,31,45,.3)'; P.q.fillRect(0, 0, W, 3); P.dith(0, 3, W, 3, 'rgba(42,31,45,.3)'); P.dith(0, 0, 3, D, 'rgba(42,31,45,.22)'); P.dith(W - 3, 0, 3, D, 'rgba(42,31,45,.22)');
    });
  }

  function wallBase(P, t, x, y, w, h, seed) {
    if (t.wall === 'wood') ART.wallWood(P, x, y, w, h, t.wc, seed);
    else if (t.wall === 'stone') ART.wallStone(P, x, y, w, h, t.wc, seed);
    else if (t.wall === 'brick') ART.wallBrick(P, x, y, w, h, t.wc, seed);
    else if (t.wall === 'cloth') { for (let i = 0; i < w; i += 14) { P.r(x + i, y, 7, h, '#d9534a').r(x + i + 7, y, 7, h, '#fbf0d4').r(x + i, y, 1, h, '#ef7a66').r(x + i + 6, y, 1, h, '#a83a3c').r(x + i + 13, y, 1, h, '#d9c9a3'); } }
    else if (t.wall === 'shelf') {
      const R = ramp(t.wc); P.r(x, y, w, h, R[4]);
      const cs = ['#c9473f', '#3f6f9f', '#3c9685', '#d9a23a', '#7a52a0', '#e6d2a0', '#8a5a3c'];
      for (let j = 6; j < h - 8; j += 16) { P.r(x, y + j + 13, w, 3, R[2]).r(x, y + j + 13, w, 1, R[1]); for (let i = 2; i < w - 3;) { const k = hash(i, j, seed), bw = 2 + (k * 3 | 0), bh = 9 + (hash(i, j, seed + 1) * 4 | 0), c = cs[(k * 97 | 0) % 7]; if (k < .9) { P.r(x + i, y + j + 13 - bh, bw, bh, c).r(x + i, y + j + 13 - bh, 1, bh, mix(c, '#fff6dc', .3)).r(x + i, y + j + 16 - bh, bw, 1, '#f2bd45'); } i += bw + 1; } }
      for (let i = 0; i < w; i += 44) P.r(x + i, y, 3, h, R[2]).r(x + i, y, 1, h, R[1]);
    }
    else ART.wallPlaster(P, x, y, w, h, t.wc, '#7a5240', Math.round(w / 40));
  }

  function wall(t, place) {
    return make(W, WH, P => {
      wallBase(P, t, 0, 0, W, WH, 17);
      P.r(0, 0, W, 5, '#5d3b2c').r(0, 4, W, 1, '#3d2630').r(0, 0, W, 1, '#8a5a3c');
      P.q.fillStyle = 'rgba(42,31,45,.22)'; P.q.fillRect(0, 5, W, 3); P.dith(0, 8, W, 3, 'rgba(42,31,45,.22)');
      P.r(0, WH - 7, W, 7, '#6b422e').r(0, WH - 7, W, 1, '#96603c').r(0, WH - 1, W, 1, '#3d2630');
      /* 창 두 개 */
      for (const x of [34, W - 52]) {
        P.r(x - 2, 20, 22, 34, '#5d3b2c').r(x - 2, 20, 22, 1, '#8a5a3c').r(x, 22, 18, 30, '#bfe6f0').r(x, 22, 18, 12, '#e8f7f4').r(x, 40, 18, 12, '#9fd6e6');
        P.r(x + 8, 22, 2, 30, '#5d3b2c').r(x, 36, 18, 2, '#5d3b2c').r(x - 4, 54, 26, 3, '#8a5a3c').r(x - 4, 56, 26, 1, '#5d3b2c').r(x + 1, 23, 3, 2, '#ffffff');
      }
      /* 가운데 걸개 */
      const A = ramp(t.accent), cx = W / 2;
      P.r(cx - 17, 11, 34, 3, '#c98a2b').r(cx - 17, 11, 34, 1, '#ffe08a').r(cx - 14, 14, 28, 40, A[2]).r(cx - 14, 14, 2, 40, A[1]).r(cx + 12, 14, 2, 40, A[4]).r(cx - 14, 14, 28, 2, A[3]);
      P.poly([[cx - 14, 54], [cx + 14, 54], [cx + 14, 60], [cx, 55], [cx - 14, 60]], A[2]); P.r(cx - 11, 17, 22, 1, '#f2bd45').r(cx - 11, 50, 22, 1, '#f2bd45');
      P.ell(cx, 33, 9, 9, A[4]).ell(cx, 33, 8, 8, '#fff6dc'); ART.ICON[t.emblem]?.(P, cx, 33);
      /* 횃불 */
      for (const x of [cx - 44, cx + 43]) { P.r(x, 34, 2, 10, '#5d3b2c').r(x - 2, 32, 6, 3, '#6f7890').r(x - 2, 32, 6, 1, '#dfe6ee').r(x - 1, 27, 4, 5, '#f2a93b').r(x, 25, 2, 5, '#ffe08a').p(x, 24, '#fff6c8'); }
      /* 꼬마전구 줄: 고리 사이로 늘어진 전선에 색 전구 */
      for (const [x, y, c] of bulbs()) { P.r(x, y - 1, 1, 1, '#2a1f2d').r(x - 1, y, 3, 2, dark(c, .35)).p(x, y, dark(c, .1)); }
      for (let x = 2; x < W - 2; x++) { const y = wire(x); if (y !== null) P.p(x, y, '#2a1f2d'); } for (const [a, b] of HOOK) P.r(a - 1, 6, 2, 3, '#c98a2b').r(b - 1, 6, 2, 3, '#c98a2b');
      /* 선반(책장 벽이 아닐 때) */
      if (t.wall !== 'shelf') for (const x of [8, W - 22]) { P.r(x, 30, 14, 2, '#8a5a3c').r(x, 31, 14, 1, '#5d3b2c').r(x + 1, 22, 3, 8, '#c9473f').r(x + 5, 24, 3, 6, '#3f6f9f').r(x + 9, 21, 3, 9, '#3c9685').r(x, 48, 14, 2, '#8a5a3c').r(x, 49, 14, 1, '#5d3b2c').ell(x + 4, 44, 3, 3, '#e3c58f').r(x + 9, 42, 3, 6, '#d9a23a'); }
    });
  }

  /* 전선 높이와 전구 자리(벽 그림과 빛 그림이 같이 쓴다) */
  const HOOK = [[3, 92], [132, W - 3]];   /* 걸개를 피해 두 줄로 늘어뜨린다 */
  const wire = x => { const h = HOOK.find(([a, b]) => x >= a && x <= b); if (!h) return null; const u = (x - h[0]) / (h[1] - h[0]); return Math.round(8 + 11 * (1 - (2 * u - 1) ** 2)); };
  const BULB = ['#ffd36b', '#ff7a5c', '#7fe0ff', '#ff6fb0', '#b8ff7a'];
  const bulbs = () => { const out = []; for (const [a, b] of HOOK) for (let x = a + 6, i = 0; x < b - 3; x += 8, i++) out.push([x, wire(x) + 2, BULB[(i + (a > 9 ? 2 : 0)) % BULB.length]]); return out; };
  /* 빛 그림: 어두운 방에서도 스스로 빛나는 것(창, 횃불 불꽃, 전구)만 따로. 덧칠로 얹는다 */
  function wallGlow(t) {
    return make(W, WH, P => {
      const q = P.q;
      for (const x of [34, W - 52]) { const g = q.createLinearGradient(0, 22, 0, 52); g.addColorStop(0, 'rgba(150,195,255,.26)'); g.addColorStop(1, 'rgba(90,130,220,.1)'); q.fillStyle = g; q.fillRect(x, 22, 8, 14); q.fillRect(x + 10, 22, 8, 14); q.fillRect(x, 38, 8, 14); q.fillRect(x + 10, 38, 8, 14); }
      const cx = W / 2;
      for (const x of [cx - 44, cx + 43]) { const g = q.createRadialGradient(x + 1, 28, 0, x + 1, 28, 14); g.addColorStop(0, 'rgba(255,190,110,.55)'); g.addColorStop(1, 'rgba(255,150,60,0)'); q.fillStyle = g; q.fillRect(x - 14, 14, 30, 30); P.r(x - 1, 27, 4, 5, '#ff9a3c').r(x, 25, 2, 5, '#ffe08a').p(x, 24, '#ffffff'); }
      for (const [x, y, c] of bulbs()) { const [r, g, b] = PX.rgb(c), h = q.createRadialGradient(x + .5, y + 1, 0, x + .5, y + 1, 5); h.addColorStop(0, `rgba(${r},${g},${b},.6)`); h.addColorStop(1, `rgba(${r},${g},${b},0)`); q.fillStyle = h; q.fillRect(x - 5, y - 4, 11, 11); P.r(x - 1, y, 3, 2, c).p(x, y, '#ffffff'); }
    });
  }
  /* 옆벽 액자: 알록달록한 도트 그림 */
  function poster(P, x, y, w, h, seed, t) {
    const cs = ['#ef9440', '#2f7f86', '#d9534a', '#f2bd45', '#7a52a0', '#4fae6a', '#3f6f9f', '#f3dfae'];
    P.r(x - 2, y - 2, w + 4, h + 4, '#3d2630').r(x - 1, y - 1, w + 2, h + 2, seed % 2 ? '#c98a2b' : '#8a5a3c');
    const bg = cs[seed % cs.length]; P.r(x, y, w, h, bg);
    if (seed % 3 === 0) { for (let i = 0; i < 5; i++) P.r(x, y + i * (h / 5), w, Math.ceil(h / 10), cs[(seed + i + 2) % cs.length]); P.ell(x + w / 2, y + h * .42, w * .28, w * .28, '#f3dfae'); }
    else if (seed % 3 === 1) { for (let i = 0; i < 9; i++) { const c = cs[(seed * 3 + i) % cs.length], bx = x + (hash(i, seed, 2) * (w - 6) | 0), by = y + (hash(i, seed, 3) * (h - 6) | 0); P.r(bx, by, 4 + (i % 3), 3 + (i % 2) * 2, c); } }
    else { P.poly([[x, y + h], [x + w * .45, y + h * .3], [x + w * .7, y + h * .6], [x + w, y + h * .2], [x + w, y + h]], cs[(seed + 3) % cs.length]); P.ell(x + w * .72, y + h * .25, 3, 3, '#ffe08a'); }
    P.r(x, y, w, 1, 'rgba(255,255,255,.25)');
  }
  function side(t) {
    return make(D, WH, P => {
      wallBase(P, t, 0, 0, D, WH, 29);
      poster(P, 16, 20, 24, 30, hash(t.wc.length, 1, 3) * 8 | 0, t); poster(P, 54, 26, 18, 22, 4 + (hash(t.fc.length, 2, 5) * 4 | 0), t); poster(P, 84, 18, 14, 16, 7, t);
      P.r(84, 40, 26, 2, '#8a5a3c').r(84, 41, 26, 1, '#5d3b2c').r(88, 33, 7, 7, '#c06a3c').r(88, 33, 7, 1, '#e08a5c'); for (let i = 0; i < 6; i++) P.line(91, 33, 86 + i * 2, 26 + (i % 3) * 2, '#4fae6a'); for (let i = 0; i < 4; i++) P.line(92, 38, 89 + i * 3, 44 + i * 3 + (i % 2) * 4, '#3f8f5a');
      P.r(100, 31, 3, 9, '#c9473f').r(103, 33, 3, 7, '#3f6f9f').r(106, 30, 2, 10, '#f2bd45');
      P.q.fillStyle = 'rgba(42,31,45,.26)'; P.q.fillRect(0, 0, D, WH);
      P.r(0, 0, D, 5, '#4a2e26').r(0, WH - 7, D, 7, '#553426').r(0, WH - 7, D, 1, '#7a4a34');
    });
  }

  /* 방 구석 소품: 화분, 방석, 책 더미, 스탠드(빛) */
  const PROP = {
    plant: () => ({ img: outline(make(20, 30, P => { P.r(5, 20, 10, 9, '#c06a3c').r(4, 19, 12, 2, '#e08a5c').r(5, 27, 10, 2, '#8a4a2c').r(6, 21, 2, 6, '#e8956a'); const G = ['#2f7a4a', '#4fae6a', '#7fd08a']; for (let i = 0; i < 9; i++) { const a = -2.6 + i * .65, l = 8 + (i % 3) * 3; P.line(10, 19, 10 + Math.cos(a) * l, 19 + Math.sin(a) * l * .9, G[i % 3], 2); P.ell(10 + Math.cos(a) * l, 19 + Math.sin(a) * l * .9, 2, 1, G[(i + 1) % 3]); } }), .2), ax: 10, ay: 30, r: 7 }),
    pouf: c => ({ img: outline(make(18, 12, P => { const R = ramp(c); P.ell(9, 7, 8, 4, R[3]).ell(9, 5, 8, 4, R[2]).ell(8, 4, 5, 2, R[1]).p(9, 5, R[4]).line(3, 5, 15, 5, R[3]); }), .2), ax: 9, ay: 12, r: 6 }),
    books: () => ({ img: outline(make(14, 13, P => { const cs = ['#c9473f', '#3f6f9f', '#f2bd45', '#3c9685', '#7a52a0']; for (let i = 0; i < 5; i++) { const w = 10 + (i % 2) * 2, x = 1 + (i % 3); P.r(x, 11 - i * 2.4, w, 2, cs[i]).r(x, 11 - i * 2.4, w, 1, lite(cs[i], .3)).r(x + w - 2, 11 - i * 2.4, 1, 2, '#f3dfae'); } }), .2), ax: 7, ay: 13, r: 5 }),
    lamp: () => ({ img: outline(make(14, 36, P => { P.r(6, 10, 2, 24, '#3d2630').r(4, 33, 6, 2, '#3d2630'); P.poly([[3, 1], [11, 1], [13, 10], [1, 10]], '#f2bd45'); P.poly([[3, 1], [7, 1], [6, 10], [1, 10]], '#ffe08a'); P.r(1, 10, 12, 1, '#c98a2b'); }), .2), ax: 7, ay: 36, r: 3, light: '#ffc27a' })
  };
  function props(t, seed) {
    const pc = [mate(t.accent), '#ef9440', t.accent], k = i => hash(i, seed, 11);
    const L = [['plant', 13, 22], ['lamp', W - 13, 22], [k(1) > .5 ? 'books' : 'pouf', 12, D - 20], ['plant', W - 12, D - 20], ['pouf', 14, D * .55], ['books', W - 14, D * .55]];
    return L.map(([n, x, z], i) => ({ ...PROP[n](pc[i % 3]), x, z }));
  }

  /* 책이 놓일 자리: 차례대로 걷게. 다섯 권까지는 한 줄, 그보다 많으면 앞줄 왼→오, 뒷줄 오→왼 */
  function layout(n) {
    const spots = [], row = (k, z, x0, x1, back) => { const a = []; for (let i = 0; i < k; i++) a.push([k === 1 ? W / 2 : x0 + (x1 - x0) * i / (k - 1), z]); if (back) a.reverse(); spots.push(...a); };
    if (n <= 5) row(n, 60, n <= 2 ? 76 : 40, n <= 2 ? W - 76 : W - 40);
    else { const front = Math.ceil(n / 2); row(front, 94, 44, W - 44); row(n - front, 50, 50, W - 50, true); }
    return spots;
  }
  /* 한 회의 차례: 이야기 → 실험 → 자물쇠 → 수첩 (학생에겐 자료가 든 책만, 선생님은 전부) */
  const ORDER = { story: 0, lab: 1, lock: 2, note: 3, guide: 4 };
  const steps = (place, teacher) => place.books.map((b, i) => ({ book: b, idx: i })).filter(({ book: b }) => teacher || (b.state === 'ready' && b.kind !== 'guide')).sort((a, b) => ORDER[a.book.kind] - ORDER[b.book.kind] || a.idx - b.idx);

  window.ROOM = {
    W, D, WH, THEME, steps,
    make(place, teacher) {
      const t = THEME[place.look] || THEME.hq, list = steps(place, teacher);
      const spots = layout(list.length);
      return { W, D, WH, theme: t, floor: floor(t, spots), wall: wall(t, place), glow: wallGlow(t), side: side(t), props: props(t, (place.id || '').length * 7 + (place.no || '').length), slots: list.map((s, i) => ({ ...s, n: i + 1, x: spots[i][0], z: spots[i][1] })), keeper: [W / 2, 26], exit: [W / 2, D - 6], enter: [W / 2, D - 18], windows: [43, W - 43] };
    }
  };
})();

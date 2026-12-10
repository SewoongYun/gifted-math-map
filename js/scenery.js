/* 건물·나무·소품 도트. 모두 PX 펜으로 직접 그리고 마지막에 윤곽을 두른다 */
(() => {
  const { make, outline, ramp, mix, dark, lite, hash, rng } = PX;
  const C = {
    stone: '#c4bcab', stoneD: '#9d9585', stoneL: '#e6e0d2', wood: '#c08650', woodD: '#8a5a3c', woodL: '#e0a86a', woodK: '#5d3b2c',
    plaster: '#f4e6c4', gold: '#f2bd45', goldL: '#ffe08a', goldD: '#c98a2b', glass: '#ffe08a', glassD: '#f2a93b', night: '#3b4a7a',
    red: '#c9473f', blue: '#4a7fb5', teal: '#3c9685', purple: '#7a52a0', green: '#5a9e4f', brick: '#b8604a', iron: '#6f7890', cloth: '#f7ecd0'
  };

  /* ── 벽 ── */
  function wallStone(P, x, y, w, h, c = C.stone, seed = 1) {
    const R = ramp(c); P.r(x, y, w, h, R[2]);
    for (let j = 0, row = 0; j < h; j += 5, row++) {
      P.r(x, y + j + 4, w, 1, R[3]);
      for (let i = (row % 2) * 5 - 3; i < w; i += 10) {
        if (i > 0) P.r(x + i, y + j, 1, Math.min(4, h - j), R[3]);
        const k = hash(i, row, seed), a = Math.max(0, i + 1), ww = Math.min(9, w - a);
        if (k > .72) P.r(x + a, y + j, ww, Math.min(4, h - j), R[1]);
        else if (k < .16) P.r(x + a, y + j, ww, Math.min(4, h - j), mix(R[2], R[3], .5));
      }
    }
    P.r(x, y, 1, h, R[1]).r(x + w - 1, y, 1, h, R[3]);
  }
  function wallBrick(P, x, y, w, h, c = C.brick, seed = 2) {
    const R = ramp(c); P.r(x, y, w, h, R[2]);
    for (let j = 0, row = 0; j < h; j += 4, row++) {
      P.r(x, y + j + 3, w, 1, R[4]);
      for (let i = (row % 2) * 4 - 2; i < w; i += 8) {
        if (i > 0) P.r(x + i, y + j, 1, Math.min(3, h - j), R[4]);
        const k = hash(i, row, seed), a = Math.max(0, i + 1), ww = Math.min(7, w - a);
        if (k > .7) P.r(x + a, y + j, ww, Math.min(3, h - j), R[1]); else if (k < .2) P.r(x + a, y + j, ww, Math.min(3, h - j), R[3]);
      }
    }
  }
  function wallWood(P, x, y, w, h, c = C.wood, seed = 3) {
    const R = ramp(c); P.r(x, y, w, h, R[2]);
    for (let i = 0, n = 0; i < w; i += 6, n++) {
      const k = hash(n, 7, seed); if (k > .6) P.r(x + i, y, Math.min(5, w - i), h, R[1]); else if (k < .25) P.r(x + i, y, Math.min(5, w - i), h, mix(R[2], R[3], .6));
      if (i + 5 < w) P.r(x + i + 5, y, 1, h, R[4]);
      if (k > .45 && k < .6) P.r(x + i + 2, y + 3 + Math.floor(k * 40) % Math.max(1, h - 6), 1, 2, R[3]);
    }
    P.r(x, y, 1, h, R[0]).r(x + w - 1, y, 1, h, R[4]);
  }
  function wallPlaster(P, x, y, w, h, c = C.plaster, beam = C.woodD, cols = 3) {
    const R = ramp(c), B = ramp(beam); P.r(x, y, w, h, R[2]);
    for (let i = 0; i < 14; i++) { const a = hash(i, 3, w), b = hash(i, 5, h); P.r(x + 3 + a * (w - 8), y + 3 + b * (h - 6), 2 + (i & 1), 1, i % 3 ? R[3] : R[1]); }
    const bar = (bx, by, bw, bh) => { P.r(bx, by, bw, bh, B[2]); if (bw > bh) P.r(bx, by, bw, 1, B[1]).r(bx, by + bh - 1, bw, 1, B[4]); else P.r(bx, by, 1, bh, B[1]).r(bx + bw - 1, by, 1, bh, B[4]); };
    bar(x, y, w, 3); bar(x, y + h - 3, w, 3);
    for (let i = 0; i <= cols; i++) bar(Math.round(x + i * (w - 3) / cols), y, 3, h);
  }
  const eave = (P, x, y, w, c = '#2a1f2d') => { P.q.globalAlpha = .28; P.r(x, y, w, 2, c); P.q.globalAlpha = .16; P.r(x, y + 2, w, 2, c); P.q.globalAlpha = 1; };
  const foot = (P, x, y, w, c = C.stoneD) => { const R = ramp(c); P.r(x, y, w, 4, R[2]).r(x, y, w, 1, R[0]); for (let i = 5; i < w; i += 9) P.r(x + i, y + 1, 1, 3, R[4]); };
  const cut = (w, h, draw, pts) => make(w, h, T => { draw(T); const q = T.q, m = make(w, h, M => M.poly(pts, '#000')); q.globalCompositeOperation = 'destination-in'; q.drawImage(m, 0, 0); q.globalCompositeOperation = 'source-over'; });

  /* ── 지붕 ── */
  function shingles(P, x, y, w, h, c, seed = 5) {
    const R = ramp(c);
    for (let j = 0, row = 0; j < h; j += 4, row++) {
      const hh = Math.min(4, h - j);
      P.r(x, y + j, w, hh, R[2]).r(x, y + j, w, 1, row ? R[1] : R[0]); if (hh > 3) P.r(x, y + j + 3, w, 1, R[3]);
      for (let i = (row % 2) * 3; i < w; i += 6) { P.r(x + i, y + j + 1, 1, hh - 1, R[3]); if (hash(i, row, seed) > .8) P.r(x + i + 1, y + j + 1, 4, Math.max(0, hh - 2), R[1]); if (hash(i, row, seed + 9) < .12) P.r(x + i + 1, y + j + 1, 4, Math.max(0, hh - 2), R[3]); }
    }
  }
  /* 옆으로 누운 지붕(사다리꼴) */
  function roofSide(P, x, y, w, h, c, sl = 6) {
    const R = ramp(c);
    P.img(cut(w, h, T => shingles(T, 0, 0, w, h, c, w + h), [[sl, 0], [w - sl, 0], [w, h], [0, h]]), x, y);
    P.r(x + sl, y, w - 2 * sl, 2, R[0]).r(x + sl, y + 2, w - 2 * sl, 1, R[3]);
    P.line(x + sl - 1, y, x, y + h - 1, R[0]).line(x + w - sl, y, x + w - 1, y + h - 1, R[4]);
    P.r(x, y + h - 2, w, 2, R[4]).r(x, y + h - 3, w, 1, R[3]);
  }
  /* 정면 박공: 삼각 지붕 띠 두 개. 안쪽은 fill(삼각형 꼭짓점)로 채운다 */
  function roofGable(P, x, y, w, h, c, th = 6, fill) {
    const R = ramp(c), ax = x + w / 2, k = th * 1.6;
    if (fill) fill([[ax, y + th - 1], [x + w - th - 1, y + h + 1], [x + th + 1, y + h + 1]]);
    P.poly([[ax, y], [x + w, y + h], [x + w, y + h + 3], [x + w - k, y + h + 3], [ax, y + th + 2], [x + k, y + h + 3], [x, y + h + 3], [x, y + h]], R[2]);
    P.line(ax - 1, y, x, y + h, R[0]).line(ax - 1, y + 1, x + 1, y + h, R[1]).line(ax, y, x + w - 1, y + h, R[1]);
    for (let i = 6; i < w / 2 - 2; i += 7) { const yy = y + h * (1 - i / (w / 2)); P.line(x + i, yy + 1, x + i + th * 1.3, yy + th * .9, R[3]); P.line(x + w - 1 - i, yy + 1, x + w - 1 - i - th * 1.3, yy + th * .9, R[4]); }
    P.line(ax, y + th + 2, x + k, y + h + 3, R[4]).line(ax, y + th + 2, x + w - k - 1, y + h + 3, R[4]);
    P.r(x, y + h + 2, Math.round(k), 1, R[4]).r(Math.round(x + w - k), y + h + 2, Math.round(k), 1, R[4]);
  }

  /* ── 문·창·장식 ── */
  function door(P, x, y, w, h, c = C.woodD, o = {}) {
    const R = ramp(c), F = ramp(o.frame || C.woodK);
    P.r(x - 2, y - 2, w + 4, h + 2, F[2]).r(x - 2, y - 2, w + 4, 1, F[1]).r(x - 2, y - 2, 1, h + 2, F[1]).r(x + w + 1, y - 2, 1, h + 2, F[4]);
    if (o.arch) { P.r(x - 1, y - 3, w + 2, 1, F[2]).r(x, y - 4, w, 1, F[2]); }
    if (o.open) { P.r(x, y, w, h, '#2f2433').r(x, y, w, 3, '#231a28'); P.dith(x, y + h - 6, w, 6, '#4a3a4a'); return; }
    P.r(x, y, w, h, R[2]);
    const n = o.double ? 2 : 1, pw = w / n;
    for (let k = 0; k < n; k++) { const px = Math.round(x + k * pw); P.r(px, y, 1, h, R[1]); P.r(Math.round(px + pw) - 1, y, 1, h, R[4]); for (let i = 3; i < pw - 2; i += 4) P.r(px + i, y + 1, 1, h - 1, R[3]); P.r(px + 1, y + 3, Math.round(pw) - 2, 1, F[3]).r(px + 1, y + h - 5, Math.round(pw) - 2, 1, F[3]); }
    if (o.arch) P.r(x, y, w, 1, R[4]);
    if (o.double) { P.p(x + w / 2 - 2, y + h / 2, C.goldL).p(x + w / 2 + 1, y + h / 2, C.goldL); } else P.r(x + w - 4, y + Math.round(h / 2), 2, 2, C.gold).p(x + w - 4, y + Math.round(h / 2), C.goldL);
    P.r(x - 3, y + h, w + 6, 2, C.stoneL).r(x - 3, y + h + 1, w + 6, 1, C.stoneD);
  }
  function win(P, x, y, w, h, o = {}) {
    const F = ramp(o.frame || C.woodK), g = o.lit === false ? C.night : C.glass, gd = o.lit === false ? '#2d3760' : C.glassD;
    P.r(x - 1, y - 1, w + 2, h + 2, F[2]).r(x - 1, y - 1, w + 2, 1, F[1]).r(x + w, y - 1, 1, h + 2, F[4]);
    P.r(x, y, w, h, g).r(x, y + Math.round(h * .55), w, h - Math.round(h * .55), gd);
    if (o.lit === false) P.line(x + 1, y + h - 2, x + w - 2, y + 1, '#6f86c0'); else P.r(x + 1, y + 1, 2, 1, '#fff6c8');
    if (w > 6) P.r(x + Math.floor(w / 2), y, 1, h, F[2]); if (h > 7) P.r(x, y + Math.floor(h / 2), w, 1, F[2]);
    if (o.arch) { P.r(x, y - 2, w, 1, F[2]).p(x - 1, y - 1, F[2]); }
    if (o.board) { P.line(x - 1, y, x + w, y + h - 1, C.woodL, 2).line(x + w - 1, y, x - 1, y + h - 1, C.wood, 2); }
    P.r(x - 2, y + h + 1, w + 4, 2, F[1]).r(x - 2, y + h + 2, w + 4, 1, F[4]);
    if (o.box) { P.r(x - 1, y + h + 1, w + 2, 3, C.woodD); for (let i = 0; i < w; i += 3) P.p(x + i, y + h, i % 2 ? '#e86a8a' : '#ffd166').p(x + i + 1, y + h + 1, C.green); }
  }
  function chimney(P, x, y, w, h, c = C.stoneD) { wallBrick(P, x, y, w, h, c, 11); const R = ramp(c); P.r(x - 1, y, w + 2, 3, R[1]).r(x - 1, y + 2, w + 2, 1, R[4]).r(x, y, 1, h, R[1]); }
  function flag(P, x, y, h, c, o = {}) {
    const R = ramp(c); P.r(x, y, 2, h, C.woodD).r(x, y, 1, h, C.woodL).r(x - 1, y - 2, 4, 2, C.gold);
    const fw = o.w || 14, fh = o.h || 9, dir = o.left ? -1 : 1, fx = dir > 0 ? x + 2 : x - fw;
    for (let i = 0; i < fw; i++) { const k = dir > 0 ? i : fw - 1 - i, yy = y + 1 + Math.round(Math.sin(k * .7) * 1.2); P.r(fx + i, yy, 1, fh, k % 5 < 3 ? R[2] : R[3]).p(fx + i, yy, R[1]); }
    if (o.icon) o.icon(P, fx + Math.floor(fw / 2), y + 1 + Math.floor(fh / 2));
  }
  function banner(P, x, y, w, h, c, icon) { const R = ramp(c); P.r(x, y, w, h, R[2]).r(x, y, 1, h, R[1]).r(x + w - 1, y, 1, h, R[4]).r(x - 1, y - 1, w + 2, 2, C.goldD); P.poly([[x, y + h], [x + w, y + h], [x + w, y + h + 4], [x + w / 2, y + h + 1], [x, y + h + 4]], R[2]); P.r(x, y + h - 1, w, 1, C.gold); if (icon) icon(P, x + Math.floor(w / 2), y + Math.floor(h / 2)); }
  function lantern(P, x, y, c = C.goldL) { P.r(x, y, 1, 3, C.woodK).r(x - 2, y + 3, 5, 1, C.woodK).r(x - 1, y + 4, 3, 4, c).r(x - 1, y + 6, 3, 2, mix(c, '#f2a93b', .5)).p(x, y + 5, '#fff').r(x - 2, y + 8, 5, 1, C.woodK); }
  function plaque(P, x, y, w, h, icon, c = C.woodL) { const R = ramp(c); P.r(x, y, w, h, R[2]).r(x, y, w, 1, R[0]).r(x, y + h - 1, w, 1, R[4]).r(x, y, 1, h, R[1]).r(x + w - 1, y, 1, h, R[4]); P.p(x + 1, y + 1, C.goldL).p(x + w - 2, y + 1, C.goldL).p(x + 1, y + h - 2, C.goldD).p(x + w - 2, y + h - 2, C.goldD); if (icon) icon(P, x + Math.floor(w / 2), y + Math.floor(h / 2)); }

  /* ── 작은 문양(가운데 기준) ── */
  const ICON = {
    tri(P, x, y, c = C.woodK) { P.line(x - 4, y + 3, x + 4, y + 3, c).line(x - 4, y + 3, x, y - 4, c).line(x + 4, y + 3, x, y - 4, c).line(x - 2, y, x + 2, y, c); },
    disc(P, x, y) { P.r(x - 4, y + 2, 9, 2, C.goldD).r(x - 3, y, 7, 2, C.gold).r(x - 2, y - 2, 5, 2, C.goldL).r(x, y - 4, 1, 2, C.woodK); },
    cross(P, x, y, c = '#4fae6a') { P.r(x - 1, y - 3, 3, 7, c).r(x - 3, y - 1, 7, 3, c); },
    die(P, x, y) { P.r(x - 3, y - 3, 7, 7, '#fffdf2').r(x - 3, y + 3, 7, 1, '#d9d2c0').p(x - 2, y - 2, '#2a1f2d').p(x + 2, y + 2, '#2a1f2d').p(x, y, '#c9473f').p(x + 2, y - 2, '#2a1f2d').p(x - 2, y + 2, '#2a1f2d'); },
    bean(P, x, y) { P.ell(x - 1, y, 2, 3, '#7dbb5a').ell(x + 1, y, 2, 3, '#5a9e4f').p(x, y - 2, '#a3d46b'); },
    anchor(P, x, y, c = '#3b4a7a') { P.r(x, y - 3, 1, 7, c).r(x - 2, y - 2, 5, 1, c).p(x, y - 4, c).line(x - 3, y + 1, x - 1, y + 3, c).line(x + 3, y + 1, x + 1, y + 3, c).p(x - 3, y, c).p(x + 3, y, c); },
    gear(P, x, y, c = '#6f7890') { P.ell(x, y, 3, 3, c).p(x, y, '#2a1f2d'); for (const [a, b] of [[0, -4], [0, 4], [-4, 0], [4, 0], [-3, -3], [3, 3], [-3, 3], [3, -3]]) P.p(x + a, y + b, c); },
    compass(P, x, y) { P.ell(x, y, 4, 4, '#fffdf2').ring(x, y, 4, 4, C.goldD).line(x, y - 3, x, y, '#c9473f').line(x, y, x, y + 3, '#3b4a7a').p(x - 3, y, C.goldD).p(x + 3, y, C.goldD); },
    book(P, x, y) { P.r(x - 4, y - 2, 4, 5, '#fffdf2').r(x + 1, y - 2, 4, 5, '#fffdf2').r(x, y - 2, 1, 6, C.woodK).r(x - 4, y + 3, 9, 1, C.red).r(x - 3, y - 1, 2, 1, '#9d9585').r(x + 2, y - 1, 2, 1, '#9d9585').r(x - 3, y + 1, 2, 1, '#9d9585').r(x + 2, y + 1, 2, 1, '#9d9585'); },
    star(P, x, y, c = C.goldL) { P.r(x, y - 3, 1, 7, c).r(x - 3, y, 7, 1, c).r(x - 1, y - 1, 3, 3, c).p(x, y, '#fff'); },
    gem(P, x, y, c = '#6fe0e8') { P.poly([[x, y - 4], [x + 4, y - 1], [x, y + 5], [x - 3, y - 1]], c); P.line(x - 3, y - 1, x + 3, y - 1, lite(c, .5)).line(x, y - 4, x, y + 4, dark(c, .25)); }
  };

  /* ══ 건물: { img, ax(문 가운데), ay(땅 높이), door(문 너비), depth(발 디딜 수 없는 깊이) } ══ */
  const B = {};
  const done = (c, ax, o = {}) => { const img = outline(c, .22); return { img, ax: ax + 1, ay: c.height + 1, w: img.width, h: img.height, door: o.door || 12, depth: o.depth || 20 }; };

  /* 서장 · 버티는 다리 공방: 삼각 트러스가 드러난 목공방 */
  B.truss = () => done(make(108, 100, P => {
    wallWood(P, 10, 58, 88, 36, '#cf9a62'); foot(P, 8, 94, 92);
    roofGable(P, 2, 8, 104, 48, C.teal, 6, t => { P.poly(t, '#6b422e'); P.poly([[54, 22], [86, 56], [22, 56]], '#553426'); });
    const bm = (x0, y0, x1, y1) => { P.line(x0, y0, x1, y1, C.woodL, 3); P.line(x0, y0 + 2, x1, y1 + 2, C.woodD); };
    P.r(14, 53, 80, 4, C.woodL).r(14, 53, 80, 1, '#f6cf94').r(14, 56, 80, 1, C.woodD);
    bm(53, 16, 53, 52); bm(34, 34, 34, 52); bm(72, 34, 72, 52); bm(34, 36, 52, 52); bm(72, 36, 55, 52); bm(18, 50, 33, 36); bm(89, 50, 74, 36);
    for (const [x, y] of [[54, 15], [35, 34], [73, 34], [54, 53], [35, 53], [73, 53]]) P.r(x - 2, y, 4, 4, C.iron).p(x - 1, y + 1, '#dfe6ee');
    eave(P, 10, 58, 88);
    door(P, 41, 66, 26, 28, C.woodD, { open: true, frame: C.woodD });
    P.line(45, 90, 63, 90, C.gold, 1).line(45, 90, 49, 84, C.gold).line(49, 84, 54, 90, C.gold).line(54, 90, 59, 84, C.gold).line(59, 84, 63, 90, C.gold).line(49, 84, 59, 84, C.gold); P.r(44, 91, 2, 3, C.woodL).r(62, 91, 2, 3, C.woodL);
    win(P, 18, 70, 11, 11); win(P, 79, 70, 11, 11);
    P.r(12, 88, 14, 2, C.woodL).r(13, 86, 12, 2, C.wood).r(15, 84, 9, 2, C.woodL).p(12, 88, C.woodK).p(25, 88, C.woodK);
  }), 54, { door: 26, depth: 22 });

  /* 9회 · 무너지는 탑의 사원: 지붕 위에 금 원판이 쌓인 탑 */
  B.temple = () => done(make(116, 136, P => {
    for (let i = 0; i < 3; i++) { P.r(2 + i * 6, 124 + (2 - i) * 4 - 8, 112 - i * 12, 4, i % 2 ? C.stone : C.stoneL).r(2 + i * 6, 127 + (2 - i) * 4 - 8, 112 - i * 12, 1, C.stoneD); }
    wallStone(P, 16, 82, 84, 38, '#d8cfba', 4);
    P.r(8, 72, 100, 10, C.stoneL).r(8, 72, 100, 1, '#fffdf2').r(8, 79, 100, 3, C.stone).r(8, 81, 100, 1, C.stoneD); for (let i = 12; i < 106; i += 8) P.r(i, 75, 4, 3, C.gold).r(i, 77, 4, 1, C.goldD);
    eave(P, 16, 82, 84);
    for (const x of [18, 36, 74, 92]) { P.r(x, 84, 7, 36, C.stoneL).r(x, 84, 2, 36, '#fffdf2').r(x + 5, 84, 2, 36, C.stone).r(x - 1, 84, 9, 2, C.stone).r(x - 1, 117, 9, 3, C.stone).r(x - 1, 119, 9, 1, C.stoneD); }
    door(P, 50, 92, 16, 28, '#7a4a34', { arch: true, frame: C.goldD });
    P.r(54, 86, 8, 3, C.gold).p(57, 87, '#c9473f').p(58, 87, '#c9473f');
    for (const x of [24, 90]) { P.r(x, 44, 3, 28, '#bfeef0').r(x, 44, 1, 28, '#ffffff').r(x + 2, 44, 1, 28, '#7fcad6').p(x + 1, 42, '#ffffff').p(x + 1, 43, '#bfeef0').r(x - 2, 70, 7, 2, C.goldD); }
    P.r(57, 8, 3, 64, '#bfeef0').r(57, 8, 1, 64, '#ffffff').r(59, 8, 1, 64, '#7fcad6'); ICON.gem(P, 58, 6, '#bfeef0');
    for (let i = 0; i < 7; i++) {
      const w = 62 - i * 8, x = 58 - w / 2 + 1, y = 65 - i * 7;
      P.r(x, y, w, 7, C.gold).r(x + 1, y, w - 2, 2, C.goldL).r(x + 2, y, Math.max(2, w / 4), 1, '#fff6c8').r(x, y + 5, w, 2, C.goldD).r(x, y + 6, w, 1, '#8f5a22');
      P.r(x, y + 1, 1, 5, C.goldL).r(x + w - 1, y + 1, 1, 5, '#8f5a22').r(x + w - 3, y + 2, 2, 3, C.goldD);
      for (let k = 4; k < w - 3; k += 6) P.p(x + k, y + 3, C.goldD);
    }
  }), 58, { door: 16, depth: 24 });

  /* 10회 · 열병의 마을 진료소 */
  B.clinic = () => done(make(104, 98, P => {
    chimney(P, 70, 6, 10, 22);
    wallPlaster(P, 12, 54, 80, 36, '#f1e3c4', '#7a5240', 4); foot(P, 10, 90, 84);
    roofSide(P, 4, 16, 96, 40, C.purple, 8); eave(P, 12, 56, 80);
    door(P, 45, 66, 14, 24, '#6b8f6a', { arch: true });
    win(P, 20, 66, 12, 12, { board: true, lit: false }); win(P, 72, 66, 12, 12, { box: true });
    P.r(42, 28, 20, 16, '#fffdf2').r(42, 28, 20, 1, '#fff').r(42, 43, 20, 1, '#cfc7b4').r(41, 27, 22, 1, C.woodK).r(41, 44, 22, 1, C.woodK).r(41, 27, 1, 18, C.woodK).r(62, 27, 1, 18, C.woodK); ICON.cross(P, 52, 36);
    lantern(P, 38, 62, '#b8f28a'); lantern(P, 66, 62, '#b8f28a');
  }), 52, { door: 14, depth: 20 });

  /* 10회 둘레의 작은 집(꾸밈). 빨간 x 표는 병이 번진 집 */
  B.cottage = (c = C.red, sick = false, seed = 0) => done(make(60, 62, P => {
    if (seed % 3 === 0) chimney(P, 40, 2, 7, 12);
    wallPlaster(P, 8, 34, 44, 22, sick ? '#e3d6bc' : '#f4e6c4', '#7a5240', 2); foot(P, 6, 56, 48);
    roofSide(P, 2, 8, 56, 28, c, 7); eave(P, 8, 36, 44);
    door(P, 24, 40, 10, 16, sick ? '#6b5a52' : C.woodD); win(P, 12, 42, 7, 7, { lit: !sick, board: sick }); win(P, 40, 42, 7, 7, { lit: !sick && seed % 2 === 0 });
    if (sick) { P.line(25, 42, 32, 52, '#c9473f', 2).line(32, 42, 25, 52, '#c9473f', 2); }
  }), 30, { door: 0, depth: 16 });

  /* 11회 · 주사위 상인의 시장: 줄무늬 천막 */
  B.market = () => done(make(128, 96, P => {
    P.r(10, 52, 3, 40, C.woodD).r(10, 52, 1, 40, C.woodL).r(115, 52, 3, 40, C.woodD).r(115, 52, 1, 40, C.woodL);
    P.r(14, 56, 100, 36, '#4a3340').dith(14, 56, 100, 8, '#2f2433');
    P.img(cut(128, 46, T => { for (let i = 0; i < 128; i += 12) { T.r(i, 0, 6, 46, '#d9534a').r(i + 6, 0, 6, 46, '#fbf0d4'); T.r(i, 0, 1, 46, '#ef7a66').r(i + 5, 0, 1, 46, '#a83a3c').r(i + 11, 0, 1, 46, '#d9c9a3'); } T.r(0, 0, 128, 2, '#fff6dc'); T.dith(0, 28, 128, 4, 'rgba(42,31,45,.16)'); T.r(0, 32, 128, 14, 'rgba(42,31,45,.16)'); }, [[30, 0], [98, 0], [126, 38], [2, 38]]), 0, 16);
    for (let i = 2; i < 126; i += 12) { const red = ((i - 2) / 12) % 2 === 0; P.r(i, 54, 12, 5, red ? '#d9534a' : '#fbf0d4').r(i + 1, 59, 10, 2, red ? '#d9534a' : '#fbf0d4').r(i + 3, 61, 6, 1, red ? '#a83a3c' : '#d9c9a3').r(i, 54, 12, 1, red ? '#a83a3c' : '#d9c9a3'); }
    P.r(62, 10, 3, 8, C.woodD); P.poly([[56, 2], [68, 0], [74, 5], [62, 7]], '#fffdf2'); P.poly([[56, 2], [62, 7], [62, 18], [56, 13]], '#e9e2cf'); P.poly([[62, 7], [74, 5], [74, 16], [62, 18]], '#d1c8b2');
    P.p(64, 3, '#c9473f').p(65, 4, '#c9473f').p(58, 7, '#2a1f2d').p(59, 12, '#2a1f2d').p(65, 9, '#2a1f2d').p(71, 8, '#2a1f2d').p(68, 12, '#2a1f2d').p(65, 15, '#2a1f2d').p(71, 14, '#2a1f2d');
    for (const [x, w] of [[12, 38], [78, 38]]) { wallWood(P, x, 74, w, 18, '#b9773f'); P.r(x - 2, 70, w + 4, 5, C.woodL).r(x - 2, 70, w + 4, 1, '#f6cf94').r(x - 2, 74, w + 4, 1, C.woodD); }
    for (const x of [16, 28, 40]) ICON.die(P, x + 2, 66);
    P.r(84, 62, 10, 8, '#e3c58f').r(84, 62, 10, 2, '#f1dcae').r(87, 60, 4, 2, '#c9a868'); P.r(98, 60, 12, 10, '#b9773f').r(98, 60, 12, 2, C.woodL); for (let i = 0; i < 4; i++) P.r(99 + i * 3, 58, 2, 2, i % 2 ? '#ffd166' : '#e86a8a');
    P.r(52, 66, 24, 26, '#2f2433').dith(52, 82, 24, 10, '#4a3a4a'); P.r(50, 62, 2, 30, C.woodD).r(76, 62, 2, 30, C.woodD);
  }), 64, { door: 24, depth: 22 });

  /* 15회 · 콩밭과 둥근 연못의 헛간 */
  B.barn = () => done(make(104, 100, P => {
    const body = [[12, 94], [12, 50], [20, 30], [38, 14], [66, 14], [84, 30], [92, 50], [92, 94]];
    P.img(cut(104, 100, T => wallWood(T, 12, 14, 80, 80, '#c9473f', 8), body), 0, 0);
    const R = ramp('#8a5a3c');
    const edge = (a, b) => { P.line(a[0], a[1], b[0], b[1], R[2], 4); P.line(a[0], a[1], b[0], b[1], R[0]); P.line(a[0], a[1] + 3, b[0], b[1] + 3, R[4]); };
    edge([6, 50], [16, 28]); edge([16, 28], [36, 10]); edge([36, 10], [66, 10]); edge([68, 10], [86, 28]); edge([86, 28], [96, 50]);
    foot(P, 10, 94, 84);
    P.r(12, 50, 80, 2, '#fbf0d4').r(12, 52, 80, 1, '#8f3338');
    P.r(44, 22, 16, 14, '#3a2a30').r(43, 21, 18, 1, '#fbf0d4').r(43, 36, 18, 1, '#fbf0d4').r(43, 21, 1, 16, '#fbf0d4').r(60, 21, 1, 16, '#fbf0d4'); P.r(45, 30, 14, 6, '#e8c45a').r(46, 28, 5, 2, '#f6dc7a').r(53, 29, 5, 1, '#f6dc7a');
    P.r(38, 60, 28, 34, '#9c3238'); P.r(38, 60, 28, 1, '#fbf0d4').r(38, 60, 1, 34, '#fbf0d4').r(65, 60, 1, 34, '#fbf0d4');
    P.line(39, 61, 45, 93, '#fbf0d4').line(64, 61, 58, 93, '#fbf0d4');
    P.r(46, 66, 12, 28, '#2f2433').dith(46, 84, 12, 10, '#4a3a4a').r(45, 65, 14, 1, '#fbf0d4').r(45, 65, 1, 29, '#fbf0d4').r(58, 65, 1, 29, '#fbf0d4');
    P.ell(22, 88, 6, 6, '#e3c58f').r(19, 80, 6, 3, '#c9a868').ell(20, 86, 3, 2, '#f1dcae'); ICON.bean(P, 23, 90);
    P.ell(82, 89, 5, 5, '#e3c58f').r(80, 82, 5, 3, '#c9a868');
  }), 52, { door: 12, depth: 22 });

  /* 16회 · 소문의 항구 창고 */
  B.harbor = () => done(make(120, 98, P => {
    wallWood(P, 10, 48, 100, 16, '#a9c0cf'); wallStone(P, 10, 64, 100, 26, '#b9b3a6', 6); foot(P, 8, 90, 104);
    roofSide(P, 2, 12, 116, 38, C.blue, 8); eave(P, 10, 50, 100);
    door(P, 50, 66, 20, 24, '#7a5240', { double: true });
    for (const x of [24, 90]) { P.ell(x, 74, 5, 5, C.woodK).ell(x, 74, 4, 4, C.glass).ell(x, 76, 3, 2, C.glassD).r(x - 4, 74, 9, 1, C.woodK).r(x, 70, 1, 9, C.woodK); }
    plaque(P, 52, 50, 16, 12, ICON.anchor, '#f1d9a8');
    P.r(96, 30, 22, 3, C.woodD).r(96, 30, 22, 1, C.woodL).r(115, 33, 1, 20, '#d9c9a3'); P.r(110, 53, 10, 10, C.wood).r(110, 53, 10, 2, C.woodL).r(110, 57, 10, 1, C.woodK).r(114, 53, 1, 10, C.woodK);
  }), 60, { door: 20, depth: 22 });

  /* 17회 · 기계 공방 */
  B.works = () => done(make(112, 112, P => {
    chimney(P, 76, 6, 14, 46, '#9a5a4a'); P.r(75, 4, 16, 4, C.iron).r(75, 4, 16, 1, '#dfe6ee');
    wallBrick(P, 10, 58, 92, 46, '#b8604a', 3); foot(P, 8, 104, 96, '#6f7890');
    P.r(6, 46, 100, 12, '#8f98ac').r(6, 46, 100, 2, '#dfe6ee').r(6, 55, 100, 3, '#5d6480'); for (let i = 10; i < 104; i += 8) P.p(i, 51, '#4a5068').p(i, 50, '#dfe6ee');
    eave(P, 10, 58, 92);
    const gear = (cx, cy, r, c) => { const R = ramp(c); for (let a = 0; a < 8; a++) { const t = a * Math.PI / 4; P.r(cx + Math.cos(t) * (r + 1) - 2, cy + Math.sin(t) * (r + 1) - 2, 4, 4, R[2]); } P.ell(cx, cy, r, r, R[2]).ell(cx - 1, cy - 1, r - 2, r - 2, R[1]).ell(cx, cy, r - 3, r - 3, R[2]).ell(cx, cy, r / 2.4, r / 2.4, R[4]).ell(cx, cy, 1, 1, C.goldL); };
    gear(30, 44, 12, '#c98a2b'); gear(50, 36, 7, '#8f98ac');
    door(P, 48, 76, 16, 28, '#6f7890', { frame: '#4a5068' }); for (let j = 80; j < 100; j += 5) P.r(49, j, 14, 1, '#4a5068');
    P.ell(26, 78, 7, 7, '#4a5068').ell(26, 78, 5, 5, '#2d4a5a').ell(26, 78, 3, 3, '#6fe0e8').ell(25, 77, 1, 1, '#fff');
    win(P, 78, 72, 14, 12, { frame: '#4a5068' });
    P.r(14, 62, 3, 42, '#8f98ac').r(14, 62, 1, 42, '#dfe6ee').r(40, 62, 3, 8, '#8f98ac'); P.r(13, 84, 5, 3, '#5d6480');
    P.r(98, 20, 1, 26, '#5d6480').ell(98, 18, 2, 2, '#e86a8a').p(97, 17, '#fff');
  }), 56, { door: 16, depth: 22 });

  /* 18회 · 탐험대 본부 */
  B.hq = () => done(make(156, 126, P => {
    flag(P, 20, 4, 22, C.red, { icon: (p, x, y) => p.p(x, y, C.goldL) }); flag(P, 134, 4, 22, C.red, { left: true, icon: (p, x, y) => p.p(x, y, C.goldL) });
    wallStone(P, 16, 84, 124, 34, '#cbc3b2', 9); foot(P, 14, 118, 128);
    wallPlaster(P, 10, 60, 136, 26, '#f4e6c4', '#7a5240', 8);
    roofSide(P, 2, 20, 152, 42, '#3f6f9f', 10); eave(P, 10, 62, 136);
    roofGable(P, 52, 8, 52, 30, '#3f6f9f', 5, t => P.poly(t, '#f4e6c4')); P.r(58, 41, 40, 20, '#f4e6c4').r(58, 41, 2, 20, C.woodD).r(96, 41, 2, 20, C.woodD); ICON.compass(P, 78, 32); win(P, 71, 46, 14, 11, { arch: true });
    door(P, 65, 88, 26, 30, '#8a5a3c', { double: true, arch: true, frame: C.goldD });
    banner(P, 46, 86, 10, 20, C.red, (p, x, y) => ICON.star(p, x, y)); banner(P, 100, 86, 10, 20, C.red, (p, x, y) => ICON.star(p, x, y));
    win(P, 24, 96, 12, 12, { box: true }); win(P, 120, 96, 12, 12, { box: true });
    win(P, 22, 67, 11, 11); win(P, 42, 67, 11, 11); win(P, 103, 67, 11, 11); win(P, 123, 67, 11, 11);
    lantern(P, 60, 92); lantern(P, 95, 92);
  }), 78, { door: 26, depth: 26 });

  /* 19회 · 기록 보관소 */
  B.archive = () => done(make(128, 116, P => {
    P.r(2, 106, 124, 5, C.stoneL).r(2, 110, 124, 1, C.stoneD).r(6, 101, 116, 5, C.stone).r(6, 101, 116, 1, C.stoneL).r(6, 105, 116, 1, C.stoneD);
    wallStone(P, 14, 60, 100, 42, '#e9dfc8', 12);
    P.r(8, 52, 112, 8, C.stoneL).r(8, 52, 112, 1, '#fffdf2').r(8, 58, 112, 2, C.stone).r(8, 59, 112, 1, C.stoneD);
    roofGable(P, 4, 16, 120, 34, C.teal, 6, t => P.poly(t, '#e9dfc8')); P.ell(64, 40, 9, 8, '#d8ccb0'); ICON.book(P, 64, 40);
    eave(P, 14, 60, 100);
    for (const x of [16, 38, 82, 104]) { P.r(x, 62, 8, 40, C.stoneL).r(x, 62, 2, 40, '#fffdf2').r(x + 6, 62, 2, 40, C.stone).r(x + 3, 62, 1, 40, '#f2ead8').r(x - 1, 62, 10, 3, C.stone).r(x - 1, 99, 10, 3, C.stone).r(x - 1, 101, 10, 1, C.stoneD); }
    door(P, 55, 72, 18, 30, '#3f6f6a', { double: true, arch: true, frame: C.goldD });
    win(P, 27, 70, 8, 18, { arch: true, lit: false, frame: C.stoneD }); win(P, 93, 70, 8, 18, { arch: true, lit: false, frame: C.stoneD });
  }), 64, { door: 18, depth: 22 });

  /* 20회 · 등대 */
  B.light = () => done(make(72, 156, P => {
    P.r(10, 144, 52, 8, C.stone).r(10, 144, 52, 1, C.stoneL).r(10, 150, 52, 2, C.stoneD); for (let i = 14; i < 60; i += 8) P.r(i, 145, 1, 6, C.stoneD);
    P.img(cut(72, 156, T => { for (let j = 0; j < 100; j++) { const band = Math.floor(j / 20) % 2 === 0; T.r(16, 44 + j, 40, 1, band ? '#fbf6ea' : '#d2553f'); if (j % 20 === 19) T.r(16, 44 + j, 40, 1, band ? '#d9d2c0' : '#9c3238'); } T.r(16, 44, 9, 100, 'rgba(255,255,255,.32)'); T.r(44, 44, 12, 100, 'rgba(42,31,45,.2)'); T.dith(40, 44, 4, 100, 'rgba(42,31,45,.2)'); }, [[24, 44], [48, 44], [56, 144], [16, 144]]), 0, 0);
    win(P, 33, 62, 6, 9, { lit: false, arch: true }); win(P, 33, 98, 6, 9, { arch: true });
    door(P, 30, 122, 12, 22, '#3f6f9f', { arch: true });
    P.r(18, 38, 36, 6, '#4a5068').r(18, 38, 36, 1, '#8f98ac').r(18, 43, 36, 1, '#2a1f2d'); for (let i = 19; i < 54; i += 4) P.r(i, 31, 1, 7, '#4a5068'); P.r(18, 30, 36, 1, '#8f98ac');
    P.r(26, 18, 20, 20, '#ffe08a').r(26, 18, 20, 5, '#fff6c8').r(26, 32, 20, 6, '#f2a93b').r(26, 18, 1, 20, '#4a5068').r(45, 18, 1, 20, '#4a5068').r(35, 18, 2, 20, '#4a5068').ell(36, 27, 4, 5, '#fffdf2');
    P.poly([[22, 18], [50, 18], [40, 6], [32, 6]], '#c9473f'); P.line(22, 17, 32, 6, '#ef7a66').line(50, 17, 40, 6, '#8f3338').r(22, 17, 28, 2, '#8f3338').r(35, 1, 2, 6, '#4a5068').ell(36, 1, 1, 1, C.goldL);
  }), 36, { door: 12, depth: 14 });

  /* 닫힌 곳 · 수정 동굴(다면체) */
  B.cave = () => done(make(100, 70, P => {
    const R = ramp('#8f8a96');
    P.ell(50, 48, 46, 22, R[2]).ell(34, 36, 26, 22, R[2]).ell(64, 32, 26, 24, R[2]).ell(50, 60, 48, 8, R[3]);
    P.ell(28, 28, 14, 10, R[1]).ell(60, 20, 14, 8, R[1]).ell(24, 24, 6, 4, R[0]).ell(56, 16, 6, 3, R[0]);
    P.ell(76, 44, 12, 14, R[3]).ell(82, 52, 8, 8, R[4]); P.line(40, 20, 46, 34, R[3]).line(70, 30, 66, 44, R[4]).line(14, 46, 26, 52, R[3]);
    P.ell(50, 52, 12, 14, '#2f2433').r(38, 52, 25, 16, '#2f2433').ell(50, 50, 9, 10, '#231a28');
    P.line(36, 46, 64, 58, C.woodL, 3).line(36, 46, 64, 58, C.wood).line(64, 44, 36, 60, C.wood, 3).r(38, 62, 24, 3, C.woodL).p(40, 63, C.woodK).p(59, 63, C.woodK);
    const gem = (x, y, s, c) => { P.poly([[x, y - s * 2], [x + s, y - s * .6], [x + s * .6, y + s], [x - s * .6, y + s], [x - s, y - s * .6]], c); P.poly([[x, y - s * 2], [x - s, y - s * .6], [x - s * .6, y + s], [x, y]], lite(c, .45)); P.line(x, y - s * 2, x, y, '#ffffff'); };
    gem(20, 40, 5, '#6fe0e8'); gem(84, 32, 6, '#c59ae8'); gem(74, 24, 3, '#6fe0e8'); gem(12, 54, 3, '#f5a3c8'); gem(46, 12, 4, '#c59ae8');
  }), 50, { door: 20, depth: 16 });

  /* 과학 섬의 천막(공사 중인 다리 건너편) */
  B.tent = () => done(make(44, 40, P => { P.poly([[22, 4], [42, 36], [2, 36]], '#e3c58f'); P.poly([[22, 4], [2, 36], [14, 36]], '#f1dcae'); P.poly([[22, 12], [28, 36], [16, 36]], '#4a3340'); P.r(21, 0, 2, 6, C.woodD); P.r(23, 0, 6, 4, '#4fae6a'); }), 22, { door: 0, depth: 10 });

  /* ══ 나무·소품: { img, ax, ay, r(부딪히는 반지름) 또는 box:[너비, 깊이], flat(밟고 지나감) } ══ */
  const A = {};
  A.tree = (seed = 0, c = '#5a9e4f') => {
    const r = rng(seed * 7 + 3), R = ramp(c);
    return { img: outline(make(40, 50, P => {
      P.r(17, 34, 6, 14, '#8a5a3c').r(17, 34, 2, 14, '#b9773f').r(21, 34, 2, 14, '#5d3b2c').r(15, 46, 3, 2, '#8a5a3c').r(22, 46, 3, 2, '#5d3b2c');
      const blobs = [[20, 22, 15, 13], [11, 26, 9, 9], [29, 25, 9, 10], [20, 12, 11, 9], [13, 16, 8, 7], [27, 15, 8, 7]];
      for (const [x, y, rx, ry] of blobs) P.ell(x, y + 2, rx, ry, R[4]);
      for (const [x, y, rx, ry] of blobs) P.ell(x, y, rx, ry, R[2]);
      for (const [x, y, rx, ry] of blobs) P.ell(x + 3, y + 3, rx - 4, ry - 4, R[3]);
      for (const [x, y, rx, ry] of blobs) P.ell(x - 2, y - 2, rx - 3, ry - 3, R[2]);
      for (const [x, y, rx, ry] of blobs.slice(3).concat([blobs[1]])) P.ell(x - 2, y - 2, rx - 4, ry - 4, R[1]);
      P.ell(17, 9, 4, 3, R[0]).ell(11, 14, 3, 2, R[0]).ell(9, 23, 2, 2, R[0]);
      for (let i = 0; i < 22; i++) { const x = 6 + r() * 28, y = 6 + r() * 28; P.r(x, y, 2, 1, r() > .5 ? R[1] : R[3]); }
      if (seed % 5 === 0) for (let i = 0; i < 5; i++) P.r(8 + r() * 24, 10 + r() * 22, 2, 2, '#e8614a');
    }), .2), ax: 21, ay: 50, r: 5 };
  };
  A.pine = () => {
    const R = ramp('#3f8a5a');
    return { img: outline(make(30, 52, P => {
      P.r(13, 42, 4, 9, '#8a5a3c').r(13, 42, 1, 9, '#b9773f').r(16, 42, 1, 9, '#5d3b2c');
      for (let k = 0; k < 4; k++) { const y = 6 + k * 10, w = 10 + k * 6; P.poly([[15, y - 6], [15 + w / 2, y + 10], [15 - w / 2, y + 10]], R[2]); P.poly([[15, y - 6], [15 - w / 2, y + 10], [15 - w / 6, y + 10]], R[1]); P.poly([[15, y], [15 + w / 2, y + 10], [15 + w / 5, y + 10]], R[3]); P.r(15 - w / 2 + 1, y + 9, w - 2, 1, R[4]); }
      P.p(15, 1, R[0]).p(14, 4, R[0]);
    }), .2), ax: 16, ay: 52, r: 4 };
  };
  A.bush = (seed = 0, c = '#5a9e4f') => { const R = ramp(c); return { img: outline(make(20, 14, P => { P.ell(10, 9, 9, 5, R[3]).ell(7, 7, 6, 5, R[2]).ell(13, 7, 6, 5, R[2]).ell(6, 5, 3, 2, R[1]).ell(13, 5, 2, 2, R[1]); if (seed % 2) { P.p(5, 7, '#e86a8a').p(11, 4, '#e86a8a').p(15, 8, '#e86a8a').p(8, 10, '#ffd166'); } }), .2), ax: 11, ay: 14, r: 5 }; };
  A.rock = (seed = 0) => { const R = ramp('#a39c96'), big = seed % 2; return { img: outline(make(big ? 22 : 14, big ? 16 : 10, (P, w, h) => { P.ell(w / 2, h * .6, w / 2 - 1, h * .4, R[2]); P.ell(w * .4, h * .45, w * .3, h * .3, R[1]); P.ell(w * .34, h * .34, w * .14, h * .12, R[0]); P.ell(w * .7, h * .75, w * .22, h * .18, R[3]); }), .2), ax: big ? 12 : 8, ay: big ? 16 : 10, r: big ? 7 : 4 }; };
  A.flower = (seed = 0) => { const cs = ['#ffd166', '#e86a8a', '#fffdf2', '#c59ae8', '#ff9a5a'], c = cs[seed % 5]; return { img: make(7, 7, P => { P.r(3, 4, 1, 3, '#3f7d4a').p(2, 5, '#5a9e4f').p(3, 2, c).p(2, 3, c).p(4, 3, c).p(3, 4, c).p(3, 3, seed % 5 === 0 ? '#c98a2b' : '#ffd166'); }), ax: 3, ay: 7, flat: true }; };
  A.fence = (len = 3) => ({ img: outline(make(len * 12 + 2, 13, (P, w) => { for (let i = 0; i <= len; i++) { const x = i * 12 - (i === len ? 1 : 0); P.r(x, 1, 3, 12, '#c08650').r(x, 1, 1, 12, '#e0a86a').r(x, 0, 3, 1, '#e0a86a'); } P.r(0, 4, w, 2, '#c08650').r(0, 4, w, 1, '#e0a86a').r(0, 9, w, 2, '#a9703f').r(0, 9, w, 1, '#c08650'); }), .2), ax: len * 6 + 1, ay: 14, box: [len * 12 + 2, 4] });
  A.lamp = () => ({ img: outline(make(12, 34, P => { P.r(5, 8, 2, 25, '#4a5068').r(5, 8, 1, 25, '#8f98ac').r(3, 32, 6, 2, '#4a5068'); P.r(2, 2, 8, 7, '#ffe08a').r(2, 6, 8, 3, '#f2a93b').r(4, 3, 2, 2, '#fffdf2').r(1, 1, 10, 1, '#4a5068').r(1, 9, 10, 1, '#4a5068').r(4, 0, 4, 1, '#4a5068').r(1, 1, 1, 9, '#4a5068').r(10, 1, 1, 9, '#4a5068'); }), .2), ax: 7, ay: 35, r: 2 });
  A.signpost = () => ({ img: outline(make(22, 26, P => { P.r(10, 6, 2, 20, '#8a5a3c').r(10, 6, 1, 20, '#c08650'); P.poly([[2, 2], [16, 2], [20, 6], [16, 10], [2, 10]], '#e0a86a'); P.r(2, 2, 14, 1, '#f6cf94').r(2, 9, 14, 1, '#a9703f'); P.r(5, 5, 8, 1, '#5d3b2c').r(5, 7, 5, 1, '#5d3b2c'); P.poly([[20, 12], [6, 12], [2, 16], [6, 20], [20, 20]], '#cf9a62'); P.r(6, 12, 14, 1, '#f6cf94').r(8, 15, 8, 1, '#5d3b2c').r(8, 17, 6, 1, '#5d3b2c'); }), .2), ax: 12, ay: 27, r: 2 });
  A.barrel = () => ({ img: outline(make(12, 15, P => { P.r(1, 1, 10, 13, '#b9773f').r(1, 1, 2, 13, '#e0a86a').r(9, 1, 2, 13, '#8a5a3c').r(0, 3, 12, 9, '#b9773f').r(0, 3, 2, 9, '#e0a86a').r(10, 3, 2, 9, '#8a5a3c'); P.r(0, 3, 12, 1, '#6f7890').r(0, 11, 12, 1, '#6f7890').r(2, 0, 8, 2, '#8a5a3c').r(3, 0, 6, 1, '#5d3b2c'); for (const x of [4, 7]) P.r(x, 4, 1, 7, '#8a5a3c'); }), .2), ax: 7, ay: 16, r: 5 });
  A.crate = () => ({ img: outline(make(14, 14, P => { P.r(0, 0, 14, 14, '#c08650').r(0, 0, 14, 2, '#e0a86a').r(0, 12, 14, 2, '#8a5a3c').r(0, 0, 2, 14, '#e0a86a').r(12, 0, 2, 14, '#8a5a3c').line(2, 2, 11, 11, '#8a5a3c').line(11, 2, 2, 11, '#a9703f'); }), .2), ax: 8, ay: 15, r: 6 });
  A.sack = (c = '#e3c58f') => ({ img: outline(make(12, 13, P => { P.ell(6, 8, 5, 4, c).ell(4, 7, 2, 2, lite(c, .3)).r(4, 1, 4, 4, c).r(3, 3, 6, 1, '#8a5a3c').ell(8, 10, 2, 2, dark(c, .15)); }), .2), ax: 7, ay: 14, r: 5 });
  A.well = () => ({ img: outline(make(26, 34, P => { P.r(2, 4, 2, 18, '#8a5a3c').r(22, 4, 2, 18, '#8a5a3c'); P.poly([[13, 0], [26, 8], [0, 8]], '#c9473f'); P.line(13, 0, 0, 8, '#ef7a66').r(0, 7, 26, 2, '#8f3338'); P.r(4, 11, 18, 1, '#5d3b2c').r(12, 12, 1, 6, '#d9c9a3').r(10, 18, 5, 4, '#8a5a3c'); wallStone(P, 2, 22, 22, 11, '#b9b3a6', 4); P.r(1, 20, 24, 3, '#e6e0d2').r(1, 22, 24, 1, '#9d9585'); P.r(5, 21, 16, 1, '#3f8fbd'); }), .2), ax: 14, ay: 35, r: 10 });
  A.hay = () => ({ img: outline(make(22, 16, P => { P.ell(11, 9, 10, 6, '#e8c45a').ell(8, 7, 6, 4, '#f6dc7a').ell(14, 12, 6, 3, '#c9a23c'); for (let i = 0; i < 9; i++) P.r(3 + i * 2, 5 + (i * 3) % 7, 1, 3, i % 2 ? '#c9a23c' : '#fff0a0'); }), .2), ax: 12, ay: 17, r: 8 });
  A.board = () => ({ img: outline(make(34, 30, P => { P.r(3, 10, 3, 20, '#8a5a3c').r(28, 10, 3, 20, '#8a5a3c').r(3, 10, 1, 20, '#c08650').r(28, 10, 1, 20, '#c08650'); P.poly([[17, 0], [34, 7], [0, 7]], '#3f6f9f'); P.r(0, 6, 34, 2, '#2b4a70'); P.r(2, 8, 30, 15, '#c08650').r(3, 9, 28, 13, '#f1d9a8'); P.r(5, 11, 9, 7, '#fffdf2').r(16, 11, 7, 5, '#ffe9a8').r(25, 11, 5, 9, '#fffdf2').r(16, 17, 7, 4, '#d6f0c8'); P.p(9, 11, '#c9473f').p(19, 11, '#3f6f9f').p(27, 11, '#c9473f').r(6, 13, 6, 1, '#9d9585').r(6, 15, 4, 1, '#9d9585'); }), .2), ax: 18, ay: 31, box: [30, 6] });
  A.boat = () => ({ img: outline(make(40, 34, P => { P.r(19, 2, 2, 22, '#8a5a3c'); P.poly([[21, 3], [36, 18], [21, 20]], '#fbf0d4'); P.poly([[21, 3], [21, 20], [27, 19]], '#fffdf2'); P.poly([[18, 6], [18, 20], [8, 20]], '#e9dcc0'); P.r(19, 0, 6, 3, '#d9534a'); P.poly([[2, 22], [38, 22], [32, 32], [8, 32]], '#b9773f'); P.r(2, 22, 36, 2, '#e0a86a').r(8, 30, 24, 2, '#8a5a3c').r(6, 26, 28, 1, '#fbf0d4'); }), .2), ax: 20, ay: 32, bob: true });
  A.barrier = () => ({ img: outline(make(30, 18, P => { P.r(2, 4, 3, 14, '#c08650').r(25, 4, 3, 14, '#c08650'); for (let i = 0; i < 30; i += 8) { P.r(i, 3, 4, 6, '#ffd166').r(i + 4, 3, 4, 6, '#2a1f2d'); } P.r(0, 3, 30, 1, '#fff0a0').r(0, 8, 30, 1, '#c98a2b').r(0, 12, 30, 2, '#c08650'); }), .2), ax: 16, ay: 19, box: [30, 5] });
  A.pegs = () => ({ img: outline(make(34, 22, P => { P.r(0, 17, 34, 5, '#c4bcab').r(0, 17, 34, 1, '#e6e0d2').r(0, 21, 34, 1, '#9d9585'); for (const x of [5, 16, 27]) P.r(x, 2, 2, 15, '#bfeef0').p(x, 2, '#fff'); for (let i = 0; i < 4; i++) { const w = 12 - i * 2; P.r(6 - w / 2, 14 - i * 3, w, 3, '#f2bd45').r(6 - w / 2, 14 - i * 3, w, 1, '#ffe08a').r(6 - w / 2, 16 - i * 3, w, 1, '#c98a2b'); } }), .2), ax: 18, ay: 23, box: [34, 5] });
  A.scaffold = () => ({ img: outline(make(40, 34, P => { for (const x of [2, 18, 35]) P.r(x, 0, 3, 34, '#c08650').r(x, 0, 1, 34, '#e0a86a'); P.r(0, 8, 40, 3, '#c08650').r(0, 8, 40, 1, '#e0a86a').r(0, 22, 40, 3, '#a9703f'); P.line(4, 10, 18, 22, '#8a5a3c').line(20, 22, 35, 10, '#8a5a3c'); P.r(22, 4, 10, 4, '#e3c58f').r(8, 18, 8, 4, '#9d9585'); }), .2), ax: 20, ay: 35, box: [40, 5] });
  A.pier = (len = 5) => ({ img: make(len * 16, 22, (P, w) => { for (let i = 0; i < w; i += 8) { P.r(i, 0, 8, 16, i % 16 ? '#c08650' : '#b9773f').r(i, 0, 1, 16, '#8a5a3c').r(i + 1, 0, 6, 1, '#e0a86a'); } P.r(0, 14, w, 2, '#8a5a3c').r(0, 16, w, 1, '#5d3b2c'); for (let i = 4; i < w; i += 28) P.r(i, 16, 4, 6, '#6b422e').r(i, 16, 1, 6, '#8a5a3c'); }) });

  /* 트러스 다리: 바닥(deck)은 땅에 깔고, 삼각 뼈대 난간은 뒤쪽·앞쪽 두 장 */
  A.bridge = (len = 170) => {
    const deck = make(len, 30, P => { for (let i = 0; i < len; i += 6) { P.r(i, 2, 6, 24, (i / 6) % 2 ? '#cf9a62' : '#c08650').r(i, 2, 1, 24, '#8a5a3c').r(i + 1, 2, 4, 1, '#e8bd88'); if ((i / 6) % 5 === 2) P.r(i + 2, 10, 2, 1, '#8a5a3c'); } P.r(0, 0, len, 2, '#8a5a3c').r(0, 26, len, 3, '#6b422e').r(0, 29, len, 1, '#4a2e26'); });
    const rail = outline(make(len, 26, P => {
      const n = Math.round(len / 24), s = len / n;
      P.r(0, 2, len, 3, '#e0a86a').r(0, 2, len, 1, '#f6cf94').r(0, 4, len, 1, '#a9703f'); P.r(0, 21, len, 4, '#c08650').r(0, 21, len, 1, '#e0a86a').r(0, 24, len, 1, '#8a5a3c');
      for (let i = 0; i < n; i++) { const a = Math.round(i * s), b = Math.round((i + 1) * s), m = Math.round((a + b) / 2); P.line(a + 1, 21, m, 4, '#c08650', 2).line(a + 1, 21, m, 4, '#e0a86a'); P.line(m, 4, b - 2, 21, '#a9703f', 2).line(m + 1, 4, b - 1, 21, '#c08650'); }
      for (let i = 0; i <= n; i++) { const a = Math.min(len - 4, Math.max(0, Math.round(i * s) - 2)); P.r(a, 19, 4, 5, '#6f7890').p(a + 1, 20, '#dfe6ee'); if (i < n) { const m = Math.round((i + .5) * s) - 2; P.r(m, 1, 4, 5, '#6f7890').p(m + 1, 2, '#dfe6ee'); } }
    }), .2);
    return { deck, rail };
  };

  /* 책(자료 한 권): 갈래마다 표지가 다르다 */
  const COVER = { story: '#9c5a3c', lab: '#3f8f6a', lock: '#4a5068', note: '#3f6f9f', guide: '#8f3338' };
  A.cover = kind => make(18, 22, P => {
    const R = ramp(COVER[kind] || COVER.story);
    P.r(1, 0, 16, 22, R[2]).r(1, 0, 16, 1, R[0]).r(1, 0, 2, 22, R[4]).r(16, 0, 1, 22, R[3]).r(3, 20, 14, 2, '#f1e4c0').r(3, 21, 14, 1, R[4]);
    for (const [x, y] of [[3, 1], [14, 1], [3, 17], [14, 17]]) P.r(x, y, 2, 2, C.gold).p(x, y, C.goldL);
    P.r(5, 4, 9, 12, R[3]).r(5, 4, 9, 1, R[4]);
    if (kind === 'lock') { P.ell(9, 8, 3, 3, C.gold).r(8, 9, 3, 5, C.gold).p(9, 8, '#2a1f2d').r(9, 9, 1, 3, '#2a1f2d'); }
    else if (kind === 'lab') { P.r(8, 5, 3, 4, '#dff5f0').poly([[8, 9], [11, 9], [13, 14], [6, 14]], '#6fe0e8'); P.r(7, 12, 6, 2, '#3fb8c8').p(9, 11, '#fff'); }
    else if (kind === 'note') ICON.compass(P, 9, 10);
    else if (kind === 'guide') { P.ell(9, 9, 3, 3, '#e86a5a').p(8, 8, '#ffb0a0').r(9, 12, 1, 3, C.gold); }
    else { P.r(7, 6, 5, 1, C.goldL).r(7, 8, 5, 1, C.gold).r(7, 10, 5, 1, C.gold).r(7, 12, 3, 1, C.gold); }
  });
  /* 책 받침대. state: ready 펼친 책 / planned 덮인 책 / empty 빈 받침 */
  A.lectern = (kind, state) => ({ img: outline(make(22, 30, P => {
    P.r(8, 16, 6, 11, '#8a5a3c').r(8, 16, 2, 11, '#b9773f').r(5, 26, 12, 3, '#6b422e').r(5, 26, 12, 1, '#b9773f'); P.r(2, 12, 18, 5, '#b9773f').r(2, 12, 18, 1, '#e0a86a').r(2, 16, 18, 1, '#6b422e');
    const c = COVER[kind] || COVER.story;
    if (state === 'ready') { P.r(1, 5, 20, 8, '#fff6dc').r(1, 12, 20, 1, '#cdbb92').r(10, 5, 2, 8, '#d9c9a3').r(1, 5, 1, 8, c).r(20, 5, 1, 8, c); for (const y of [7, 9]) P.r(3, y, 6, 1, '#b3a17c').r(13, y, 6, 1, '#b3a17c'); P.r(13, 11, 4, 1, '#b3a17c'); }
    else if (state === 'planned') { P.r(4, 3, 14, 10, c).r(4, 3, 14, 1, lite(c, .3)).r(4, 11, 14, 2, '#f1e4c0').r(4, 12, 14, 1, dark(c, .3)).r(4, 3, 2, 10, dark(c, .3)).r(9, 5, 5, 4, dark(c, .18)).p(6, 4, C.gold).p(16, 4, C.gold).r(11, 6, 1, 2, C.gold); }
    else { P.dith(4, 7, 14, 5, '#d9b98a'); }
  }), .2), ax: 12, ay: 31, r: 7 });

  window.ART = {
    B, A, ICON, C, wallStone, wallWood, wallBrick, wallPlaster,
    gallery() {
      const g = { 건물: Object.keys(B).filter(k => k !== 'cottage').map(k => B[k]().img).concat([B.cottage(C.red, false, 0).img, B.cottage(C.blue, true, 1).img]) };
      g.소품 = [A.tree(1).img, A.tree(5, '#6aa94f').img, A.pine().img, A.bush(0).img, A.bush(1).img, A.rock(0).img, A.rock(1).img, A.flower(1).img, A.fence(3).img, A.lamp().img, A.signpost().img, A.barrel().img, A.crate().img, A.sack().img, A.well().img, A.hay().img, A.board().img, A.boat().img, A.barrier().img, A.pegs().img, A.scaffold().img, A.pier(4).img, A.bridge(170).rail, A.bridge(170).deck];
      g.책 = ['story', 'lab', 'lock', 'note', 'guide'].map(k => A.cover(k)).concat(['ready', 'planned', 'empty'].map(s => A.lectern('lab', s).img));
      return g;
    }
  };
})();

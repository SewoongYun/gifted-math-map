/* 사람 그림 (2판)
   48×84 칸에 몸을 넉넉히 그린 다음, 몸통·다리에서 민무늬 줄을 솎아 내 머리 큰 2.5등신으로 줄인다(48×72).
   무대에서는 K 배로 작게 놓여, 건물·나무보다 촘촘한 도트가 된다. 키는 작아도 갑옷·허리띠·장화가 또렷하다.
   부품: 머리 모양 8 · 옷 8 · 장비 7, 방향 넷(왼쪽은 오른쪽을 뒤집음), 걸음 넷, 눈 깜빡.
   빛은 왼쪽 위에서 온다: 왼쪽 가장자리에 밝은 줄, 오른쪽·아래에 그늘. */
(() => {
  const W = 48, H = 84, OY = 9, { lite, dark, mix } = PX;
  const E = '#2f2238', COOL = '#3b3a6a';
  const mat = (B, L, D) => { L = L || lite(B, .32); D = D || mix(dark(B, .3), COOL, .12); return { L, B, D, DD: mix(dark(D, .32), COOL, .15) }; };
  const STEEL = mat('#c3ccd8', '#f4f7fb', '#8a93a8'), WOOD = mat('#a9703f', '#d9a066', '#6b422e'), LEATHER = mat('#7a4a34', '#a9703f', '#4a2e26'), DARK = mat('#3a3550', '#5d5878', '#262238');
  const far = m => ({ L: m.B, B: mix(m.B, m.D, .6), D: m.D, DD: m.DD });   /* 몸 뒤쪽에 있는 팔다리: 한 단계 어둡게 */

  /* 기둥꼴: 왼쪽 밝은 줄, 오른쪽 그늘 */
  const col = (P, x, y, w, h, m, d = 2) => { if (h <= 0 || w <= 0) return; P.r(x, y, w, h, m.B).r(x, y, 1, h, m.L).r(x + w - d, y, d, h, m.D); };
  /* 기울어진 기둥: 위 (x0, y0) 에서 아래 (x1, y1) 로 */
  const slant = (P, x0, y0, x1, y1, w, m) => { const n = y1 - y0; for (let j = 0; j < n; j++) { const x = Math.round(x0 + (x1 - x0) * j / Math.max(1, n - 1)); P.r(x, y0 + j, w, 1, m.B).p(x, y0 + j, m.L).r(x + w - 2, y0 + j, 2, 1, m.D); } };
  /* 타원에서 y0~y1 줄만 */
  const arc = (P, cx, cy, rx, ry, y0, y1, c) => { for (let y = Math.max(y0, Math.ceil(cy - ry)); y <= Math.min(y1, Math.floor(cy + ry)); y++) { const k = 1 - ((y - cy) / (ry + .5)) ** 2; if (k <= 0) continue; const hw = (rx + .5) * Math.sqrt(k), a = Math.round(cx - hw + .5), b = Math.round(cx + hw - .5); if (b >= a) P.r(a, y, b - a + 1, 1, c); } };
  /* 둥근 덩어리: 밝은 곳·그늘까지 */
  const ball = (P, cx, cy, rx, ry, m) => { P.ell(cx + .6, cy + .6, rx, ry, m.D).ell(cx - .4, cy - .4, rx - .6, ry - .6, m.B); if (rx > 2) P.ell(cx - rx * .35, cy - ry * .4, rx * .3, ry * .22, m.L); };
  const mats = p => ({
    skin: { L: lite(p.skin, .4), B: p.skin, D: p.skinS, DD: mix(dark(p.skinS, .22), '#8a3b4a', .2) }, hair: { L: p.H, B: p.h, D: p.d, DD: mix(dark(p.d, .3), COOL, .2) },
    top: mat(p.a, p.A, p.b), acc: mat(p.c, null, p.C), leg: mat(p.l, null, p.L), boot: mat(p.f, null, p.F), hat: mat(p.x || p.c, p.X, p.y),
    gold: { L: '#fff0b0', B: p.t, D: p.T, DD: dark(p.T, .35) }, white: mat(p.w || '#f7f1dc', '#ffffff', p.W || '#cbbd98'), p
  });

  /* ══ 몸 ══ */
  const TW = j => j < 3 ? [14, 33] : j < 9 ? [15, 32] : [16, 31];                 /* 앞·뒤에서 본 몸통의 줄마다 너비 */
  function torso(P, m, y0, n = 21) { for (let j = 0; j < n; j++) { const [a, b] = TW(j); P.r(a, y0 + j, b - a + 1, 1, m.B).p(a, y0 + j, m.L).r(b - 1, y0 + j, 2, 1, m.D); } P.r(15, y0, 17, 1, m.L); }
  function torsoSide(P, m, y0, n = 21) { for (let j = 0; j < n; j++) { const a = j < 2 ? 19 : 18, b = j < 3 ? 28 : j < 11 ? 30 : 29; P.r(a, y0 + j, b - a + 1, 1, m.B).p(a, y0 + j, m.D).r(b - 1, y0 + j, 2, 1, m.L); } }
  function legsFront(P, M, ps, o = {}) {
    for (const i of [0, 1]) {
      const x = i ? 25 : 16, lf = ps.lift[i], L = M.leg;
      if (o.wide) { col(P, x - (i ? 0 : 1), 46, 8, 20 - lf, L); P.r(x + 3, 48, 1, 16 - lf, L.D); col(P, x, 66 - lf, 7, 6, M.boot); P.r(x, 71 - lf, 7, 1, M.boot.DD); continue; }
      col(P, x, 46, 7, 15 - lf, L); P.r(x + 1, 53 - lf, 3, 1, L.L);
      col(P, x - 1, 59 - lf, 9, 13, M.boot); P.r(x - 1, 59 - lf, 9, 2, M.boot.L).r(x - 1, 61 - lf, 9, 1, M.boot.D).r(x - 1, 68 - lf, 9, 1, M.boot.D).r(x - 1, 71 - lf, 9, 1, M.boot.DD);
      if (o.greave) { col(P, x, 60 - lf, 7, 8, STEEL); P.r(x + 2, 58 - lf, 3, 3, STEEL.L).p(x + 3, 63 - lf, STEEL.D); }
    }
  }
  function legsSide(P, M, ps, o = {}) {
    const s = ps.stride, one = (dx, lift, m, b) => {
      const w = o.wide ? 9 : 7, by = (o.wide ? 66 : 59) - lift, bh = o.wide ? 6 : 13, bx = 21 + dx; slant(P, 21, 46, bx, by, w, m);
      col(P, bx - 1, by, 9, bh, b); P.r(bx - 1, by + bh - 5, 11, 5, b.B).r(bx + 8, by + bh - 5, 2, 5, b.D).r(bx - 1, by + bh - 1, 11, 1, b.DD); if (!o.wide) P.r(bx - 1, by, 9, 2, b.L).r(bx - 1, by + 2, 9, 1, b.D);
      if (o.greave) col(P, bx, by + 1, 7, 7, STEEL);
    };
    one(s ? -5 * s : -1, s > 0 ? 2 : 0, far(M.leg), far(M.boot)); one(s ? 5 * s : 1, s < 0 ? 2 : 0, M.leg, M.boot);
  }
  /* 팔: kind = long(긴소매) / short(반소매) / bare */
  function armFront(P, M, i, y0, ps, o = {}) {
    const x = i ? 33 : 10, len = 17 - (ps.arm[i] ? 2 : 0), sl = o.kind === 'bare' ? 0 : o.kind === 'short' ? 7 : len, w = o.w || 5, x0 = i ? x : x - (w - 5);
    if (sl) col(P, x0, y0 + 1, w, sl, M.top, i ? 2 : 1); if (sl < len) col(P, x, y0 + 1 + sl, 5, len - sl, M.skin, i ? 2 : 1);
    P.r(x0 + (i ? 0 : 1), y0, w - 1, 1, sl ? M.top.L : M.skin.L);
    if (i) P.r(x0, y0 + 3, 1, Math.max(0, sl - 3), M.top.DD); else if (sl > 3) P.r(x0 + w - 1, y0 + 3, 1, sl - 3, M.top.D);
    col(P, x, y0 + 1 + len, 5, 4, M.skin, 1); P.r(x, y0 + 4 + len, 5, 1, M.skin.D);
    return [x + 2, y0 + 2 + len];
  }
  function armSide(P, M, y0, ps, o = {}, back) {
    const s = ps.stride * (back ? 1 : -1), m = back ? far(M.top) : M.top, sk = back ? far(M.skin) : M.skin, len = 17, sl = o.kind === 'bare' ? 0 : o.kind === 'short' ? 7 : len, x1 = 22 + 4 * s, w = o.w || 5, xm = 22 + Math.round(4 * s * sl / len);
    if (sl) slant(P, 22, y0 + 1, xm, y0 + 1 + sl, w, m); if (sl < len) slant(P, xm, y0 + 1 + sl, x1, y0 + 1 + len, 5, sk);
    col(P, x1, y0 + 1 + len, 5, 4, sk, 1); return [x1 + 2, y0 + 2 + len];
  }

  /* ══ 얼굴 ══ */
  function headFront(P, M, by, p, blink) {
    const s = M.skin, y = by;
    P.r(21, 22 + y, 5, 4, s.D).r(21, 22 + y, 5, 1, s.DD);
    P.r(13, 12 + y, 2, 4, s.B).p(13, 13 + y, s.D).r(33, 12 + y, 2, 4, s.D);
    P.ell(23.5, 11 + y, 9, 9, s.B); arc(P, 23.5, 16 + y, 7.5, 7, 12 + y, 23 + y, s.B);
    /* 오른쪽 그늘은 한 줄만, 아래로 갈수록 턱선을 따라 */
    P.r(32, 11 + y, 1, 5, s.D).p(31, 17 + y, s.D).p(30, 19 + y, s.D).p(29, 20 + y, s.D).r(21, 23 + y, 5, 1, s.D).p(16, 9 + y, s.L).p(17, 8 + y, s.L);
    /* 눈: 세로로 긴 동그란 눈, 위쪽에 빛 한 점. 눈썹은 찌푸리지 않게 짧고 옅게 */
    for (const x of [19, 27]) {
      P.r(x, 11 + y, 2, 1, M.hair.D);
      if (blink) P.r(x - (x === 19 ? 1 : 0), 15 + y, 3, 1, E);
      else P.r(x, 13 + y, 2, 1, E).p(x - (x === 19 ? 1 : -2), 13 + y, E).p(x, 14 + y, '#fff').p(x + 1, 14 + y, p.iris).p(x, 15 + y, p.iris).p(x + 1, 15 + y, dark(p.iris, .35)).r(x, 16 + y, 2, 1, dark(p.iris, .5));
    }
    /* 코는 점 하나, 입은 살짝 웃는 모양 */
    P.p(24, 18 + y, s.D).p(22, 20 + y, s.DD).r(23, 21 + y, 2, 1, '#b5605a').p(25, 20 + y, s.DD);
    P.r(17, 17 + y, 2, 1, p.blush).r(29, 17 + y, 2, 1, p.blush);
  }
  function headSide(P, M, by, p, blink) {
    const s = M.skin, y = by;
    P.r(20, 22 + y, 5, 4, s.D).r(20, 22 + y, 5, 1, s.DD);
    P.ell(23, 11 + y, 9.5, 9, s.B); arc(P, 25.5, 16 + y, 7, 7, 12 + y, 23 + y, s.B);
    P.r(33, 15 + y, 1, 3, s.B).p(34, 17 + y, s.B).p(33, 18 + y, s.D).r(26, 23 + y, 5, 1, s.D).p(31, 22 + y, s.D);
    P.r(29, 11 + y, 2, 1, M.hair.D);
    if (blink) P.r(29, 15 + y, 2, 1, E); else P.r(29, 13 + y, 2, 1, E).p(29, 14 + y, '#fff').p(30, 14 + y, p.iris).p(29, 15 + y, p.iris).p(30, 15 + y, dark(p.iris, .35)).r(29, 16 + y, 2, 1, dark(p.iris, .5));
    P.p(30, 20 + y, s.DD).p(31, 21 + y, '#b5605a').r(26, 17 + y, 2, 1, p.blush);
    P.r(20, 12 + y, 3, 5, s.D).r(21, 13 + y, 1, 3, s.B).p(20, 12 + y, s.B);
  }
  function headBack(P, M, by) { const s = M.skin, y = by; P.r(21, 21 + y, 5, 5, s.D).r(13, 12 + y, 2, 4, s.D).r(33, 12 + y, 2, 4, s.D); P.ell(23.5, 11 + y, 9, 9, s.D); arc(P, 23.5, 16 + y, 7.5, 7, 12 + y, 22 + y, s.D); }

  /* ══ 머리 모양 ══  f(앞) s(옆) b(뒤), back(얼굴보다 먼저 그릴 것) */
  const top = (P, h, y, to = 8) => { arc(P, 23.5, 9 + y, 10.5, 9, y, to + y, h.B); arc(P, 23.5, 9 + y, 10.5, 9, y, 2 + y, h.L); P.r(17, 3 + y, 6, 1, h.L).r(16, 4 + y, 3, 1, h.L); for (let j = 3; j <= to; j++) P.r(31 + (j > 5 ? 1 : 0), j + y, 2, 1, h.D); };
  const topSide = (P, h, y) => { arc(P, 22.5, 9 + y, 10.5, 9, y, 9 + y, h.B); arc(P, 22.5, 9 + y, 10.5, 9, y, 2 + y, h.L); P.r(18, 3 + y, 7, 1, h.L); P.r(12, 9 + y, 9, 9, h.B).r(12, 9 + y, 2, 8, h.D).r(13, 17 + y, 7, 2, h.D); };
  /* 뒷머리: 아래 끝을 둥글게 오므리고, 결은 끝에서 바깥으로 살짝 휜다 */
  const backAll = (P, h, y, to = 20) => { P.ell(23.5, 10 + y, 10.5, 10, h.B); arc(P, 23.5, 10 + y, 10.5, 10, y, 2 + y, h.L); P.r(17, 3 + y, 6, 1, h.L); P.r(14, 10 + y, 20, to - 12, h.B).r(15, to - 2 + y, 18, 1, h.B).r(17, to - 1 + y, 14, 1, h.B).r(32, 6 + y, 2, to - 9, h.D).p(31, to - 2 + y, h.D).r(14, 8 + y, 1, to - 11, h.L); for (const [x, k] of [[19, -1], [24, 0], [28, 1]]) P.r(x, 9 + y, 1, to - 13, h.D).p(x + k, to - 4 + y, h.D); P.r(17, to - 1 + y, 14, 1, h.D); };
  const tri = (P, list, y, c) => { for (const t of list) P.poly(t.map(([a, b]) => [a, b + y]), c); };
  const HAIR = {
    short: {
      f(P, M, y) { const h = M.hair; top(P, h, y); P.poly([[13, 8 + y], [35, 8 + y], [35, 14 + y], [33, 14 + y], [32, 10 + y], [28, 12 + y], [25, 9.5 + y], [21, 12.5 + y], [18, 10 + y], [15, 13 + y], [15, 15 + y], [13, 15 + y]], h.B); P.r(13, 9 + y, 1, 6, h.L).r(33, 9 + y, 2, 6, h.D).line(21, 9 + y, 24, 11 + y, h.D).line(27, 9 + y, 30, 11 + y, h.D); },
      s(P, M, y) { const h = M.hair; topSide(P, h, y); P.poly([[24, 8 + y], [34, 8 + y], [33, 12 + y], [30, 10 + y], [27, 12 + y], [25, 11 + y]], h.B); P.r(31, 8 + y, 3, 1, h.D); },
      b(P, M, y) { backAll(P, M.hair, y, 19); P.r(15, 18 + y, 18, 1, M.hair.D).r(17, 19 + y, 14, 1, M.hair.D); }
    },
    spiky: {
      f(P, M, y) {
        const h = M.hair; top(P, h, y);
        tri(P, [[[13, 9], [9, 1], [19, 4]], [[16, 5], [16, -4], [23, 2]], [[21, 3], [25, -6], [28, 3]], [[26, 3], [33, -3], [32, 6]], [[30, 6], [39, 2], [35, 11]]], y, h.B);
        P.line(10, 2 + y, 14, 7 + y, h.L).line(17, -3 + y, 18, 3 + y, h.L).line(25, -5 + y, 24, 2 + y, h.L).line(32, -2 + y, 29, 4 + y, h.D).line(37, 3 + y, 34, 9 + y, h.D);
        P.poly([[13, 8 + y], [35, 8 + y], [35, 15 + y], [33, 13 + y], [32, 10 + y], [29, 13 + y], [26, 9 + y], [23, 13 + y], [20, 9 + y], [17, 13 + y], [15, 10 + y], [14, 15 + y], [13, 15 + y]], h.B); P.r(13, 9 + y, 1, 5, h.L).r(34, 9 + y, 1, 5, h.D);
      },
      s(P, M, y) { const h = M.hair; topSide(P, h, y); tri(P, [[[12, 12], [6, 8], [14, 6]], [[13, 7], [9, 0], [18, 3]], [[17, 3], [18, -5], [24, 1]], [[23, 2], [29, -4], [29, 4]], [[28, 4], [36, 1], [33, 9]]], y, h.B); P.line(10, 1 + y, 15, 5 + y, h.L).line(19, -4 + y, 20, 2 + y, h.L).line(7, 9 + y, 12, 11 + y, h.D); P.poly([[24, 8 + y], [34, 8 + y], [34, 12 + y], [31, 10 + y], [28, 13 + y], [26, 10 + y]], h.B); },
      b(P, M, y) { const h = M.hair; backAll(P, h, y, 19); tri(P, [[[13, 9], [8, 2], [18, 4]], [[16, 4], [17, -4], [23, 2]], [[22, 3], [25, -6], [28, 3]], [[27, 3], [33, -3], [32, 6]], [[31, 6], [39, 3], [35, 11]], [[14, 17], [11, 22], [18, 19]], [[19, 19], [21, 24], [25, 19]], [[27, 19], [30, 23], [33, 17]]], y, h.B); P.line(10, 3 + y, 14, 7 + y, h.L).line(37, 4 + y, 34, 9 + y, h.D); }
    },
    bob: {
      back(P, M, y, dir) { const h = M.hair; if (dir === 'd') { col(P, 11, 8 + y, 5, 17, h, 1); col(P, 32, 8 + y, 5, 17, h, 2); P.r(12, 24 + y, 4, 1, h.D).r(32, 24 + y, 4, 1, h.DD); } },
      f(P, M, y) { const h = M.hair; top(P, h, y); P.r(13, 8 + y, 22, 5, h.B).r(13, 12 + y, 22, 1, h.D); P.r(16, 13 + y, 3, 1, h.B).r(22, 13 + y, 4, 1, h.B).r(29, 13 + y, 3, 1, h.B); col(P, 11, 9 + y, 4, 15, h, 1); col(P, 33, 9 + y, 4, 15, h, 2); P.r(12, 24 + y, 3, 1, h.D).r(33, 24 + y, 3, 1, h.DD).r(16, 6 + y, 8, 1, h.L); },
      s(P, M, y) { const h = M.hair; topSide(P, h, y); P.r(11, 9 + y, 13, 15, h.B).r(11, 9 + y, 2, 15, h.D).r(12, 24 + y, 11, 1, h.D).r(22, 12 + y, 2, 12, h.D); P.r(24, 8 + y, 10, 4, h.B).r(24, 12 + y, 9, 1, h.D).r(15, 6 + y, 8, 1, h.L); },
      b(P, M, y) { const h = M.hair; backAll(P, h, y, 25); P.r(11, 9 + y, 3, 15, h.B).r(34, 9 + y, 3, 15, h.D).r(12, 24 + y, 24, 1, h.DD); }
    },
    pony: {
      back(P, M, y, dir) { const h = M.hair; if (dir === 'd') { P.poly([[31, 3 + y], [38, 1 + y], [42, 8 + y], [42, 24 + y], [39, 34 + y], [36, 30 + y], [37, 18 + y], [34, 10 + y]], h.B); P.line(40, 6 + y, 41, 24 + y, h.D).line(38, 4 + y, 39, 20 + y, h.L).r(39, 30 + y, 1, 3, h.D); } },
      f(P, M, y) { const h = M.hair; top(P, h, y); P.poly([[13, 8 + y], [35, 8 + y], [35, 13 + y], [32, 11 + y], [27, 13 + y], [22, 10 + y], [18, 13 + y], [16, 11 + y], [15, 19 + y], [13, 19 + y]], h.B); col(P, 33, 9 + y, 2, 9, h, 1); P.r(13, 9 + y, 1, 9, h.L).line(22, 9 + y, 26, 12 + y, h.D).r(32, 3 + y, 3, 3, M.acc.B).p(32, 3 + y, M.acc.L); },
      s(P, M, y) { const h = M.hair; P.poly([[12, 6 + y], [5, 5 + y], [2, 12 + y], [3, 28 + y], [6, 36 + y], [9, 30 + y], [8, 16 + y], [12, 12 + y]], h.B); P.line(4, 10 + y, 5, 28 + y, h.D).line(7, 8 + y, 7, 22 + y, h.L); topSide(P, h, y); P.r(10, 6 + y, 3, 5, M.acc.B).r(10, 6 + y, 1, 5, M.acc.L); P.poly([[24, 8 + y], [34, 8 + y], [34, 12 + y], [30, 10 + y], [27, 13 + y], [25, 18 + y], [24, 18 + y]], h.B); },
      b(P, M, y) { const h = M.hair; backAll(P, h, y, 20); P.poly([[20, 6 + y], [28, 6 + y], [28, 28 + y], [26, 38 + y], [23, 40 + y], [21, 36 + y], [20, 26 + y]], h.B); P.r(20, 8 + y, 1, 20, h.L).r(27, 8 + y, 1, 22, h.D).r(24, 12 + y, 1, 24, h.D).r(20, 5 + y, 8, 3, M.acc.B).r(20, 5 + y, 8, 1, M.acc.L); }
    },
    beret: {
      f(P, M, y) { const h = M.hair, c = M.hat; top(P, h, y); P.poly([[13, 8 + y], [35, 8 + y], [35, 16 + y], [33, 16 + y], [32, 11 + y], [26, 13 + y], [19, 10 + y], [15, 13 + y], [15, 17 + y], [13, 17 + y]], h.B); P.r(33, 10 + y, 2, 6, h.D); P.ell(21.5, 3 + y, 13, 5, c.D).ell(21, 2 + y, 12.5, 4.5, c.B).ell(16, y, 5, 1.5, c.L); P.r(14, 6 + y, 20, 2, c.DD).r(24, -4 + y, 2, 2, c.D); },
      s(P, M, y) { const h = M.hair, c = M.hat; topSide(P, h, y); P.poly([[24, 8 + y], [33, 8 + y], [32, 12 + y], [28, 10 + y], [25, 12 + y]], h.B); P.ell(20.5, 3 + y, 13, 5, c.D).ell(20, 2 + y, 12.5, 4.5, c.B).ell(15, y, 5, 1.5, c.L); P.r(13, 6 + y, 20, 2, c.DD).r(20, -4 + y, 2, 2, c.D); },
      b(P, M, y) { const h = M.hair, c = M.hat; backAll(P, h, y, 20); P.r(16, 19 + y, 16, 1, h.D); P.ell(25.5, 3 + y, 13, 5, c.D).ell(25, 2 + y, 12.5, 4.5, c.B).ell(20, y, 5, 1.5, c.L); P.r(14, 6 + y, 20, 2, c.DD).r(22, -4 + y, 2, 2, c.D); }
    },
    hood: {
      back(P, M, y, dir) { const c = M.hat; if (dir !== 'u') P.ell(dir === 'd' ? 23.5 : 21.5, 11 + y, 12.5, 12.5, c.D); },
      f(P, M, y) { const h = M.hair, c = M.hat; P.poly([[15, 7 + y], [32, 7 + y], [32, 11 + y], [28, 9 + y], [24, 12 + y], [20, 9 + y], [16, 12 + y]], h.B); P.r(18, 8 + y, 4, 1, h.L); arc(P, 23.5, 10 + y, 12.5, 12, -2 + y, 6 + y, c.B); arc(P, 23.5, 10 + y, 12.5, 12, -2 + y, y, c.L); P.poly([[22, -1 + y], [25, -5 + y], [27, -1 + y]], c.B); col(P, 11, 6 + y, 4, 17, c, 1); col(P, 33, 6 + y, 4, 17, c, 2); P.r(15, 6 + y, 18, 1, c.DD).r(13, 22 + y, 4, 3, c.B).r(31, 22 + y, 4, 3, c.D).r(17, 24 + y, 14, 2, c.D); },
      s(P, M, y) { const h = M.hair, c = M.hat; P.poly([[24, 7 + y], [33, 7 + y], [33, 11 + y], [29, 9 + y], [26, 12 + y]], h.B); arc(P, 21.5, 10 + y, 12.5, 12, -2 + y, 6 + y, c.B); arc(P, 21.5, 10 + y, 12.5, 12, -2 + y, y, c.L); P.r(9, 6 + y, 15, 18, c.B).r(9, 6 + y, 2, 18, c.D).r(22, 8 + y, 2, 16, c.DD).poly([[9, 4 + y], [4, 8 + y], [9, 12 + y]], c.D); P.r(11, 24 + y, 16, 2, c.D); },
      b(P, M, y) { const c = M.hat; P.ell(23.5, 11 + y, 12.5, 12.5, c.B); arc(P, 23.5, 11 + y, 12.5, 12.5, -2 + y, y, c.L); P.r(11, 10 + y, 26, 14, c.B).r(35, 6 + y, 2, 18, c.D).r(11, 8 + y, 1, 16, c.L).poly([[18, 22 + y], [30, 22 + y], [24, 34 + y]], c.B).line(24, 8 + y, 24, 32 + y, c.D).r(12, 24 + y, 24, 1, c.D).poly([[22, -1 + y], [25, -5 + y], [27, -1 + y]], c.B); }
    },
    hat: {
      back(P, M, y, dir) { const h = M.hair; if (dir === 'd') { col(P, 11, 9 + y, 5, 20, h, 1); col(P, 32, 9 + y, 5, 20, h, 2); P.r(12, 28 + y, 3, 2, h.D).r(33, 28 + y, 3, 2, h.DD); } },
      f(P, M, y) { const h = M.hair; P.poly([[14, 8 + y], [34, 8 + y], [34, 13 + y], [31, 11 + y], [27, 13 + y], [23, 10 + y], [19, 13 + y], [16, 11 + y], [14, 14 + y]], h.B); col(P, 12, 9 + y, 3, 18, h, 1); col(P, 33, 9 + y, 3, 18, h, 2); P.r(18, 9 + y, 4, 1, h.L); wizard(P, M, y, 23.5); },
      s(P, M, y) { const h = M.hair; P.r(12, 8 + y, 11, 20, h.B).r(12, 8 + y, 2, 20, h.D).r(21, 12 + y, 2, 16, h.D).r(13, 27 + y, 8, 2, h.D); P.poly([[24, 8 + y], [34, 8 + y], [33, 12 + y], [29, 10 + y], [26, 13 + y]], h.B); wizard(P, M, y, 22.5); },
      b(P, M, y) { const h = M.hair; backAll(P, h, y, 28); P.r(12, 10 + y, 3, 16, h.B).r(13, 26 + y, 2, 1, h.B).r(33, 10 + y, 3, 16, h.D).r(33, 26 + y, 2, 1, h.D).r(14, 27 + y, 4, 1, h.DD).r(30, 27 + y, 4, 1, h.DD); wizard(P, M, y, 23.5); }
    },
    helm: {
      f(P, M, y) { const c = M.hat, g = M.gold; arc(P, 23.5, 9 + y, 11, 10, -1 + y, 9 + y, c.B); arc(P, 23.5, 9 + y, 11, 10, -1 + y, 1 + y, c.L); P.r(16, 3 + y, 5, 1, c.L).r(15, 4 + y, 2, 3, c.L).r(32, 3 + y, 2, 7, c.D); col(P, 12, 9 + y, 4, 12, c, 1); col(P, 32, 9 + y, 4, 12, c, 2); P.r(13, 20 + y, 3, 2, c.D).r(32, 20 + y, 3, 2, c.DD); P.r(12, 8 + y, 24, 2, g.B).r(12, 8 + y, 24, 1, g.L).r(22, 10 + y, 3, 6, c.B).r(24, 10 + y, 1, 6, c.D).r(22, 10 + y, 1, 6, c.L); P.poly([[9, 6 + y], [5, -2 + y], [13, 3 + y]], '#f4efe4').poly([[38, 6 + y], [42, -2 + y], [34, 3 + y]], '#d9d2c2'); P.poly([[21, y], [24, -7 + y], [27, y]], M.acc.B).line(23, -5 + y, 22, -1 + y, M.acc.L); },
      s(P, M, y) { const c = M.hat, g = M.gold; arc(P, 22.5, 9 + y, 11, 10, -1 + y, 9 + y, c.B); arc(P, 22.5, 9 + y, 11, 10, -1 + y, 1 + y, c.L); P.r(11, 9 + y, 13, 12, c.B).r(11, 9 + y, 2, 12, c.D).r(22, 11 + y, 2, 10, c.D).r(11, 8 + y, 23, 2, g.B).r(11, 8 + y, 23, 1, g.L); P.poly([[17, 5 + y], [12, -3 + y], [21, 2 + y]], '#f4efe4'); P.poly([[16, y], [22, -7 + y], [27, y]], M.acc.B); },
      b(P, M, y) { const c = M.hat, g = M.gold; P.ell(23.5, 10 + y, 11, 11, c.B); arc(P, 23.5, 10 + y, 11, 11, -1 + y, 1 + y, c.L); P.r(12, 10 + y, 24, 12, c.B).r(34, 5 + y, 2, 17, c.D).r(12, 8 + y, 1, 14, c.L).r(12, 20 + y, 24, 2, g.B).r(12, 20 + y, 24, 1, g.L).r(23, 2 + y, 2, 18, c.D); P.poly([[9, 6 + y], [5, -2 + y], [13, 3 + y]], '#f4efe4').poly([[38, 6 + y], [42, -2 + y], [34, 3 + y]], '#d9d2c2'); P.poly([[21, y], [24, -7 + y], [27, y]], M.acc.B); }
    }
  };
  function wizard(P, M, y, cx) {   /* 끝이 꺾인 뾰족 모자 */
    const c = M.hat, g = M.gold;
    P.poly([[cx - 9, 6 + y], [cx + 9, 6 + y], [cx + 6, -1 + y], [cx + 8, -6 + y], [cx + 13, -7 + y], [cx + 8, -9 + y], [cx + 2, -7 + y], [cx - 3, y]], c.B);
    P.line(cx - 6, 5 + y, cx - 1, -2 + y, c.L).line(cx + 2, -6 + y, cx + 7, -8 + y, c.L).line(cx + 7, 5 + y, cx + 5, -1 + y, c.D).line(cx + 9, -6 + y, cx + 12, -7 + y, c.D);
    P.r(cx - 8, 3 + y, 16, 3, g.B).r(cx - 8, 3 + y, 16, 1, g.L).r(cx - 2, 3 + y, 4, 3, g.L).r(cx - 1, 4 + y, 2, 1, g.D);
    P.ell(cx, 8 + y, 15, 2.5, c.D).ell(cx, 7 + y, 14.5, 2, c.B).r(cx - 12, 6 + y, 8, 1, c.L);
  }

  /* ══ 옷 ══  arm: 소매, legs: 다리 꾸밈, back(몸보다 먼저), f / s / b(몸통 위에 덧그림), wrist(손목 꾸밈) */
  const belt = (P, y0, m, side) => { if (side) P.r(18, y0 + 17, 12, 2, m.B).r(18, y0 + 18, 12, 1, m.D); else P.r(16, y0 + 17, 16, 2, m.B).r(16, y0 + 18, 16, 1, m.D).r(16, y0 + 17, 1, 2, m.L); };
  const buckle = (P, y0, g) => P.r(22, y0 + 16, 4, 4, g.B).r(22, y0 + 16, 4, 1, g.L).p(23, y0 + 18, g.DD).p(24, y0 + 18, g.DD);
  const hips = (P, M, y0, side) => { if (side) P.r(19, y0 + 21, 11, 2, M.leg.B).r(19, y0 + 21, 1, 2, M.leg.D); else P.r(16, y0 + 21, 16, 2, M.leg.B).r(30, y0 + 21, 2, 2, M.leg.D).p(16, y0 + 21, M.leg.L).r(23, y0 + 22, 2, 1, M.leg.DD); };
  /* 치마·옷자락: 허리에서 to 까지 퍼진다 */
  const skirt = (P, m, y0, from, to, flare, side) => { const n = to - (y0 + from), l0 = side ? 18 : 16, r0 = side ? 29 : 31; for (let j = 0; j < n; j++) { const e = Math.round(flare * j / Math.max(1, n - 1)), a = l0 - e, b = r0 + e; P.r(a, y0 + from + j, b - a + 1, 1, m.B).p(a, y0 + from + j, side ? m.D : m.L).r(b - 1, y0 + from + j, 2, 1, side ? m.L : m.D); } P.r(l0 - flare, to - 1, r0 - l0 + 1 + flare * 2, 1, m.D); };
  const pauldron = (P, x, y0, g) => { P.ell(x + 4, y0 + 2, 5, 4, STEEL.D).ell(x + 3.5, y0 + 1.5, 4.5, 3.5, STEEL.B).ell(x + 2, y0, 2, 1, STEEL.L); if (g) P.r(x + 1, y0 + 5, 7, 1, g.B); };
  const puff = (P, x, y0, t, a) => { P.ell(x + 4, y0 + 3, 4.5, 4.5, t.D).ell(x + 3.5, y0 + 2.5, 4, 4, t.L).r(x + 3, y0, 1, 6, a.B).r(x + 6, y0 + 1, 1, 5, a.B); };
  const CLOTH = {
    /* 반소매 튜닉 + 허리띠 + 망토 (용사) */
    tunic: {
      arm: { kind: 'short' },
      back(P, M, y0, dir, ps) { const c = M.acc, sw = ps.stride ? 1 : 0; if (dir === 'd') { P.poly([[13, y0 + 1], [34, y0 + 1], [37, 62], [10, 62]], c.D); P.r(10, 61, 28, 1, c.DD); } if (dir === 'r') { P.poly([[20, y0], [14, y0 + 6], [9 - sw * 2, 60], [18 - sw, 62], [21, y0 + 20]], c.B); P.line(13, y0 + 10, 10 - sw * 2, 58, c.D).line(16, y0 + 10, 14 - sw, 60, c.L).r(9 - sw * 2, 60, 10, 2, c.D); } },
      f(P, M, y0) { const t = M.top; skirt(P, t, y0, 19, y0 + 27, 1); P.r(23, y0 + 21, 1, 5, t.D); belt(P, y0, LEATHER); buckle(P, y0, M.gold); P.poly([[19, y0], [28, y0], [24, y0 + 5], [23, y0 + 5]], M.skin.B); P.line(19, y0, 23, y0 + 5, M.acc.B).line(28, y0, 24, y0 + 5, M.acc.B).r(13, y0, 3, 3, M.acc.B).r(31, y0, 4, 3, M.acc.B).p(14, y0 + 1, M.gold.B).p(33, y0 + 1, M.gold.B); },
      s(P, M, y0) { const t = M.top; skirt(P, t, y0, 19, y0 + 27, 1, true); belt(P, y0, LEATHER, true); P.r(27, y0 + 16, 3, 4, M.gold.B).r(19, y0, 9, 2, M.acc.B); },
      b(P, M, y0, ps) { const c = M.acc, sw = ps.by ? 1 : 0; P.poly([[13, y0], [34, y0], [37 + sw, 62], [10 - sw, 62]], c.B); P.r(14, y0, 20, 2, c.L); for (const [x, d] of [[16, -3], [21, -1], [27, 1], [31, 3]]) P.line(x, y0 + 4, x + d, 60, c.D); P.line(14, y0 + 3, 11 - sw, 60, c.L).r(10 - sw, 61, 28 + sw * 2, 1, c.DD).r(15, y0, 3, 3, M.gold.B).r(30, y0, 3, 3, M.gold.B); },
      wrist(P, M, x, y) { P.r(x - 2, y - 5, 5, 4, LEATHER.B).r(x - 2, y - 5, 5, 1, LEATHER.L).r(x + 2, y - 5, 1, 4, LEATHER.D); }
    },
    /* 판금 갑옷 (전사) */
    armor: {
      arm: { kind: 'long' }, legs: { greave: true },
      f(P, M, y0) { const t = M.top, g = M.gold; P.r(16, y0 + 2, 16, 10, t.L).r(16, y0 + 2, 16, 1, '#fff').r(24, y0 + 3, 8, 9, t.B).r(30, y0 + 3, 2, 9, t.D).r(23, y0 + 3, 1, 10, t.D).r(17, y0 + 11, 14, 1, t.D).r(18, y0 + 12, 12, 5, t.B).r(18, y0 + 14, 12, 1, t.D); belt(P, y0, M.acc); buckle(P, y0, g); for (const x of [15, 21, 27]) col(P, x, y0 + 19, 6, 6, STEEL, 1); P.r(15, y0 + 24, 18, 1, STEEL.D); pauldron(P, 9, y0, g); pauldron(P, 30, y0, g); P.r(19, y0, 10, 2, t.D); },
      s(P, M, y0) { const t = M.top; P.r(19, y0 + 2, 11, 10, t.L).r(19, y0 + 2, 3, 10, t.B).r(19, y0 + 11, 11, 1, t.D).r(19, y0 + 12, 10, 5, t.B); belt(P, y0, M.acc, true); col(P, 18, y0 + 19, 12, 6, STEEL, 1); pauldron(P, 19, y0, M.gold); },
      b(P, M, y0) { const t = M.top; P.r(16, y0 + 2, 16, 14, t.B).r(16, y0 + 2, 1, 14, t.L).r(30, y0 + 2, 2, 14, t.D).r(23, y0 + 2, 2, 14, t.D).r(17, y0 + 9, 14, 1, t.D); belt(P, y0, M.acc); for (const x of [15, 21, 27]) col(P, x, y0 + 19, 6, 6, STEEL, 1); pauldron(P, 9, y0); pauldron(P, 30, y0); },
      wrist(P, M, x, y) { col(P, x - 3, y - 8, 7, 7, STEEL, 2); P.r(x - 3, y - 8, 7, 1, STEEL.L).r(x - 3, y - 2, 7, 1, M.gold.B); }
    },
    /* 도복 + 넓은 바지 (검사) */
    haori: {
      arm: { kind: 'long', w: 6 }, legs: { wide: true },
      f(P, M, y0) { const t = M.top, c = M.acc; P.poly([[19, y0], [28, y0], [24, y0 + 6], [23, y0 + 6]], M.skin.B); P.line(18, y0, 26, y0 + 14, t.D, 2).line(29, y0, 21, y0 + 12, t.D).line(18, y0, 26, y0 + 14, t.L); P.r(16, y0 + 14, 16, 5, c.B).r(16, y0 + 14, 16, 1, c.L).r(16, y0 + 18, 16, 1, c.D).r(18, y0 + 15, 5, 3, c.D).r(19, y0 + 18, 2, 6, c.B).r(21, y0 + 18, 2, 4, c.D); P.r(16, y0 + 19, 16, 4, M.leg.B).r(30, y0 + 19, 2, 4, M.leg.D); },
      s(P, M, y0) { const c = M.acc; P.line(24, y0, 29, y0 + 12, M.top.D, 2); P.r(18, y0 + 14, 12, 5, c.B).r(18, y0 + 14, 12, 1, c.L).r(18, y0 + 18, 12, 1, c.D); P.r(18, y0 + 19, 12, 4, M.leg.B); },
      b(P, M, y0) { const c = M.acc; P.r(23, y0 + 1, 2, 13, M.top.D); P.r(16, y0 + 14, 16, 5, c.B).r(16, y0 + 14, 16, 1, c.L).r(16, y0 + 18, 16, 1, c.D).r(21, y0 + 13, 6, 7, c.D).r(22, y0 + 14, 4, 5, c.B); P.r(16, y0 + 19, 16, 4, M.leg.B).r(30, y0 + 19, 2, 4, M.leg.D); },
      wrist(P, M, x, y) { P.r(x - 3, y - 4, 7, 3, M.top.B).r(x - 3, y - 2, 7, 1, M.top.D).p(x - 3, y - 4, M.top.L); }
    },
    /* 긴 옷 (마법사) */
    robe: {
      arm: { kind: 'long', w: 6 }, long: true,
      f(P, M, y0) { const t = M.top, g = M.gold; skirt(P, t, y0, 19, 69, 4); for (const x of [15, 20, 28, 33]) P.line(x + (x < 24 ? 1 : -1), y0 + 22, x + (x < 24 ? -1 : 1), 66, t.D); P.r(12, 67, 24, 2, g.B).r(12, 67, 24, 1, g.L); P.r(23, y0 + 2, 2, 66 - y0, g.B).r(23, y0 + 2, 1, 66 - y0, g.L); P.poly([[19, y0], [28, y0], [24, y0 + 5], [23, y0 + 5]], M.skin.B); P.line(18, y0, 23, y0 + 6, g.B).line(29, y0, 24, y0 + 6, g.B); P.r(16, y0 + 16, 16, 3, M.acc.B).r(16, y0 + 16, 16, 1, M.acc.L).r(16, y0 + 18, 16, 1, M.acc.D).r(22, y0 + 15, 4, 5, g.B).r(23, y0 + 16, 2, 3, M.p.orb || '#6fe0e8'); },
      s(P, M, y0) { const t = M.top, g = M.gold; skirt(P, t, y0, 19, 69, 3, true); P.line(22, y0 + 22, 20, 66, t.D).line(27, y0 + 22, 29, 66, t.L); P.r(15, 67, 18, 2, g.B).r(15, 67, 18, 1, g.L).r(28, y0 + 2, 2, 66 - y0, g.B); P.r(18, y0 + 16, 12, 3, M.acc.B).r(18, y0 + 18, 12, 1, M.acc.D); },
      b(P, M, y0) { const t = M.top, g = M.gold; skirt(P, t, y0, 19, 69, 4); for (const x of [15, 20, 24, 28, 33]) P.line(x, y0 + 22, x + (x < 24 ? -2 : x > 24 ? 2 : 0), 66, t.D); P.r(12, 67, 24, 2, g.B).r(12, 67, 24, 1, g.L); P.r(16, y0 + 16, 16, 3, M.acc.B).r(16, y0 + 18, 16, 1, M.acc.D); P.poly([[17, y0], [30, y0], [24, y0 + 9]], t.D).poly([[18, y0], [29, y0], [24, y0 + 7]], t.L); },
      wrist(P, M, x, y) { P.r(x - 4, y - 5, 9, 4, M.top.B).r(x - 4, y - 2, 9, 1, M.gold.B).p(x - 4, y - 5, M.top.L).r(x + 3, y - 5, 2, 3, M.top.D); }
    },
    /* 가죽옷 + 어깨 두건 (궁수) */
    cowl: {
      arm: { kind: 'long' },
      f(P, M, y0) { const c = M.hat; P.line(17, y0 + 4, 30, y0 + 16, LEATHER.D, 2).line(17, y0 + 4, 30, y0 + 16, LEATHER.L); belt(P, y0, LEATHER); buckle(P, y0, M.gold); P.ell(23.5, y0 + 2, 12, 4.5, c.D).ell(23.5, y0 + 1, 11.5, 4, c.B).r(14, y0 - 1, 8, 1, c.L).poly([[20, y0 + 4], [27, y0 + 4], [23.5, y0 + 9]], c.B).r(22, y0 - 2, 4, 3, M.skin.D).p(23, y0 + 5, M.gold.B).p(24, y0 + 5, M.gold.B); },
      s(P, M, y0) { const c = M.hat; belt(P, y0, LEATHER, true); P.ell(23.5, y0 + 2, 8, 4.5, c.D).ell(23.5, y0 + 1, 7.5, 4, c.B).r(18, y0 - 1, 6, 1, c.L).poly([[17, y0 + 3], [12, y0 + 8], [19, y0 + 6]], c.D); },
      b(P, M, y0) { const c = M.hat; belt(P, y0, LEATHER); P.ell(23.5, y0 + 2, 12, 4.5, c.D).ell(23.5, y0 + 1, 11.5, 4, c.B).r(14, y0 - 1, 8, 1, c.L).poly([[18, y0 + 4], [30, y0 + 4], [24, y0 + 13]], c.B).line(24, y0 + 2, 24, y0 + 11, c.D); },
      wrist(P, M, x, y) { P.r(x - 2, y - 6, 5, 5, LEATHER.B).r(x - 2, y - 6, 5, 1, LEATHER.L).r(x + 2, y - 6, 1, 5, LEATHER.D).p(x, y - 4, M.gold.B); }
    },
    /* 단추 웃옷 (음유시인) */
    doublet: {
      arm: { kind: 'long' },
      f(P, M, y0) { const t = M.top, g = M.gold, w = M.white; P.r(23, y0 + 3, 2, 14, t.D); for (const j of [5, 9, 13]) P.r(23, y0 + j, 2, 2, g.B).p(23, y0 + j, g.L); belt(P, y0, LEATHER); buckle(P, y0, g); P.poly([[17, y0 - 1], [31, y0 - 1], [28, y0 + 3], [24, y0 + 1], [20, y0 + 3]], w.B); P.r(18, y0 - 1, 12, 1, w.L).p(21, y0 + 2, w.D).p(27, y0 + 2, w.D); puff(P, 9, y0, t, M.acc); puff(P, 31, y0, t, M.acc); },
      s(P, M, y0) { const t = M.top; belt(P, y0, LEATHER, true); P.r(28, y0 + 4, 2, 2, M.gold.B).r(28, y0 + 9, 2, 2, M.gold.B).r(20, y0 - 1, 10, 3, M.white.B).r(20, y0 - 1, 10, 1, M.white.L); puff(P, 19, y0, t, M.acc); },
      b(P, M, y0) { const t = M.top; P.r(23, y0 + 2, 2, 15, t.D); belt(P, y0, LEATHER); P.r(18, y0 - 1, 12, 3, M.white.B).r(18, y0 - 1, 12, 1, M.white.L); puff(P, 9, y0, t, M.acc); puff(P, 31, y0, t, M.acc); },
      wrist(P, M, x, y) { P.r(x - 3, y - 3, 7, 2, M.white.B).r(x - 3, y - 3, 7, 1, M.white.L); }
    },
    /* 주민 옷 */
    plain: {
      arm: { kind: 'long' },
      f(P, M, y0) { P.poly([[20, y0], [27, y0], [24, y0 + 4], [23, y0 + 4]], M.skin.B); P.line(19, y0, 23, y0 + 5, M.top.D).line(28, y0, 24, y0 + 5, M.top.D); belt(P, y0, LEATHER); P.r(16, y0 + 19, 16, 2, M.top.B).r(16, y0 + 20, 16, 1, M.top.D); },
      s(P, M, y0) { belt(P, y0, LEATHER, true); },
      b(P, M, y0) { belt(P, y0, LEATHER); P.r(16, y0 + 19, 16, 2, M.top.B).r(16, y0 + 20, 16, 1, M.top.D); }
    },
    /* 긴 치마 + 앞치마 */
    apron: {
      arm: { kind: 'short' }, long: true,
      f(P, M, y0) { const w = M.white, n = 62 - y0 - 19; skirt(P, M.top, y0, 19, 67, 3); P.poly([[20, y0], [27, y0], [24, y0 + 4], [23, y0 + 4]], M.skin.B); P.r(18, y0 + 6, 12, 12, w.B).r(18, y0 + 6, 1, 12, w.L).r(28, y0 + 6, 2, 12, w.D).r(18, y0, 2, 6, w.B).r(28, y0, 2, 6, w.D); P.r(16, y0 + 17, 16, 2, w.D); P.r(17, y0 + 19, 14, n, w.B).r(17, y0 + 19, 1, n, w.L).r(29, y0 + 19, 2, n, w.D).r(17, 61, 14, 1, w.D).r(21, y0 + 25, 6, 5, w.D).r(21, y0 + 25, 6, 1, w.DD); },
      s(P, M, y0) { const w = M.white; skirt(P, M.top, y0, 19, 67, 2, true); P.r(26, y0 + 5, 4, 12, w.B).r(18, y0 + 17, 12, 2, w.D).r(26, y0 + 19, 5, 62 - y0 - 19, w.B).r(26, 61, 5, 1, w.D).poly([[18, y0 + 17], [13, y0 + 21], [17, y0 + 23]], w.B); },
      b(P, M, y0) { const w = M.white; skirt(P, M.top, y0, 19, 67, 3); for (const x of [19, 24, 29]) P.line(x, y0 + 22, x + (x < 24 ? -1 : x > 24 ? 1 : 0), 64, M.top.D); P.r(16, y0 + 17, 16, 2, w.D).r(18, y0, 2, 17, w.B).r(28, y0, 2, 17, w.D).poly([[22, y0 + 17], [18, y0 + 24], [23, y0 + 21]], w.B).poly([[25, y0 + 17], [30, y0 + 24], [25, y0 + 21]], w.D).r(22, y0 + 16, 4, 4, w.L); }
    }
  };

  /* ══ 장비 ══  f(앞: 손에 든다) s(옆) b(뒤: 등에 멘다), under(몸보다 먼저 그릴 것) */
  const blade = (P, x, y0, y1, w = 3) => { P.r(x, y0 + 2, w, y1 - y0 - 2, STEEL.B).r(x, y0 + 2, 1, y1 - y0 - 2, STEEL.L).r(x + w - 1, y0 + 2, 1, y1 - y0 - 2, STEEL.D).p(x + 1, y0, STEEL.L).r(x, y0 + 1, w - 1, 1, STEEL.L); };
  const shield = (P, M, cx, cy) => { const c = M.acc, g = M.gold; P.ell(cx + .5, cy + .5, 8, 10, g.D).ell(cx, cy, 7.5, 9.5, g.B).ell(cx, cy, 6, 8, c.B).ell(cx - 1.5, cy - 2, 3.5, 4.5, c.L).ell(cx + 2, cy + 3, 3, 4, c.D).ell(cx, cy, 2, 2.5, g.B).p(cx - 1, cy - 1, g.L); };
  const diag = (P, x0, y0, x1, y1, m, t = 3) => { P.line(x0, y0, x1, y1, m.D, t).line(x0, y0, x1, y1, m.B, t - 1).line(x0, y0, x1, y1, m.L); };
  const limbs = (P, pts, m) => { for (let i = 0; i + 1 < pts.length; i++) P.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], m.D, 3).line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], m.L, 2); };
  const LUTE = mat('#d9a066', '#f2cf94', '#a9703f');
  const GEAR = {
    sword: {
      f(P, M, hl, hr, y0) { const g = M.gold, [x, y] = hl; blade(P, x - 1, y - 30, y - 3); P.r(x - 5, y - 4, 11, 2, g.B).r(x - 5, y - 4, 11, 1, g.L).p(x - 5, y - 3, g.D).p(x + 5, y - 3, g.D); P.r(x - 1, y + 2, 3, 3, LEATHER.B).r(x - 1, y + 5, 3, 2, g.B); shield(P, M, hr[0] + 2, y0 + 14); },
      s(P, M, h, y0) { const g = M.gold; diag(P, 14, y0 + 20, 8, y0 + 34, LEATHER, 3); P.r(15, y0 + 15, 2, 5, g.B).r(12, y0 + 19, 7, 2, g.B).r(12, y0 + 19, 7, 1, g.L); },
      b(P, M, y0) { const g = M.gold; diag(P, 34, y0 - 2, 14, y0 + 34, LEATHER, 4); P.line(36, y0 - 5, 39, y0 - 10, LEATHER.D, 3).r(32, y0 - 4, 8, 2, g.B).r(32, y0 - 4, 8, 1, g.L).r(39, y0 - 12, 3, 3, g.B); shield(P, M, 21, y0 + 13); }
    },
    axe: {
      f(P, M, hl) { const [x, y] = hl; col(P, x - 1, y - 32, 3, 44, WOOD, 1); P.poly([[x - 1, y - 32], [x - 8, y - 36], [x - 10, y - 27], [x - 8, y - 18], [x - 1, y - 22]], STEEL.B); P.poly([[x - 8, y - 36], [x - 10, y - 27], [x - 8, y - 18], [x - 9, y - 27]], STEEL.L); P.line(x - 2, y - 31, x - 2, y - 23, STEEL.D); P.poly([[x + 2, y - 31], [x + 6, y - 33], [x + 7, y - 27], [x + 6, y - 21], [x + 2, y - 23]], STEEL.D); P.r(x - 2, y - 33, 5, 2, M.gold.B).r(x - 2, y - 21, 5, 1, M.gold.B); },
      s(P, M, h, y0) { col(P, 15, y0 - 8, 3, 40, WOOD, 1); P.poly([[15, y0 - 8], [8, y0 - 12], [6, y0 - 3], [8, y0 + 6], [15, y0 + 2]], STEEL.B); P.poly([[8, y0 - 12], [6, y0 - 3], [8, y0 + 6], [7, y0 - 3]], STEEL.L); P.r(14, y0 - 9, 5, 2, M.gold.B); },
      b(P, M, y0) { diag(P, 34, y0 - 4, 14, y0 + 34, WOOD, 4); P.poly([[33, y0 - 4], [38, y0 - 12], [44, y0 - 6], [44, y0 + 4], [37, y0 + 3]], STEEL.B); P.poly([[38, y0 - 12], [44, y0 - 6], [44, y0 + 4], [42, y0 - 5]], STEEL.L); P.poly([[30, y0 - 1], [27, y0 - 9], [34, y0 - 8]], STEEL.D); }
    },
    katana: {
      f(P, M, hl, hr, y0) { const g = M.gold; diag(P, 31, y0 + 17, 43, y0 + 34, DARK, 3); P.r(43, y0 + 34, 2, 2, g.B); P.r(24, y0 + 14, 7, 3, M.acc.D).r(24, y0 + 14, 7, 1, M.acc.B).p(26, y0 + 15, g.B).p(28, y0 + 15, g.B).r(30, y0 + 13, 2, 5, g.B); },
      s(P, M, h, y0) { const g = M.gold; diag(P, 20, y0 + 18, 5, y0 + 28, DARK, 3); P.r(4, y0 + 28, 2, 2, g.B); P.r(21, y0 + 16, 2, 5, g.B).r(23, y0 + 16, 8, 3, M.acc.D).r(23, y0 + 16, 8, 1, M.acc.B); },
      b(P, M, y0) { const g = M.gold; diag(P, 16, y0 + 17, 4, y0 + 34, DARK, 3); P.r(3, y0 + 34, 2, 2, g.B).r(16, y0 + 13, 2, 5, g.B).r(18, y0 + 14, 6, 3, M.acc.D); }
    },
    staff: {
      f(P, M, hl) { const [x, y] = hl, g = M.gold, o = mat(M.p.orb || '#6fe0e8', '#ffffff'); col(P, x - 1, y - 38, 3, 52, WOOD, 1); P.r(x - 3, y - 40, 7, 2, g.B).r(x - 3, y - 40, 7, 1, g.L).r(x - 4, y - 46, 2, 6, g.B).r(x + 3, y - 46, 2, 6, g.D); ball(P, x, y - 45, 3.5, 3.5, o); P.r(x - 1, y - 12, 3, 1, g.B).r(x - 1, y + 13, 3, 1, g.D); },
      s(P, M, h) { const [x, y] = h, g = M.gold, o = mat(M.p.orb || '#6fe0e8', '#ffffff'); col(P, x - 1, y - 38, 3, 52, WOOD, 1); P.r(x - 3, y - 40, 7, 2, g.B).r(x - 4, y - 46, 2, 6, g.B).r(x + 3, y - 46, 2, 6, g.D); ball(P, x, y - 45, 3.5, 3.5, o); },
      b(P, M, y0) { const g = M.gold, o = mat(M.p.orb || '#6fe0e8', '#ffffff'); diag(P, 34, y0 - 8, 13, y0 + 40, WOOD, 3); P.r(32, y0 - 11, 7, 2, g.B); ball(P, 37, y0 - 15, 3.5, 3.5, o); }
    },
    bow: {
      under(P, M, y0, dir) { if (dir === 'd') { col(P, 30, y0 - 7, 6, 12, LEATHER, 2); for (const [x, c] of [[30, '#fff'], [32, M.acc.B], [34, '#fff']]) P.r(x, y0 - 12, 2, 5, c).r(x, y0 - 8, 1, 2, WOOD.D); } },
      f(P, M, hl) { const [x, y] = hl; P.line(x + 1, y - 26, x + 1, y + 20, '#f1e4c0'); limbs(P, [[x + 1, y - 26], [x - 4, y - 16], [x - 5, y - 3], [x - 4, y + 10], [x + 1, y + 20]], WOOD); P.r(x - 5, y - 6, 3, 7, M.gold.B).r(x - 5, y - 6, 1, 7, M.gold.L); },
      s(P, M, h, y0) { const [x, y] = h; P.line(x - 1, y - 24, x - 1, y + 20, '#f1e4c0'); limbs(P, [[x - 1, y - 24], [x + 4, y - 14], [x + 5, y - 2], [x + 4, y + 10], [x - 1, y + 20]], WOOD); col(P, 13, y0 - 2, 5, 16, LEATHER, 2); for (const [a, c] of [[13, '#fff'], [15, M.acc.B]]) P.r(a, y0 - 7, 2, 5, c); },
      b(P, M, y0) { P.line(12, y0 - 6, 12, y0 + 36, '#f1e4c0'); limbs(P, [[12, y0 - 6], [7, y0 + 4], [6, y0 + 16], [7, y0 + 26], [12, y0 + 36]], WOOD); diag(P, 30, y0 - 4, 22, y0 + 18, LEATHER, 6); for (const [x, c] of [[29, '#fff'], [31, M.acc.B], [33, '#fff']]) P.r(x, y0 - 11, 2, 6, c).r(x, y0 - 6, 1, 3, WOOD.D); P.line(16, y0 + 2, 31, y0 + 16, LEATHER.D, 2); }
    },
    lute: {
      f(P, M, hl, hr, y0) { const g = M.gold; diag(P, 22, y0 + 14, 38, y0 + 1, WOOD, 3); P.r(37, y0 - 3, 5, 4, WOOD.D).p(42, y0 - 3, g.B).p(42, y0, g.B).p(36, y0 - 4, g.B); ball(P, 18, y0 + 17, 7.5, 6.5, LUTE); P.ell(18, y0 + 17, 2, 2, WOOD.DD); P.line(12, y0 + 19, 36, y0 + 2, '#f6ecd0'); P.r(10, y0 + 20, 2, 3, WOOD.D); },
      s(P, M, h, y0) { ball(P, 14, y0 + 14, 4, 7, LUTE); col(P, 13, y0 - 8, 3, 16, WOOD, 1); P.r(12, y0 - 12, 5, 4, WOOD.D); },
      b(P, M, y0) { const g = M.gold; diag(P, 28, y0 + 10, 12, y0 - 8, WOOD, 3); P.r(8, y0 - 12, 5, 4, WOOD.D).p(7, y0 - 12, g.B).p(7, y0 - 9, g.B); ball(P, 28, y0 + 15, 8, 7, LUTE); P.line(14, y0 + 2, 32, y0 + 20, LEATHER.D, 2); }
    },
    none: {}
  };

  /* 솎아 낼 줄: 몸통은 어깨에서 센 줄, 다리는 그림의 줄. 무늬 없는 줄만 골랐다 */
  const CUT_TOP = [4, 8, 12], CUT_LEG = [47, 49, 51, 53, 55, 57, 63, 65, 66], HS = H - CUT_TOP.length - CUT_LEG.length;

  /* 모서리 깎기: 네모난 끝(어깨·손·장화·머리 끝)의 바깥 모서리 한 점을 지워 둥글게 한다.
     2×2 보다 작은 가는 선(활시위·칼끝)은 건드리지 않고, 발바닥 줄은 땅에 붙어 있게 남긴다 */
  function soften(c, topOnly) {
    const q = PX.ctx(c), w = c.width, h = c.height, im = q.getImageData(0, 0, w, h), d = im.data, sole = OY + 57;
    const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 40, kill = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!A(x, y)) continue;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        if (sy > 0 && (topOnly || y >= sole)) continue;
        if (!A(x + sx, y) && !A(x, y + sy) && A(x - sx, y) && A(x, y - sy) && A(x - sx, y - sy) && A(x - 2 * sx, y) && A(x, y - 2 * sy) && A(x - 2 * sx, y - sy) && A(x - sx, y - 2 * sy)) { kill.push((y * w + x) * 4); break; }
      }
    }
    for (const i of kill) d[i + 3] = 0;
    q.putImageData(im, 0, 0);
  }

  /* ══ 한 장 그리기 ══ */
  function draw(spec, dir, f = 0, blink = false) {
    const flip = dir === 'l', dd = flip ? 'r' : dir, p = spec.pal, M = mats(p), step = f === 1 ? 1 : f === 3 ? -1 : 0, by = step ? -1 : 0, y0 = 25 + by;
    const hair = HAIR[spec.hair] || HAIR.short, cloth = CLOTH[spec.cloth] || CLOTH.plain, gear = GEAR[spec.gear || 'none'] || GEAR.none, held = spec.gear === 'staff' || spec.gear === 'bow';
    const ps = { by, stride: step, lift: [step > 0 ? 3 : 0, step < 0 ? 3 : 0], arm: [step < 0 ? 1 : 0, step > 0 ? 1 : 0] }, A = cloth.arm || {}, Lg = cloth.legs || {};
    const c = PX.cv(W, H), q = PX.ctx(c), P = PX.pen(q); q.translate(0, OY);
    const shoes = () => { for (const i of [0, 1]) { const x = i ? 25 : 16; P.r(x - 1, 67, 9, 5, M.boot.B).r(x + 6, 67, 2, 5, M.boot.D).r(x - 1, 71, 9, 1, M.boot.DD); } };
    if (dd === 'r') {
      if (!held) gear.s?.(P, M, null, y0);
      cloth.back?.(P, M, y0, 'r', ps); hair.back?.(P, M, by, 'r');
      if (cloth.long) { for (const k of [-1, 1]) { const x = 20 + k * 2 + ps.stride * k * 2; P.r(x, 67, 10, 5, k < 0 ? M.boot.D : M.boot.B).r(x, 71, 10, 1, M.boot.DD); } } else legsSide(P, M, ps, Lg);
      if (step) armSide(P, M, y0, ps, A, true);
      torsoSide(P, M.top, y0); if (!cloth.long && !Lg.wide) hips(P, M, y0, true); cloth.s?.(P, M, y0, ps);
      headSide(P, M, by, p, blink); hair.s(P, M, by);
      const h = armSide(P, M, y0, ps, A); cloth.wrist?.(P, M, h[0], h[1]);
      if (held) gear.s?.(P, M, [h[0] + 3, h[1]], y0);
    } else if (dd === 'd') {
      gear.under?.(P, M, y0, 'd'); cloth.back?.(P, M, y0, 'd', ps); hair.back?.(P, M, by, 'd');
      if (cloth.long) shoes(); else legsFront(P, M, ps, Lg);
      torso(P, M.top, y0); if (!cloth.long && !Lg.wide) hips(P, M, y0); cloth.f?.(P, M, y0, ps);
      const hl = armFront(P, M, 0, y0, ps, A), hr = armFront(P, M, 1, y0, ps, A); cloth.wrist?.(P, M, hl[0], hl[1]); cloth.wrist?.(P, M, hr[0], hr[1]);
      gear.f?.(P, M, hl, hr, y0);                       /* 손에 든 것은 얼굴 뒤로: 머리가 가려지지 않게 */
      headFront(P, M, by, p, blink); hair.f(P, M, by);
    } else {
      if (cloth.long) shoes(); else legsFront(P, M, ps, Lg);
      torso(P, M.top, y0); if (!cloth.long && !Lg.wide) hips(P, M, y0);
      const hl = armFront(P, M, 0, y0, ps, A), hr = armFront(P, M, 1, y0, ps, A); cloth.wrist?.(P, M, hl[0], hl[1]); cloth.wrist?.(P, M, hr[0], hr[1]);
      cloth.b?.(P, M, y0, ps);
      headBack(P, M, by); hair.b(P, M, by);
      gear.b?.(P, M, y0);
    }
    const cut = new Set([...CUT_TOP.map(j => OY + y0 + j), ...CUT_LEG.map(y => OY + y)]), small = PX.cv(W, HS), sq = PX.ctx(small);
    for (let y = 0, dy = 0; y < H; y++) if (!cut.has(y)) sq.drawImage(c, 0, y, W, 1, 0, dy++, W, 1);
    soften(small); soften(small, true);   /* 위쪽 모서리(어깨·모자)는 한 번 더 깎아 더 둥글게 */
    const o = PX.outline(small, .55, '#3a2833');
    return flip ? PX.flip(o) : o;
  }

  const SKIN = { fair: ['#ffdcbc', '#f0b592', '#f7a394'], warm: ['#f6c79c', '#d99c74', '#e88c78'], tan: ['#e0a878', '#b97c56', '#cf7a62'] };
  const sk = k => ({ skin: SKIN[k][0], skinS: SKIN[k][1], blush: SKIN[k][2] });
  const GOLD = { t: '#f2bd45', T: '#c98a2b' };

  /* ── 직업 ── */
  const JOBS = {
    hero: { hair: 'spiky', cloth: 'tunic', gear: 'sword', pal: { ...sk('fair'), ...GOLD, iris: '#4aa3df', h: '#5fb85a', H: '#b8e86a', d: '#2f8050', c: '#d2553f', C: '#9c3238', a: '#3f6fc4', A: '#6f9be0', b: '#2b4a8f', l: '#efe2c4', L: '#c9b792', f: '#8a5a3c', F: '#5d3b2c' } },
    warrior: { hair: 'helm', cloth: 'armor', gear: 'axe', pal: { ...sk('warm'), ...GOLD, iris: '#c26a30', h: '#e0614a', H: '#f59a6a', d: '#a83a3c', x: '#aab4c4', X: '#e6ecf2', y: '#6f7890', c: '#c24b3f', C: '#8f3338', a: '#8f98ac', A: '#cfd6e2', b: '#5d6480', l: '#5a4a52', L: '#403640', f: '#6f7890', F: '#4a5068' } },
    sword: { hair: 'pony', cloth: 'haori', gear: 'katana', pal: { ...sk('fair'), ...GOLD, iris: '#8a55c8', h: '#454068', H: '#7f7aa8', d: '#2b2742', c: '#c9473f', C: '#8f3338', a: '#f4efe4', A: '#ffffff', b: '#cdc5ba', l: '#3f4a80', L: '#2b3460', f: '#d9c9a3', F: '#8a5a3c' } },
    mage: { hair: 'hat', cloth: 'robe', gear: 'staff', pal: { ...sk('fair'), ...GOLD, iris: '#d0559a', h: '#f2c4dc', H: '#fff1f7', d: '#c98ab4', x: '#7a52a0', X: '#a983c8', y: '#513772', c: '#f2bd45', C: '#c98a2b', a: '#5d4a9c', A: '#8670c8', b: '#3f3273', l: '#3f3273', L: '#2d2456', f: '#6b422e', F: '#4a2e26', orb: '#6fe0e8' } },
    archer: { hair: 'hood', cloth: 'cowl', gear: 'bow', pal: { ...sk('warm'), ...GOLD, iris: '#3f8f5a', h: '#f2cf6a', H: '#fff2b0', d: '#c99a3c', x: '#4f9a58', X: '#86cc74', y: '#356f4a', c: '#d2553f', C: '#9c3238', a: '#96683e', A: '#c08650', b: '#6b462e', l: '#5d6b3c', L: '#434f2c', f: '#6b422e', F: '#4a2e26' } },
    bard: { hair: 'beret', cloth: 'doublet', gear: 'lute', pal: { ...sk('fair'), ...GOLD, iris: '#2f9a8f', h: '#f09a4a', H: '#ffcb80', d: '#c26a30', x: '#b0433f', X: '#de7262', y: '#7d2a34', c: '#f2bd45', C: '#c98a2b', a: '#2f9a8f', A: '#62c8b6', b: '#1f6b6b', l: '#f1e4c0', L: '#c9b792', f: '#6b422e', F: '#4a2e26' } }
  };

  /* ── 주민: 머리·옷·색을 골라 만든다 ── */
  const HAIRC = { brown: ['#8a5a3c', '#c08650', '#5d3b2c'], black: ['#454068', '#7f7aa8', '#2b2742'], gray: ['#b9b3ad', '#e6e0d6', '#8a8580'], blond: ['#f2cf6a', '#fff2b0', '#c99a3c'], red: ['#d9603f', '#f59a6a', '#a03a34'], navy: ['#3f5a9c', '#6f8fd0', '#2b3d70'], pink: ['#f08aa8', '#ffc4d4', '#c05a80'], white: ['#f1ede2', '#ffffff', '#c7c0b8'] };
  function npc(o) {
    const hc = HAIRC[o.hairc || 'brown'], a = o.color || '#c08650', x = o.hat || '#6b8fb0';
    return { hair: o.hair || 'short', cloth: o.cloth || 'plain', gear: o.gear || 'none',
      pal: { ...sk(o.skin || 'fair'), ...GOLD, iris: '#5d463f', h: hc[0], H: hc[1], d: hc[2], x, X: lite(x, .3), y: dark(x, .3), c: o.accent || '#d2553f', C: dark(o.accent || '#d2553f', .3),
        a, A: lite(a, .3), b: dark(a, .3), l: o.pants || '#5d4a44', L: dark(o.pants || '#5d4a44', .25), f: '#6b422e', F: '#4a2e26', orb: '#6fe0e8' } };
  }

  /* 여덟 장 한 벌: 방향마다 [서기, 걸음1, 서기, 걸음2] + 눈 깜빡 */
  const cache = new Map();
  function sheet(spec, key) {
    if (key && cache.has(key)) return cache.get(key);
    const s = {};
    for (const d of 'dulr') { s[d] = [0, 1, 2, 3].map(f => f === 2 ? null : draw(spec, d, f)); s[d][2] = s[d][0]; }
    s.blink = { d: draw(spec, 'd', 0, true), r: draw(spec, 'r', 0, true), l: draw(spec, 'l', 0, true), u: s.u[0] };
    if (key) cache.set(key, s);
    return s;
  }

  /* ── 꾸미기: 직업의 기본 차림에서 머리·피부·옷·장비를 바꾼다 ── */
  const PARTS = {
    hair: [['spiky', '뾰족 머리'], ['short', '짧은 머리'], ['bob', '단발'], ['pony', '묶은 머리'], ['beret', '베레모'], ['hood', '두건'], ['hat', '마법 모자'], ['helm', '투구']],
    hairc: Object.keys(HAIRC).map(k => [k, HAIRC[k][0]]),
    skin: Object.keys(SKIN).map(k => [k, SKIN[k][0]]),
    cloth: [['tunic', '망토 튜닉'], ['armor', '갑옷'], ['haori', '도복'], ['robe', '긴 옷'], ['cowl', '가죽옷'], ['doublet', '단추 웃옷']],
    color: ['#3f6fc4', '#c9473f', '#3c9685', '#7a52a0', '#c98a2b', '#8f98ac', '#f4efe4', '#454068'].map(c => [c, c]),
    gear: [['sword', '검과 방패'], ['axe', '도끼'], ['katana', '칼'], ['staff', '지팡이'], ['bow', '활'], ['lute', '류트'], ['none', '맨손']]
  };
  function custom(o = {}) {
    const base = JOBS[o.job] || JOBS.hero, pal = { w: '#f7f1dc', W: '#cbbd98', orb: '#6fe0e8', ...base.pal };
    if (o.skin && SKIN[o.skin]) Object.assign(pal, sk(o.skin));
    if (o.hairc && HAIRC[o.hairc]) { const h = HAIRC[o.hairc]; pal.h = h[0]; pal.H = h[1]; pal.d = h[2]; }
    if (o.color) { pal.a = o.color; pal.A = lite(o.color, .32); pal.b = dark(o.color, .3); }
    if (!pal.x) { pal.x = pal.c; pal.X = lite(pal.c, .3); pal.y = dark(pal.c, .3); }
    return { hair: HAIR[o.hair] ? o.hair : base.hair, cloth: CLOTH[o.cloth] ? o.cloth : base.cloth, gear: GEAR[o.gear] ? o.gear : base.gear, pal };
  }

  /* K: 무대에서의 크기 배율, FOOT: 윤곽까지 넣은 그림에서 발바닥 바로 아래 줄, FACE: 얼굴만 오려 낼 자리 [x, y, w, h] */
  window.SPR = { JOBS, PARTS, draw, sheet, npc, custom, W: W + 2, H: HS + 2, K: .625, FOOT: OY + 61, FACE: [9, 2, 32, 32], job: id => sheet(JOBS[id], 'job:' + id), look: o => sheet(custom(o)) };
})();

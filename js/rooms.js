/* 건물 안: 바닥·뒷벽·옆벽 그림과, 책 받침대가 놓일 자리 */
(() => {
  const { make, ramp, hash, mix } = PX;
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

  function floor(t) {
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
      /* 깔개 */
      const A = ramp(t.accent), rx = 34, ry = 40, rw = W - 68, rh = 64;
      P.r(rx, ry, rw, rh, A[3]).r(rx + 2, ry + 2, rw - 4, rh - 4, A[2]).r(rx + 5, ry + 5, rw - 10, rh - 10, A[3]).r(rx + 6, ry + 6, rw - 12, rh - 12, A[2]);
      for (let x = rx + 10; x < rx + rw - 10; x += 12) { P.r(x, ry + 9, 6, 1, A[1]).r(x + 3, ry + rh - 10, 6, 1, A[1]); }
      for (let x = rx + 2; x < rx + rw - 2; x += 3) { P.r(x, ry - 2, 1, 2, '#f1e4c0').r(x, ry + rh, 1, 2, '#f1e4c0'); }
      P.r(rx + 2, ry + 2, rw - 4, 1, '#f2bd45').r(rx + 2, ry + rh - 3, rw - 4, 1, '#c98a2b').r(rx + 2, ry + 2, 1, rh - 4, '#f2bd45').r(rx + rw - 3, ry + 2, 1, rh - 4, '#c98a2b');
      const cx = W / 2, cy = ry + rh / 2; P.ell(cx, cy, 15, 11, A[1]).ell(cx, cy, 12, 8, A[3]); ART.ICON[t.emblem]?.(P, cx, cy, '#f2bd45');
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
      /* 선반(책장 벽이 아닐 때) */
      if (t.wall !== 'shelf') for (const x of [8, W - 22]) { P.r(x, 30, 14, 2, '#8a5a3c').r(x, 31, 14, 1, '#5d3b2c').r(x + 1, 22, 3, 8, '#c9473f').r(x + 5, 24, 3, 6, '#3f6f9f').r(x + 9, 21, 3, 9, '#3c9685').r(x, 48, 14, 2, '#8a5a3c').r(x, 49, 14, 1, '#5d3b2c').ell(x + 4, 44, 3, 3, '#e3c58f').r(x + 9, 42, 3, 6, '#d9a23a'); }
    });
  }

  function side(t) {
    return make(D, WH, P => {
      wallBase(P, t, 0, 0, D, WH, 29);
      P.q.fillStyle = 'rgba(42,31,45,.26)'; P.q.fillRect(0, 0, D, WH);
      P.r(0, 0, D, 5, '#4a2e26').r(0, WH - 7, D, 7, '#553426').r(0, WH - 7, D, 1, '#7a4a34');
    });
  }

  /* 책이 놓일 자리: 뒷줄과 앞줄 */
  function layout(n) {
    const spots = [], row = (k, z, x0, x1) => { for (let i = 0; i < k; i++) spots.push([k === 1 ? W / 2 : x0 + (x1 - x0) * i / (k - 1), z]); };
    if (n <= 4) row(n, 62, n === 2 ? 76 : 44, n === 2 ? W - 76 : W - 44);
    else { const back = Math.ceil(n / 2); row(back, 52, 40, W - 40); row(n - back, 94, n - back === 2 ? 70 : 50, n - back === 2 ? W - 70 : W - 50); }
    return spots;
  }

  window.ROOM = {
    W, D, WH, THEME,
    make(place, teacher) {
      const t = THEME[place.look] || THEME.hq, books = place.books.filter(b => teacher || b.kind !== 'guide');
      const spots = layout(books.length);
      return { W, D, WH, theme: t, floor: floor(t), wall: wall(t, place), side: side(t), slots: books.map((b, i) => ({ book: b, x: spots[i][0], z: spots[i][1] })), keeper: [W / 2, 26], exit: [W / 2, D - 6], enter: [W / 2, D - 18], windows: [43, W - 43] };
    }
  };
})();

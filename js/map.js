/* 섬 지도: 땅을 점 단위로 칠하고(바다·모래·풀·길·광장), 건물과 소품을 놓고, 걸을 수 있는 곳을 정한다 */
(() => {
  const MW = 1536, MH = 1152, N = MW * MH;
  const { noise, hash, rng } = PX;
  const u32 = h => { const [r, g, b] = PX.rgb(h); return (255 << 24 | b << 16 | g << 8 | r) >>> 0; };

  /* 군도: 구역(막)마다 섬 하나. [구역, 가운데 x, y, 반지름 x, y] */
  const ISLES = [
    ['pro', 270, 935, 185, 122],
    ['one', 330, 420, 255, 232], ['one', 440, 300, 185, 150],
    ['two', 1060, 330, 350, 212], ['two', 1185, 470, 228, 150],
    ['three', 1040, 905, 330, 148], ['three', 1275, 885, 148, 128],
    ['extra', 600, 745, 80, 56],
    ['sci', 880, 655, 60, 46]
  ];
  const IDS = ['pro', 'one', 'two', 'three', 'extra', 'sci'];
  /* 길: 꺾이는 점 목록, 마지막 숫자는 너비 */
  const ROADS = [
    [[118, 968], [250, 950], [345, 948], [448, 925], 18], [[250, 950], [250, 820], 16], [[345, 948], [345, 934], 16],
    [[250, 648], [250, 575], [215, 546], 16], [[215, 548], [300, 500], [370, 410], [430, 340], 18], [[430, 340], [540, 328], [620, 315], 18], [[370, 410], [450, 440], [545, 438], 12], [[430, 340], [330, 318], 12],
    [[716, 315], [840, 322], 18], [[840, 322], [950, 290], [1050, 268], 18], [[1050, 268], [1180, 300], [1290, 404], 18], [[1290, 404], [1396, 403], 14], [[1290, 404], [1230, 500], [1150, 562], 18], [[1150, 562], [1180, 614], 16], [[840, 322], [850, 420], [878, 504], 12],
    [[1180, 776], [1192, 860], [1195, 945], [1110, 956], 16], [[1110, 956], [900, 930], 18], [[1195, 945], [1330, 928], 18], [[900, 930], [800, 925], [718, 925], 18]
  ];
  const PLAZAS = [[900, 934, 104, 30], [840, 324, 80, 24], [215, 546, 70, 20], [1330, 930, 62, 24], [1110, 956, 60, 18], [345, 946, 44, 14], [1290, 405, 58, 15], [1150, 562, 50, 14], [430, 340, 46, 13], [1050, 268, 46, 13]];
  const POND = [960, 440, 44, 30], FIELD = [1115, 205, 140, 60];
  const SHX = .7, SHZ = .28;   /* 그림자가 눕는 방향(오른쪽·앞쪽) */
  /* 다리: h 는 가로(가운데 줄 y, 어림 x a~b), v 는 세로(가운데 줄 x, 어림 y a~b). 끝은 물가에 맞춰 저절로 늘어난다 */
  const SPANS = [{ dir: 'v', x: 250, a: 640, b: 814 }, { dir: 'h', y: 315, a: 624, b: 711 }, { dir: 'v', x: 1180, a: 620, b: 771 }, { dir: 'h', y: 925, a: 454, b: 713 }];
  const STUB = { x: 880, y: 470 }, PIER = { x: 1340, y: 395, n: 4 };

  function dist(mask, val) {   /* 값이 val 인 칸에서, 그렇지 않은 칸까지의 거리(3배) */
    const d = new Uint16Array(N), BIG = 60000;
    for (let i = 0; i < N; i++) d[i] = mask[i] === val ? BIG : 0;
    for (let y = 1; y < MH - 1; y++) for (let x = 1, i = y * MW + 1; x < MW - 1; x++, i++) { let v = d[i]; if (!v) continue; v = Math.min(v, d[i - 1] + 3, d[i - MW] + 3, d[i - MW - 1] + 4, d[i - MW + 1] + 4); d[i] = v; }
    for (let y = MH - 2; y > 0; y--) for (let x = MW - 2, i = y * MW + MW - 2; x > 0; x--, i--) { let v = d[i]; if (!v) continue; v = Math.min(v, d[i + 1] + 3, d[i + MW] + 3, d[i + MW + 1] + 4, d[i + MW - 1] + 4); d[i] = v; }
    return d;
  }
  const maskOf = draw => { const c = PX.cv(MW, MH), q = c.getContext('2d'); draw(q); const d = q.getImageData(0, 0, MW, MH).data, m = new Uint8Array(N); for (let i = 0; i < N; i++) m[i] = d[i * 4 + 3] > 127 ? 1 : 0; return m; };

  function build(WORLD) {
    /* 1. 땅과 바다 */
    const land = new Uint8Array(N), isle = new Uint8Array(N);
    for (let y = 0, i = 0; y < MH; y++) for (let x = 0; x < MW; x++, i++) {
      let v = -9, w = 0; for (const b of ISLES) { const dx = (x - b[1]) / b[3], dy = (y - b[2]) / b[4], k = 1 - dx * dx - dy * dy; if (k > v) { v = k; w = IDS.indexOf(b[0]); } }
      isle[i] = w;
      if (v < -.3) continue; if (v > .3) { land[i] = 1; continue; }
      land[i] = v + (noise(x / 64, y / 64, 1) - .5) * .2 + (noise(x / 20, y / 20, 2) - .5) * .06 > 0 ? 1 : 0;
    }
    const dIn = dist(land, 1), dOut = dist(land, 0);
    const pathM = maskOf(q => { q.lineCap = q.lineJoin = 'round'; q.strokeStyle = '#000'; for (const r of ROADS) { q.lineWidth = r[r.length - 1]; q.beginPath(); r.slice(0, -1).forEach((p, k) => k ? q.lineTo(p[0], p[1]) : q.moveTo(p[0], p[1])); q.stroke(); } });
    const plazaM = maskOf(q => { q.fillStyle = '#000'; for (const p of PLAZAS) { q.beginPath(); q.ellipse(p[0], p[1], p[2], p[3], 0, 0, 7); q.fill(); } });

    /* 2. 칸마다 땅의 종류: 0 바다 1 모래 2 풀 3 길 4 광장 */
    const T = new Uint8Array(N);
    for (let y = 0, i = 0; y < MH; y++) for (let x = 0; x < MW; x++, i++) {
      if (!land[i]) continue;
      const wx = Math.round((noise(x / 11, y / 11, 5) - .5) * 6 + (noise(x / 3.5, y / 3.5, 7) - .5) * 3), wy = Math.round((noise(x / 11, y / 11, 6) - .5) * 6 + (noise(x / 3.5, y / 3.5, 9) - .5) * 3);
      const j = Math.min(MH - 1, Math.max(0, y + wy)) * MW + Math.min(MW - 1, Math.max(0, x + wx)), d = dIn[i] / 3;
      if (plazaM[j] && d > 6) T[i] = 4; else if (pathM[j] && d > 3) T[i] = 3; else T[i] = d < 8 + noise(x / 30, y / 30, 3) * 7 ? 1 : 2;
    }

    /* 3. 색칠: 물결이 다른 두 장 */
    const K = {
      foam: u32('#e4f7f4'), w0: u32('#8fd9de'), w1: u32('#62bdd2'), w2: u32('#4ba2c6'), w3: u32('#3f8fbd'), w4: u32('#3a84b2'), glint: u32('#7fcbe0'),
      sand: u32('#f1e0aa'), sandW: u32('#dccb94'), sandS: u32('#e3cd90'), sandL: u32('#faf0c8'),
      gE: u32('#4f9647'), gE2: u32('#67a84f'),
      p0: u32('#e3c690'), p1: u32('#d9b97f'), pS: u32('#c9a66c'), pL: u32('#f3dfb2'), pE: u32('#ae8c5a'), pE2: u32('#cfae76'),
      c0: u32('#cfc8b8'), c1: u32('#c2bbaa'), c2: u32('#dbd5c8'), cM: u32('#9a9282'), cE: u32('#7d766a'), cH: u32('#ebe6da')
    };
    /* 섬마다 풀빛이 조금씩 다르다: 나루·우연 / 불어나는 섬(짙게) / 탐구의 섬(가을빛) / 수정 섬(푸르게) */
    const GR = [['#7dbb5a', '#8cc864', '#70ae52'], ['#6aae64', '#78ba6e', '#5fa25c'], ['#7dbb5a', '#8cc864', '#70ae52'], ['#a4bf58', '#b3cc64', '#96b24e'], ['#69ad8a', '#77ba96', '#5ea17e'], ['#7dbb5a', '#8cc864', '#70ae52']].map(g => g.map(u32));
    const A = new Uint32Array(N), B2 = new Uint32Array(N);
    for (let y = 0, i = 0; y < MH; y++) for (let x = 0; x < MW; x++, i++) {
      const t = T[i]; let c;
      if (!land[i]) {
        const f = dOut[i] / 3 + noise(x / 9, y / 9, 8) * 3, ck = (x + y) & 1;
        const band = v => v < 9 ? K.w0 : v < 10.5 ? (ck ? K.w0 : K.w1) : v < 22 ? K.w1 : v < 23.5 ? (ck ? K.w1 : K.w2) : v < 46 ? K.w2 : v < 48 ? (ck ? K.w2 : K.w3) : v < 90 ? K.w3 : v < 92 ? (ck ? K.w3 : K.w4) : K.w4;
        let a = f < 3.4 ? K.foam : band(f), b = f < 2.2 || (f > 4.6 && f < 6) ? K.foam : band(f);
        if (f > 12) { if (y % 6 === 2 && hash(x >> 3, y, 9) < .05 && (x & 7) < 5) a = K.glint; if (y % 6 === 4 && hash((x + 3) >> 3, y, 10) < .05 && ((x + 3) & 7) < 5) b = K.glint; }
        A[i] = a; B2[i] = b; continue;
      }
      const up = T[i - MW], dn = T[i + MW], lf = T[i - 1], rt = T[i + 1];
      if (t === 1) { const d = dIn[i] / 3, h = hash(x, y, 4); c = d < 2.6 ? K.sandW : h < .03 ? K.sandS : h > .985 ? K.sandL : K.sand; }
      else if (t === 2) {
        const n = noise(x / 80, y / 80, 11) + (noise(x / 17, y / 17, 12) - .5) * .25, ck = (x + y) & 1;
        const G = GR[isle[i]]; c = n > .64 ? G[1] : n > .62 ? (ck ? G[1] : G[0]) : n < .36 ? G[2] : n < .38 ? (ck ? G[2] : G[0]) : G[0];
        if (up === 1 || dn === 1 || lf === 1 || rt === 1) c = K.gE; else if (T[i - 2 * MW] === 1 || T[i + 2 * MW] === 1 || T[i - 2] === 1 || T[i + 2] === 1) c = K.gE2;
        else if (dn === 3 || up === 3 || lf === 3 || rt === 3 || dn === 4 || up === 4 || lf === 4 || rt === 4) c = K.gE;
      } else if (t === 3) {
        const h = hash(x, y, 13); c = noise(x / 26, y / 26, 14) > .6 ? K.p1 : K.p0; if (h < .03) c = K.pS; else if (h > .988) c = K.pL;
        if (up === 2 || lf === 2 || up === 1 || lf === 1) c = K.pE; else if (dn === 2 || rt === 2 || dn === 1 || rt === 1) c = K.pE2;
        /* 풀포기가 길 위로 넘어온다(위·옆 풀에서 2~3점) — 자로 자른 듯한 가장자리를 깨뜨린다 */
        const G = GR[isle[i]], tuft = hash(x >> 1, y >> 1, 16), near2 = T[i - 2 * MW] === 2 || T[i - 2] === 2 || T[i + 2] === 2, near3 = T[i - 3 * MW] === 2;
        if ((up === 2 || lf === 2 || rt === 2) && tuft < .55) c = tuft < .2 ? G[1] : G[0];
        else if (near2 && tuft < .3) c = tuft < .12 ? K.gE2 : G[0];
        else if (near3 && tuft < .12) c = K.pE;
        else if (dn === 2 && tuft < .4) c = K.gE;
      } else {
        const row = Math.floor(y / 6), off = (row % 2) * 5, cx = (x + off) % 10, cy = y % 6, h = hash(Math.floor((x + off) / 10), row, 15);
        c = cx === 0 || cy === 0 ? K.cM : h > .7 ? K.c2 : h < .3 ? K.c1 : K.c0; if (cx === 1 && cy === 1) c = K.cH;
        if (up === 2 || lf === 2 || dn === 2 || rt === 2 || up === 1 || dn === 1) c = K.cE;
        /* 가장자리 몇 줄의 돌은 군데군데 빠져 흙·풀이 보인다(돌 한 장 단위) */
        const edge = T[i - 7 * MW] !== 4 || T[i + 7 * MW] !== 4 || T[i - 12] !== 4 || T[i + 12] !== 4;
        if (edge && h < .34) { const g2 = hash(x, y, 17); c = cy === 0 || cx === 0 ? K.pE : g2 < .25 ? GR[isle[i]][2] : g2 < .7 ? K.p1 : K.p0; }
        else if (edge && h < .44 && (cx === 0 || cy === 0 || cx === 9)) c = K.pE;
      }
      A[i] = c; B2[i] = c;
    }
    const toCv = buf => { const c = PX.cv(MW, MH), q = PX.ctx(c), im = q.createImageData(MW, MH); new Uint32Array(im.data.buffer).set(buf); q.putImageData(im, 0, 0); return c; };
    const ground = [toCv(A), toCv(B2)], pens = ground.map(c => PX.pen(PX.ctx(c)));
    const both = fn => pens.forEach((P, k) => fn(P, k));

    /* 4. 걸을 수 있는 곳 */
    const walk = new Uint8Array(N);
    for (let i = 0; i < N; i++) walk[i] = land[i] && dIn[i] > 12 ? 1 : 0;
    const setRect = (x, y, w, h, v) => { for (let yy = Math.max(0, y | 0); yy < Math.min(MH, y + h); yy++) walk.fill(v, yy * MW + Math.max(0, x | 0), yy * MW + Math.min(MW, x + w)); };
    const setEll = (cx, cy, rx, ry, v) => { for (let yy = Math.ceil(cy - ry); yy <= cy + ry; yy++) { const hw = rx * Math.sqrt(Math.max(0, 1 - ((yy - cy) / ry) ** 2)); walk.fill(v, yy * MW + Math.round(cx - hw), yy * MW + Math.round(cx + hw)); } };
    const isT = (x, y) => T[(y | 0) * MW + (x | 0)];

    /* 5. 땅에 깔리는 것: 연못·밭·다리 바닥·부두 */
    both((P, k) => {
      const [px, py, prx, pry] = POND;
      P.ell(px, py + 2, prx + 5, pry + 5, '#b5ad9c').ell(px, py, prx + 5, pry + 4, '#d9d3c5').ell(px, py, prx + 2, pry + 2, '#8a8478');
      P.ell(px, py, prx, pry, '#8fd9de').ell(px, py + 1, prx - 4, pry - 4, '#62bdd2').ell(px + 2, py + 3, prx - 12, pry - 10, '#4ba2c6');
      for (let a = 0; a < 16; a++) { const t = a / 16 * 6.283, rx = px + Math.cos(t) * (prx + 4), ry = py + Math.sin(t) * (pry + 4); P.ell(rx, ry, 3, 2, a % 3 ? '#c2bbaa' : '#e6e0d2').p(rx - 1, ry - 1, '#f4f0e6'); }
      P.r(px - 20 + k * 2, py - 8, 9, 1, '#c8f0f0').r(px + 8 - k * 2, py + 10, 7, 1, '#c8f0f0').r(px - 6, py + 16 + k, 5, 1, '#8fd9de');
      P.ell(px + 22, py - 10, 4, 3, '#5a9e4f').p(px + 21, py - 11, '#a3d46b').ell(px - 26, py + 8, 3, 2, '#5a9e4f').p(px - 25, py + 6, '#f5a3c8');
      /* 콩밭 */
      const [fx, fy, fw, fh] = FIELD;
      P.r(fx - 2, fy - 2, fw + 4, fh + 4, '#8a5a3c').r(fx, fy, fw, fh, '#a9703f');
      for (let j = 0; j < fh; j += 8) { P.r(fx, fy + j, fw, 3, '#96603c').r(fx, fy + j + 3, fw, 1, '#7a4a30'); for (let i2 = 4; i2 < fw; i2 += 9) { const g = hash(i2, j, 21); P.r(fx + i2, fy + j - 2, 1, 3, '#3f7d4a').r(fx + i2 - 1, fy + j - 3, 3, 2, g > .5 ? '#7dbb5a' : '#5a9e4f').p(fx + i2 + 1, fy + j - 3, '#a3d46b'); } }
    });
    setEll(POND[0], POND[1], POND[2] + 6, POND[3] + 6, 0);
    const base = (x, y) => walk[(y | 0) * MW + (x | 0)] === 1, rails = [], hb = [];
    const vdeck = len => PX.make(30, len, P => { for (let j = 0; j < len; j += 6) P.r(3, j, 24, 6, (j / 6) % 2 ? '#cf9a62' : '#c08650').r(3, j, 24, 1, '#8a5a3c').r(3, j + 1, 24, 1, '#e8bd88'); P.r(0, 0, 3, len, '#8a5a3c').r(0, 0, 1, len, '#c08650').r(27, 0, 3, len, '#6b422e').r(27, 0, 1, len, '#8a5a3c'); });
    const shade = (P, x, y, w, h) => { P.q.fillStyle = 'rgba(35,42,74,.24)'; P.q.fillRect(x, y, w, h); };
    for (const sp of SPANS) {
      const m = Math.round((sp.a + sp.b) / 2);
      if (sp.dir === 'h') {
        let l = m, r = m; while (l > sp.a - 60 && !base(l, sp.y)) l--; while (r < sp.b + 60 && !base(r, sp.y)) r++;
        const x0 = l - 10, len = r + 10 - x0, y0 = sp.y - 15, b = ART.A.bridge(len);
        both(P => { for (let x = x0 + 28; x < x0 + len - 20; x += 58) P.r(x, y0 + 30, 5, 9, '#6b422e').r(x, y0 + 30, 1, 9, '#8a5a3c').r(x - 1, y0 + 38, 7, 1, '#e4f7f4'); shade(P, x0 + 8, y0 + 30, len - 8, 5); P.img(b.deck, x0, y0); });
        setRect(x0 - 2, y0 + 7, len + 4, 17, 1); hb.push({ rail: b.rail, x: x0, y: y0 });
      } else {
        let t = m, d = m; while (t > sp.a - 60 && !base(sp.x, t)) t--; while (d < sp.b + 60 && !base(sp.x, d)) d++;
        const y0 = t - 10, len = d + 10 - y0, x0 = sp.x - 15;
        both(P => { shade(P, x0 + 30, y0 + 6, 6, len - 10); P.img(vdeck(len), x0, y0); });
        setRect(sp.x - 8, y0 - 2, 17, len + 4, 1); rails.push({ x: x0 + 1, y0, len }, { x: x0 + 29, y0, len });
      }
    }
    /* 공사 중인 다리: 물가에서 남쪽으로 조금 나가다 끊긴다 */
    let sy = STUB.y; while (sy < STUB.y + 120 && base(STUB.x, sy)) sy++;
    const stub = { x: STUB.x, y0: sy - 10, len: 46 };
    both(P => { shade(P, stub.x + 15, stub.y0 + 6, 6, stub.len - 6); P.img(vdeck(stub.len), stub.x - 15, stub.y0); });
    setRect(stub.x - 8, stub.y0 - 2, 17, 36, 1); rails.push({ x: stub.x - 14, y0: stub.y0, len: stub.len }, { x: stub.x + 14, y0: stub.y0, len: stub.len });
    /* 부두 */
    let px0 = PIER.x; while (px0 < PIER.x + 140 && base(px0, PIER.y + 8)) px0++;
    const pier = { x: px0 - 10, y: PIER.y, n: PIER.n }, pierImg = ART.A.pier(pier.n).img;
    both(P => P.img(pierImg, pier.x, pier.y)); setRect(pier.x - 2, pier.y + 3, pier.n * 16 + 2, 10, 1);

    /* 6. 놓을 것들 */
    const objs = [], blockers = [];
    const put = (o, x, y, extra = {}) => { const ob = { img: o.img, x: Math.round(x), y: Math.round(y), ax: o.ax, ay: o.ay, flat: o.flat, bob: o.bob, gx: o.gx, gh: o.gh, glow: o.glow, ...extra }; objs.push(ob); if (o.r) blockers.push(['c', x, y - 2, o.r]); if (o.box) blockers.push(['r', x - o.box[0] / 2, y - o.box[1], o.box[0], o.box[1]]); return ob; };
    const places = [];
    for (const p of WORLD.places) {
      const b = ART.B[p.look](), [x, y] = p.at;
      put({ img: b.img, ax: b.ax, ay: b.ay }, x, y, { place: p.id, tall: b.h });
      blockers.push(['r', x - b.ax + 4, y - b.depth, b.w - 8, b.depth]);
      places.push({ ...p, x, y, w: b.w, h: b.h, door: b.door, bx: x - b.ax, by: y - b.ay, fx: b.fx });
    }
    const A_ = ART.A, C = ART.C, deco = (o, x, y, e) => put(o, x, y, e);
    /* 가로 다리 난간: 뒤쪽은 캐릭터 뒤에, 앞쪽은 캐릭터 앞에 그려진다 */
    for (const b of hb) { put({ img: b.rail, ax: 0, ay: b.rail.height }, b.x, b.y + 8, { wall: true }); put({ img: b.rail, ax: 0, ay: b.rail.height }, b.x, b.y + 32, { front: true, wall: true }); }
    deco(A_.barrier(), stub.x, stub.y0 + 42); deco(A_.scaffold(), stub.x + 30, stub.y0 + 58); blockers.push(['r', stub.x - 10, stub.y0 + 34, 20, 14]);
    deco({ ...ART.B.tent(), r: 0 }, 880, 668);
    /* 열병의 마을: 병이 번진 집이 하나, 둘, 넷 */
    const smoke = [];
    const cot = (x, y, c, sick, s) => { const b = ART.B.cottage(c, sick, s); put({ img: b.img, ax: b.ax, ay: b.ay }, x, y); blockers.push(['r', x - b.ax + 3, y - b.depth, b.w - 6, b.depth]); if (s % 3 === 0) smoke.push([x - b.ax + 44, y, 60]); };
    cot(540, 300, C.red, true, 0); cot(322, 300, C.blue, true, 1); cot(548, 424, C.red, false, 2); cot(290, 420, '#c98a2b', false, 3); cot(470, 500, C.blue, false, 4); deco(A_.well(), 458, 388);
    /* 곳곳의 소품 */
    const D = [
      ['signpost', 136, 950], ['barrel', 108, 990], ['crate', 94, 984], ['lamp', 230, 842], ['lamp', 270, 842], ['lamp', 300, 944], ['lamp', 392, 944], ['crate', 404, 906], ['barrel', 416, 912], ['signpost', 428, 950],
      ['lamp', 230, 632], ['lamp', 270, 632], ['signpost', 276, 600], ['pegs', 292, 556], ['lamp', 158, 552], ['lamp', 272, 558], ['signpost', 590, 296], ['lamp', 604, 338], ['barrel', 486, 326], ['crate', 376, 330],
      ['lamp', 734, 338], ['signpost', 744, 296], ['barrel', 766, 322], ['barrel', 778, 328], ['crate', 914, 322], ['sack', 926, 326], ['lamp', 776, 344], ['lamp', 904, 344],
      ['hay', 990, 262], ['hay', 1104, 282], ['sack', 1004, 270], ['barrel', 1224, 398], ['crate', 1362, 388], ['lamp', 1368, 420], ['signpost', 1206, 430], ['rock', 1016, 470, 1], ['rock', 906, 458, 0], ['bush', 1010, 418, 1],
      ['crate', 1220, 556], ['barrel', 1086, 558], ['lamp', 1096, 578], ['lamp', 1160, 600], ['lamp', 1200, 600],
      ['lamp', 1160, 796], ['lamp', 1200, 796], ['signpost', 1218, 880], ['board', 806, 936], ['lamp', 790, 964], ['lamp', 1010, 964], ['signpost', 752, 906], ['lamp', 1046, 972], ['lamp', 1174, 972], ['lamp', 1270, 952], ['lamp', 1390, 952]
    ];
    for (const [k, x, y, s] of D) deco(A_[k](s), x, y, { kind: k });
    /* 그림 파일이 있을 때만 생기는 소품: 벤치·화분·모닥불·수레·깃발·수정·갈대·나룻배 */
    const D2 = [
      ['bench', 858, 900], ['bench', 944, 900], ['flag', 900, 896], ['fire', 1292, 968], ['bench', 1368, 966], ['cart', 884, 352], ['pot', 412, 324], ['pot', 448, 324],
      ['crystal', 548, 782], ['crystal', 656, 774], ['crystal', 596, 796], ['reed', 914, 456], ['reed', 1004, 428], ['reed', 944, 474],
      ['bench', 186, 560], ['post', 1338, 410], ['stump', 330, 892], ['cart', 1176, 586], ['pot', 1088, 942], ['pot', 1132, 942]
    ];
    for (const [k, x, y] of D2) if (A_[k]) deco(A_[k](), x, y, { kind: k });
    for (const [x, y] of [[pier.x + 26, pier.y + 40], [96, 1040]]) if (A_.rowboat) put(A_.rowboat(), x, y);
    for (const [x, y, n] of [[1115, 203, 4], [1163, 203, 4], [1211, 203, 4], [1115, 271, 4], [1163, 271, 4], [1211, 271, 4]]) deco(A_.fence(n), x + n * 6, y);
    put(A_.boat(), pier.x + pier.n * 16 + 20, pier.y + 16); put(A_.boat(), 62, 1004); put(A_.boat(), 706, 812); put(A_.boat(), 742, 566);

    /* 나무·덤불·꽃: 길과 건물을 피해 흩뿌린다 */
    const r = rng(20270428), taken = [];
    const free = (x, y, gap) => {
      if (x < 8 || y < 30 || x > MW - 8 || y > MH - 8 || isT(x, y) !== 2 || isT(x - 10, y) !== 2 || isT(x + 10, y) !== 2 || isT(x, y - 8) !== 2 || isT(x, y + 6) !== 2) return false;
      for (const p of places) if (x > p.bx - 16 && x < p.bx + p.w + 16 && y > p.by - 6 && y < p.y + 44) return false;
      for (const b of blockers) { if (b[0] === 'r' && x > b[1] - 14 && x < b[1] + b[3] + 14 && y > b[2] - 44 && y < b[2] + b[4] + 22) return false; if (b[0] === 'c' && Math.hypot(x - b[1], y - b[2]) < b[3] + 14) return false; }
      if (x > FIELD[0] - 16 && x < FIELD[0] + FIELD[2] + 16 && y > FIELD[1] - 22 && y < FIELD[1] + FIELD[3] + 22) return false;
      if (Math.hypot((x - POND[0]) / (POND[2] + 22), (y - POND[1]) / (POND[3] + 22)) < 1) return false;
      for (const f of WORLD.folk) if (Math.hypot(x - f.at[0], y - f.at[1]) < 26) return false;
      for (const t of taken) if (Math.abs(x - t[0]) < gap && Math.abs(y - t[1]) < gap * .8) return false;
      return true;
    };
    const T_ = ART.A.tree, pine = ART.A.pine();
    const WOOD = { pro: [T_(1), T_(2, '#62a852'), pine], one: [pine, pine, T_(3, '#4f9a5c'), T_(6, '#5a9e4f')], two: [T_(1), T_(2, '#62a852'), T_(5, '#6fb05a'), T_(10, '#7dbb5a')], three: [T_(4, '#e0a84a'), T_(7, '#d98a45'), T_(9, '#c9b04a'), T_(2, '#8fb04a')], extra: [pine, T_(8, '#4f9a8a')], sci: [T_(5, '#6fb05a')] };
    for (let n = 0; n < 6000 && taken.length < 170; n++) {
      const x = r() * MW, y = r() * MH; if (noise(x / 150, y / 150, 31) < .45 || !free(x, y, 30)) continue;
      const set = WOOD[IDS[isle[(y | 0) * MW + (x | 0)]]]; put(set[r() * set.length | 0], x, y, { kind: 'tree' }); taken.push([x, y]);
    }
    const small = [ART.A.bush(0), ART.A.bush(1), ART.A.rock(0), ART.A.rock(1), ART.A.bush(2, '#6fb05a'), ...['stump', 'mush', 'grass'].filter(k => ART.A[k]).map(k => ART.A[k]())];
    for (let n = 0, m = 0; n < 2600 && m < 90; n++) { const x = r() * MW, y = r() * MH; if (!free(x, y, 22)) continue; const k = r() * small.length | 0; put(small[k], x, y, { kind: k === 2 || k === 3 ? 'rock' : 'bush' }); taken.push([x, y]); m++; }
    const flowers = [0, 1, 2, 3, 4].map(s => ART.A.flower(s));
    both(P => { const q = rng(77); for (let n = 0; n < 9000; n++) { const x = q() * MW | 0, y = q() * MH | 0, t = isT(x, y); if (t !== 2 || isT(x, y - 4) !== 2 || isT(x - 3, y) !== 2 || isT(x + 3, y) !== 2) { if (t === 3 && q() < .25) P.r(x, y, 2, 1, '#b99a68').p(x, y - 1, '#f3dfb2'); else if (t === 1 && q() < .2) P.p(x, y, '#c9b27a').p(x + 1, y, '#fff8dc'); continue; }
      const k = q(); if (k < .5) P.p(x, y, '#5a9e4f').p(x, y - 1, '#5a9e4f').p(x + 2, y, '#5a9e4f').p(x + 2, y - 1, '#4f9647').p(x + 1, y - 2, '#a3d46b'); else if (k < .8) P.p(x, y, '#a3d46b').p(x + 1, y - 1, '#a3d46b'); else if (k < .9 && noise(x / 120, y / 120, 41) > .5) P.img(flowers[q() * 5 | 0].img, x - 3, y - 6); else P.p(x, y, '#63a34e').p(x + 1, y, '#63a34e'); } });

    /* 7. 그림자: 서쪽에서 비치는 볕에 눕는 그림자를 땅에 구워 둔다 */
    const sh = PX.cv(MW, MH), sq = PX.ctx(sh), dark = new Map();
    for (const o of objs) { if (o.bob || o.front) continue; let t = dark.get(o.img); if (!t) dark.set(o.img, t = PX.tint(o.img, '#232a4a')); const k = o.img.k || 1; sq.setTransform(k, 0, -SHX * k, -SHZ * k, o.x - o.ax + SHX * o.ay, o.y + SHZ * o.ay); sq.drawImage(t, 0, 0); }
    sq.setTransform(1, 0, 0, 1, 0, 0);
    both(P => { P.q.globalAlpha = .27; P.q.drawImage(sh, 0, 0); P.q.globalAlpha = 1; });
    for (const b of blockers) { if (b[0] === 'r') setRect(b[1], b[2], b[3], b[4], 0); else setEll(b[1], b[2], b[3], b[3] * .7, 0); }
    /* 문 앞은 늘 지나갈 수 있게 */
    for (const p of places) setRect(p.x - p.door / 2 - 3, p.y, p.door + 6, 14, 1);

    const isleAt = (x, y) => { const i = (y | 0) * MW + (x | 0); return land[i] ? IDS[isle[i]] : null; };
    return { W: MW, H: MH, ground, walk, objs, places, T, start: [150, 968], rails, smoke, isleAt };
  }

  window.MAP = { build, W: MW, H: MH, SHX, SHZ };
})();

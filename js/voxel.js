/* 복셀 사람: 도트 그림 한 장을 작은 큐브로 쌓아 입체 모형으로 만든다.
   - 그림의 점 하나 = 큐브 기둥 하나. 기둥의 두께는 '가장자리에서 얼마나 안쪽인가'로 정한다
     (머리·몸통은 두툼하게, 칼날·활시위는 얇게).
   - 앞쪽 절반은 그림 색, 뒤쪽 절반은 뒷모습 색(얼굴 자리는 옆 머리카락 색으로 덮는다).
   - 다리(아래 22%)는 엉덩이를 축으로 앞뒤로 흔들고, 몸은 바라보는 쪽으로 천천히 돈다.
   - 지도 무대의 bend(시점 돌리기)와 KY·KZ 늘리기를 그대로 따른다: 큐브 하나가 화면에서 정육면체로 보인다. */
import { makeChibi } from './chibi.js';
import { critterGeometry } from './critters.js';
/* 방 안 조명: 어둑한 바탕(amb)에 횃불·창 빛(lp: 위치·반경, lc: 색·세기)을 더한다. 바깥에서는 nl = 0 이라 그대로 */
export const LITGL = `
uniform vec3 amb; uniform int nl; uniform vec4 lp[10]; uniform vec4 lc[10];
varying vec3 vW;
vec3 lit() {
  vec3 L = amb;
  for (int i = 0; i < 10; i++) { if (i >= nl) break; vec3 d = (vW - lp[i].xyz) * vec3(1., .85, .8); float k = max(0., 1. - length(d) / lp[i].w); L += lc[i].rgb * k * k; }
  return L;
}`;
export function makeVox(THREE, U, opt) {
  const CHIBI = makeChibi(THREE);
  const { IMG, recolor, KZ } = opt;
  const HIP = .78, MAXD = 13, DZ = .9, TILT = .8;   /* TILT: 카메라 쪽 깊이만큼 높이를 보정해, 위에서 볼 때 뒤통수가 머리 위로 솟아 보이지 않게 */   /* DZ: 깊이를 화면에서 줄여 보이게(위에서 내려다볼 때 머리가 길쭉해지지 않게) */

  /* ── 그림 → 칸(색·채움) ── */
  function gridOf(spec) {
    const src = IMG[spec.img]; if (!src) return null;
    const f = spec.down || 1, w = Math.round(src.width / f), h = Math.round(src.height / f);
    const d = src.getContext('2d').getImageData(0, 0, src.width, src.height).data, col = new Uint8Array(w * h * 3), on = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      /* f 칸 묶음에서 가장 많은 색(도트가 또렷하게) */
      const bins = new Map(); let n = 0, all = 0;
      for (let yy = Math.floor(y * f); yy < Math.min(src.height, Math.floor((y + 1) * f)); yy++) for (let xx = Math.floor(x * f); xx < Math.min(src.width, Math.floor((x + 1) * f)); xx++) {
        all++; const i = (yy * src.width + xx) * 4; if (d[i + 3] < 128) continue; n++;
        const q = (d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4), b = bins.get(q) || [0, 0, 0, 0]; b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++; bins.set(q, b);
      }
      if (!all || n / all < .5) continue;
      const b = [...bins.values()].sort((p, q) => q[3] - p[3])[0], X = spec.flip ? w - 1 - x : x, k = y * w + X;
      on[k] = 1; col[k * 3] = b[0] / b[3]; col[k * 3 + 1] = b[1] / b[3]; col[k * 3 + 2] = b[2] / b[3];
    }
    if (spec.hue) {   /* 주민은 옷 색을 돌려 다른 사람처럼 */
      const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'), im = q.createImageData(w, h);
      for (let k = 0; k < w * h; k++) { im.data.set([col[k * 3], col[k * 3 + 1], col[k * 3 + 2], on[k] ? 255 : 0], k * 4); }
      q.putImageData(im, 0, 0); recolor(c, spec.hue); const r = q.getImageData(0, 0, w, h).data;
      for (let k = 0; k < w * h; k++) { col[k * 3] = r[k * 4]; col[k * 3 + 1] = r[k * 4 + 1]; col[k * 3 + 2] = r[k * 4 + 2]; }
    }
    return { w, h, col, on };
  }

  /* 가장자리까지 거리(3-4 깎기): 두께의 바탕 */
  function distOf({ w, h, on }) {
    const D = new Float32Array(w * h), BIG = 1e6;
    for (let k = 0; k < w * h; k++) D[k] = on[k] ? BIG : 0;
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : D[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; if (!D[k]) continue; D[k] = Math.min(D[k], at(x - 1, y) + 3, at(x, y - 1) + 3, at(x - 1, y - 1) + 4, at(x + 1, y - 1) + 4); }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const k = y * w + x; if (!D[k]) continue; D[k] = Math.min(D[k], at(x + 1, y) + 3, at(x, y + 1) + 3, at(x + 1, y + 1) + 4, at(x - 1, y + 1) + 4); }
    return D.map(v => v / 3);
  }

  /* 옆·뒤 색: 어두운 윤곽선 점은 바로 안쪽의 색으로(옆에서 볼 때 검은 판처럼 보이지 않게) */
  function sideOf({ w, h, col, on }, D) {
    const out = col.slice(), lum = k => (col[k * 3] * .3 + col[k * 3 + 1] * .59 + col[k * 3 + 2] * .11) / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; const L0 = lum(k); if (!on[k] || !(L0 < .2 || (L0 < .36 && D[k] <= 2.4))) continue;
      let best = -1, bd = 1e9; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const j = yy * w + xx; if (!on[j] || lum(j) < .3 || (D[j] <= 1.5 && lum(j) < .4)) continue; const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = j; } }
      if (best >= 0) for (let i = 0; i < 3; i++) out[k * 3 + i] = col[best * 3 + i] * .82; }
    return out;
  }
  /* 뒷모습 색: 얼굴(머리 높이의 살빛 덩어리와 그 안의 눈·입)은 같은 줄 바깥쪽 머리카락 색으로 */
  function backOf(g, side) {
    const { w, h, col, on } = g, back = side.slice();
    const hsl = k => { const r = col[k * 3] / 255, gg = col[k * 3 + 1] / 255, b = col[k * 3 + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 2, c = mx - mn;
      let hh = 0; if (c) { hh = mx === r ? ((gg - b) / c) % 6 : mx === gg ? (b - r) / c + 2 : (r - gg) / c + 4; hh *= 60; if (hh < 0) hh += 360; }
      return [hh, c / (1 - Math.abs(2 * l - 1) || 1), l]; };
    const skin = k => { const [hh, s, l] = hsl(k); return on[k] && hh >= 5 && hh <= 40 && s > .2 && l > .6 && l < .96; };
    /* 위쪽 55% 에서 가장 큰 살빛 덩어리 = 얼굴 */
    const top = Math.floor(h * .55), lab = new Int32Array(w * h).fill(-1); let best = -1, bestN = 0;
    for (let k = 0; k < w * top; k++) { if (!skin(k) || lab[k] >= 0) continue; const id = k, st = [k]; lab[k] = id; let n = 0;
      while (st.length) { const c = st.pop(); n++; const x = c % w, y = (c / w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= top) continue; const j = ny * w + nx; if (lab[j] < 0 && skin(j)) { lab[j] = id; st.push(j); } } }
      if (n > bestN) { bestN = n; best = id; } }
    if (best < 0) return back;
    /* 줄마다 얼굴의 왼끝~오른끝을 얼굴로 보고(눈·입 포함), 바깥 머리카락 색으로 칠한다 */
    for (let y = 0; y < top; y++) {
      let a = -1, b = -1; for (let x = 0; x < w; x++) if (lab[y * w + x] === best) { if (a < 0) a = x; b = x; }
      if (a < 0) continue;
      const pick = (x0, dx) => { let last = -1; for (let x = x0, i = 0; x >= 0 && x < w && i < 6; x += dx, i++) { const k = y * w + x; if (!on[k]) break; last = k; const [, , l] = hsl(k); if (l > .22 && !skin(k)) return k; } return last; };
      const L = pick(a - 1, -1), R = pick(b + 1, 1);
      for (let x = a; x <= b; x++) { const s = (x - a) / Math.max(1, b - a), k = s < .5 ? (L >= 0 ? L : R) : (R >= 0 ? R : L); if (k < 0) continue; const t = y * w + x; back[t * 3] = col[k * 3]; back[t * 3 + 1] = col[k * 3 + 1]; back[t * 3 + 2] = col[k * 3 + 2]; }
    }
    /* 얼굴 아래 몇 줄(수염·턱)도 뒤에서는 뒷머리: 얼굴 맨 아랫줄 아래 4줄까지, 얼굴 폭 안쪽을 바로 윗줄 뒷색으로 잇는다 */
    let fb = -1, fa = w, fz2 = -1; for (let y = 0; y < top; y++) for (let x = 0; x < w; x++) if (lab[y * w + x] === best) { fb = Math.max(fb, y); fa = Math.min(fa, x); fz2 = Math.max(fz2, x); }
    for (let y = fb + 1; y <= Math.min(h - 1, fb + 10); y++) for (let x = fa; x <= fz2; x++) { const k = y * w + x, u = (y - 1) * w + x; if (!on[k] || !on[u]) continue; const [hh, s2, l] = hsl(k); if (hh > 20 && hh < 55 && s2 > .35 && l > .35) for (let i = 0; i < 3; i++) back[k * 3 + i] = back[u * 3 + i]; }
    return smooth(back, w, h, on);
  }
  /* 이웃 3×3 에서 가장 많은 색으로: 작은 무늬를 지워 뒷모습을 깔끔하게 */
  function smooth(c, w, h, on) {
    const out = c.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; if (!on[k]) continue; const bin = new Map();
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const j = yy * w + xx; if (!on[j]) continue; const q = (c[j * 3] >> 5) * 64 + (c[j * 3 + 1] >> 5) * 8 + (c[j * 3 + 2] >> 5), b = bin.get(q); if (b) b.push(j); else bin.set(q, [j]); }
      const best = [...bin.values()].sort((p, q) => q.length - p.length)[0]; if (best.length >= 4 && !best.includes(k)) { const j = best[0]; out[k * 3] = c[j * 3]; out[k * 3 + 1] = c[j * 3 + 1]; out[k * 3 + 2] = c[j * 3 + 2]; } }
    return out;
  }

  /* ── 칸 → 큐브 겉면만 모은 모양 ── */
  const cache = new Map();
  function geometry(spec) {
    const key = [spec.img, spec.down || 1, spec.hue || 0, spec.flip ? 1 : 0].join('|');
    if (cache.has(key)) return cache.get(key);
    const g = gridOf(spec); if (!g) return null;
    const { w, h, col, on } = g, D = distOf(g), side = sideOf(g, D), back = backOf(g, side);
    /* 두께: 가장자리에서 안쪽일수록 두껍게(둥근 몸), 이웃과 고르게 섞어 울퉁불퉁하지 않게 */
    /* 부위마다 반지름(가까운 곳의 가장 큰 안쪽 거리)을 잡고, 그 반지름의 둥근 단면처럼 가장자리로 갈수록 얇게 */
    const RL = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; if (!on[k]) continue; let m = 0;
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; m = Math.max(m, D[yy * w + xx]); } RL[k] = m; }
    const raw = D.map((v, k) => { if (!on[k]) return 0; const R = Math.max(1, Math.min(MAXD, RL[k] + .5)), t = Math.min(1, v / R); return Math.max(1, R * Math.sqrt(1 - (1 - t) * (1 - t))); }), half = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; if (!on[k]) continue; let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const j = yy * w + xx; if (on[j]) { s += raw[j]; n++; } }
      half[k] = Math.max(1, Math.round(Math.min(raw[k] + .5, s / n))); }
    /* 다리: 아래 22% 를 무게중심에서 가른다 */
    const hip = Math.round(h * HIP); let sx = 0, n = 0; for (let y = hip; y < h; y++) for (let x = 0; x < w; x++) if (on[y * w + x]) { sx += x; n++; }
    const cx = n ? sx / n : w / 2;
    /* 두 다리 사이가 비어 있는 줄이 넉넉하면 다리, 아니면 긴 옷(치마·로브)이라 다리를 나누지 않는다 */
    let gap = 0; for (let y = hip; y < h; y++) { for (let x = Math.round(cx) - 3; x <= Math.round(cx) + 3; x++) if (x >= 0 && x < w && !on[y * w + x]) { gap++; break; } }
    const legs = gap >= (h - hip) * .35, part = (x, y) => !legs || y < hip ? 0 : x < cx ? 1 : 2;
    /* 앞면은 거의 평평하게(앞에서 보면 그림 그대로), 두께는 뒤로 쌓는다. 몸 한가운데가 z=0 에 오게 민다 */
    const fz = new Int16Array(w * h); let mid = 0, cnt = 0;
    for (let k = 0; k < w * h; k++) if (on[k]) { fz[k] = 0; mid -= half[k]; cnt++; }
    const shift = Math.round(mid / Math.max(1, cnt)); for (let k = 0; k < w * h; k++) fz[k] -= shift;
    const fill = (x, y, z) => { if (x < 0 || y < 0 || x >= w || y >= h) return false; const k = y * w + x; return on[k] && z < fz[k] && z >= fz[k] - 2 * half[k]; };
    const P = [], N = [], C = [], Q = [], A = [], I = [];
    const ox = -w / 2;
    /* 면 하나: 안쪽 점 (x,y,z) 에서 방향 (nx,ny,nz) 으로 */
    const FACES = [
      [1, 0, 0, [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [-1, 0, 0, [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]],
      [0, 1, 0, [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [0, -1, 0, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
      [0, 0, 1, [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [0, 0, -1, [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]]
    ];
    const UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = y * w + x; if (!on[k]) continue; const hd = half[k], pt = part(x, y), Y = h - 1 - y, f0 = fz[k];
      for (let z = f0 - 2 * hd; z < f0; z++) {
        const fr = z >= f0 - hd;
        for (const [nx, ny, nz, quad] of FACES) {
          const c = fr ? (nz === 1 ? col : side) : back;
          /* 그림 칸은 위가 0 이라 y 는 반대로 */
          const xx = x + nx, yy = y - ny, zz = z + nz;
          if (fill(xx, yy, zz) && part(xx, yy) === pt) continue;
          const base = P.length / 3;
          for (let i = 0; i < 4; i++) { const v = quad[i]; P.push(ox + x + v[0], Y + v[1], z + v[2]); N.push(nx, ny, nz); C.push(c[k * 3] / 255, c[k * 3 + 1] / 255, c[k * 3 + 2] / 255); Q.push(...UV[i]); A.push(pt); }
          I.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2));
    geo.setAttribute('part', new THREE.Float32BufferAttribute(A, 1));
    geo.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
    geo.userData = { keep: true, hip: h - hip, h, w, legLen: h - hip, legs };
    cache.set(key, geo); return geo;
  }

  /* ── 방석 모양: 그림을 매끈하게 부풀린다 ──
     그림 칸 모서리마다 '가장자리에서 얼마나 안쪽인가'로 두께를 정하고, 앞면(+z)과 뒷면(−z)을
     가장자리에서 맞붙인 닫힌 겉면을 만든다. 색은 꼭짓점이 아니라 그림(텍스처)에서 읽어서,
     정면에서는 원래 그림과 점 하나까지 같다. */
  const tcache = new Map();
  function canvasOf(w, h, col, on) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'), im = q.createImageData(w, h);
    /* 빈칸은 가까운 칸 색으로 두 번 넓혀 둔다(가장자리에 검은 테가 생기지 않게) */
    let cc = col.slice(), oo = on.slice();
    for (let pass = 0; pass < 3; pass++) { const nc = cc.slice(), no = oo.slice();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; if (oo[k]) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const j = yy * w + xx; if (oo[j]) { for (let i = 0; i < 3; i++) nc[k * 3 + i] = cc[j * 3 + i]; no[k] = 1; break; } } }
      cc = nc; oo = no; }
    for (let k = 0; k < w * h; k++) im.data.set([cc[k * 3], cc[k * 3 + 1], cc[k * 3 + 2], 255], k * 4);
    q.putImageData(im, 0, 0); const t = tex(c); t.magFilter = t.minFilter = THREE.LinearFilter; return t;   /* 옆·뒤는 부드럽게 */
  }
  const tex = c => { const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; return t; };
  function frontTex(spec) {
    const src = IMG[spec.img], c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const q = c.getContext('2d');
    if (spec.flip) { q.translate(c.width, 0); q.scale(-1, 1); } q.drawImage(src, 0, 0);
    if (spec.hue) recolor(c, spec.hue);
    return tex(c);
  }
  function cushion(spec) {
    const key = ['cu', spec.img, spec.down || 1, spec.hue || 0, spec.flip ? 1 : 0].join('|');
    if (cache.has(key)) return cache.get(key);
    const g = gridOf(spec); if (!g) return null;
    const { w, h, on: on0 } = g, src = IMG[spec.img], f = spec.down || 1;
    /* 모양 칸: f×f 묶음에 그림이 조금이라도 있으면 채움(실제 테두리는 그림의 투명도로 자른다) */
    const a = src.getContext('2d').getImageData(0, 0, src.width, src.height).data, on = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let any = 0;
      for (let yy = Math.floor(y * f); yy < Math.min(src.height, Math.floor((y + 1) * f)); yy++) for (let xx = Math.floor(x * f); xx < Math.min(src.width, Math.floor((x + 1) * f)); xx++) if (a[(yy * src.width + xx) * 4 + 3] > 40) any = 1;
      if (any) on[y * w + (spec.flip ? w - 1 - x : x)] = 1; }
    const G = { ...g, on }, D = distOf(G), side = sideOf(g, distOf(g)), back = backOf(g, side);
    /* 두께: 부위마다 둥근 단면(머리·몸은 두툼, 칼날은 얇게)을 이웃과 고르게 */
    const RL = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; if (!on[k]) continue; let m = 0;
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; m = Math.max(m, D[yy * w + xx]); } RL[k] = m; }
    let dep = D.map((v, k) => { if (!on[k]) return 0; const R = Math.max(1, Math.min(18, RL[k] + .5)), t = Math.min(1, v / R); return R * Math.sqrt(1 - (1 - t) * (1 - t)); });
    for (let it = 0; it < 2; it++) dep = dep.map((v, k) => { if (!on[k]) return 0; const x = k % w, y = (k / w) | 0; let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const j = yy * w + xx; if (on[j]) { s += dep[j]; n++; } } return s / n; });
    /* 다리 나누기(긴 옷이면 나누지 않음) */
    const hip = Math.round(h * HIP); let sx = 0, n = 0; for (let y = hip; y < h; y++) for (let x = 0; x < w; x++) if (on[y * w + x]) { sx += x; n++; }
    const cx = n ? sx / n : w / 2;
    let gap = 0; for (let y = hip; y < h; y++) { for (let x = Math.round(cx) - 2; x <= Math.round(cx) + 2; x++) if (x >= 0 && x < w && !on[y * w + x]) { gap++; break; } }
    const legs = gap >= (h - hip) * .35;
    /* 모서리 점: 네 칸이 모두 차 있으면 네 칸 두께의 평균, 아니면 0 (앞·뒤 면이 맞붙는 테두리) */
    const W1 = w + 1, cd = new Float32Array(W1 * (h + 1)), cell = (x, y) => x >= 0 && y >= 0 && x < w && y < h && on[y * w + x];
    for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) {
      if (cell(x - 1, y - 1) && cell(x, y - 1) && cell(x - 1, y) && cell(x, y)) cd[y * W1 + x] = (dep[(y - 1) * w + x - 1] + dep[(y - 1) * w + x] + dep[y * w + x - 1] + dep[y * w + x]) / 4; }
    const P = [], Q = [], A = [], F = [], I = [], idx = [new Int32Array(W1 * (h + 1)).fill(-1), new Int32Array(W1 * (h + 1)).fill(-1)];
    const vert = (x, y, s) => { const c = y * W1 + x; if (idx[s][c] >= 0) return idx[s][c];
      const id = P.length / 3, z = cd[c] * (s ? -.95 : .95);   /* 앞도 뒤만큼 둥글게 부풀린다 */   /* 등 쪽을 조금 더 두툼하게 */
      P.push(x - w / 2, h - y, z); Q.push(x / w, 1 - y / h); F.push(s ? -1 : 1);
      A.push(!legs || y <= hip ? 0 : x < cx ? 1 : 2); idx[s][c] = id; return id; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!on[y * w + x]) continue;
      for (const s of [0, 1]) { const a0 = vert(x, y, s), b0 = vert(x + 1, y, s), c0 = vert(x + 1, y + 1, s), d0 = vert(x, y + 1, s);
        /* 대각선은 두께가 더 고른 쪽으로 */
        if (s === 0) I.push(a0, d0, c0, a0, c0, b0); else I.push(a0, c0, d0, a0, b0, c0); } }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2));
    geo.setAttribute('part', new THREE.Float32BufferAttribute(A, 1)); geo.setAttribute('face', new THREE.Float32BufferAttribute(F, 1));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(1), 3));
    geo.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
    geo.computeVertexNormals();
    let tk = key; if (!tcache.has(tk)) tcache.set(tk, { front: frontTex(spec), side: canvasOf(w, h, side, g.on), back: canvasOf(w, h, back, g.on) });
    geo.userData = { keep: true, cushion: true, maps: tcache.get(tk), hip: h - hip, h, w, legLen: h - hip, legs };
    cache.set(key, geo); return geo;
  }

  const VS = `
uniform vec3 warp; uniform vec2 K; uniform float dz; uniform float tilt; uniform float shoulder; uniform float shz; uniform float hipz; uniform float arm; uniform float head; uniform float swing; uniform float drop; uniform float vs; uniform float hip; uniform float breathe; uniform float lean; uniform vec2 lift; uniform float roll; uniform float bob; uniform vec2 legA; uniform vec2 armA; uniform float wag; uniform float shx; uniform vec2 tailA; uniform vec2 tailP; uniform float grow;
attribute vec3 color; attribute float part; attribute float face;
varying vec3 vCol; varying vec3 vN; varying vec2 vQ; varying float vDepth; varying float vFace; varying float vNz; varying vec3 vW;
vec3 bend(vec3 w) {
  vec2 u = vec2(sin(warp.z), cos(warp.z)), d = vec2(w.x - warp.x, w.z / K.y - warp.y);
  d += (K.y - 1.) * dot(d, u) * u;
  return vec3(warp.x + d.x, w.y, warp.y * K.y + d.y);
}
vec2 rot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }
void main() {
  vec3 p = position, n = normal; p.z *= dz;
  if (part > 4.5) {   /* 꼬리: 뿌리를 축으로 좌우(tailA.x)·위아래(tailA.y) */
    vec2 xz = rot(vec2(p.x, p.z - tailP.y), tailA.x); p.x = xz.x; p.z = tailP.y + xz.y; n.xz = rot(n.xz, tailA.x);
    vec2 yz = rot(vec2(p.y - tailP.x, p.z - tailP.y), tailA.y); p.y = tailP.x + yz.x; p.z = tailP.y + yz.y; n.yz = rot(n.yz, tailA.y);
    p.y = hip + (p.y - hip) * breathe;
  } else if (part > 2.5) {   /* 팔: 어깨 축으로 (armA.x 한쪽, armA.y 다른 쪽) */
    float a = part < 3.5 ? armA.x : armA.y;
    vec2 yz = rot(vec2(p.y - shoulder, p.z - shz), a); p.y = shoulder + yz.x; p.z = shz + yz.y; n.yz = rot(n.yz, a);
    if (part > 3.5) { vec2 xy = rot(vec2(p.x - shx, p.y - shoulder), wag); p.x = shx + xy.x; p.y = shoulder + xy.y; n.xy = rot(n.xy, wag); }   /* 인사: 손을 좌우로 흔든다 */
    p.y = hip + (p.y - hip) * breathe;
  } else if (part > .5) {   /* 다리: 엉덩이 축으로 (legA.x 한쪽, legA.y 다른 쪽) */
    float a = part < 1.5 ? legA.x : legA.y;
    vec2 yz = rot(vec2(p.y - hip, p.z - hipz), a); p.y = hip + yz.x; p.z = hipz + yz.y; n.yz = rot(n.yz, a);
    p.y += part < 1.5 ? lift.x : lift.y;   /* 앞으로 나가는 발은 살짝 든다 */
  } else { p.y = hip + (p.y - hip) * breathe; }
  p.y += bob - drop;
  p.xy = rot(p.xy, roll); n.xy = rot(n.xy, roll);   /* 디딘 발 쪽으로 몸이 살짝 기운다 */
  vec2 lz = rot(vec2(p.y, p.z), -lean); p.y = lz.x; p.z = lz.y; n.yz = rot(n.yz, -lean);   /* 걸을 때 살짝 앞으로 */
#ifdef HULL
  p += normalize(n) * grow;   /* 윤곽선: 조금 부풀린 뒷면을 어둡게 */
#endif
  p *= vs;
  vec2 f = vec2(sin(head), cos(head)), r = vec2(cos(head), -sin(head));
  vec2 off = p.x * r + p.z * f;
  vec3 a0 = modelMatrix[3].xyz;
  float dc = dot(off, vec2(sin(warp.z), cos(warp.z)));   /* 카메라 쪽으로 얼마나 나와 있나 */
  vec3 w = bend(vec3(a0.x + off.x, (p.y + tilt * dc) * K.x, a0.z + off.y * K.y));
  vN = vec3(n.x * r.x + n.z * f.x, n.y, n.x * r.y + n.z * f.y);
  vCol = color; vQ = uv; vFace = face; vNz = n.z;
  vW = w; vec4 mv = viewMatrix * vec4(w, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv;
}`;
  const FS = `
precision highp float;
uniform vec3 light; uniform float toon; uniform float haze; uniform vec3 hazeCol; uniform float camD; uniform vec4 tint;
varying vec3 vCol; varying vec3 vN; varying vec2 vQ; varying float vDepth;
${LITGL}
void main() {
  vec3 n = normalize(vN);
  float l = max(dot(n, light), 0.);
  float sh = .78 + .4 * l + .06 * max(n.y, 0.);   /* 앞면은 그림 색 그대로 */
  sh = mix(sh, (l > .5 ? 1.1 : l > .12 ? .95 : .78) + .05 * max(n.y, 0.), toon);   /* 동물 인형: 빛을 세 단계로 또렷하게 */
  vec3 c = vCol * sh * tint.rgb * lit();
  c = mix(c, hazeCol, haze * smoothstep(camD * .97, camD * 1.32, vDepth));
  gl_FragColor = vec4(c, tint.a);
}`;

  /* 윤곽선 색: 그 자리 색을 아주 어둡게(도트 그림의 테두리처럼) */
  const FSH = `
precision highp float;
uniform float haze; uniform vec3 hazeCol; uniform float camD; uniform vec4 tint;
varying vec3 vCol; varying float vDepth;
${LITGL}
void main() {
  vec3 c = (vCol * vec3(.3, .24, .28) * tint.rgb + vec3(.06, .04, .06)) * lit();
  c = mix(c, hazeCol, haze * smoothstep(camD * .97, camD * 1.32, vDepth));
  gl_FragColor = vec4(c, tint.a);
}`;

  /* 방석 모양의 색: 정면을 향한 곳은 그림 그대로, 옆으로 꺾인 곳은 윤곽선을 걷어낸 색, 뒷면은 뒷모습 색 */
  const FS2 = `
precision highp float;
uniform vec3 light; uniform float haze; uniform vec3 hazeCol; uniform float camD; uniform vec4 tint;
uniform sampler2D map; uniform sampler2D sideMap; uniform sampler2D backMap;
varying vec3 vN; varying vec2 vQ; varying float vDepth; varying float vFace; varying float vNz;
${LITGL}
void main() {
  vec4 fr = texture2D(map, vQ); if (fr.a < .5) discard;
  vec3 sd = texture2D(sideMap, vQ).rgb, bk = texture2D(backMap, vQ).rgb;
  float nz = vNz * vFace;
  vec3 base = vFace > 0. ? mix(sd, fr.rgb, smoothstep(.2, .55, nz)) : mix(sd, bk, smoothstep(.15, .5, nz));
  vec3 n = normalize(vN);
  float l = max(dot(n, light), 0.);
  float sh = .74 + .42 * l + .06 * max(n.y, 0.);
  sh *= mix(.8, 1., smoothstep(.05, .7, nz));   /* 가장자리로 갈수록 어둡게: 앞도 둥글게 솟아 보인다 */
  vec3 c = base * sh * tint.rgb * lit();
  c = mix(c, hazeCol, haze * smoothstep(camD * .97, camD * 1.32, vDepth));
  gl_FragColor = vec4(c, tint.a);
}`;
  const LIGHT = new THREE.Vector3(-.62, .78, .12).normalize();   /* 볕은 왼쪽 위에서: 지도 그림자(오른쪽·앞으로 눕는)와 같은 쪽 */
  /* 모형 하나: 지도 위 (x, 0, y·KZ) 에 서고, uniforms 로 움직인다 */
  function model(spec, size) {
    const geo = spec.job || spec.critter ? critterGeometry(spec) : spec.cushion ? cushion(spec) : spec.chibi ? CHIBI.geometry(spec) : geometry(spec); if (!geo) return null; const ch = !!geo.userData.chibi, cu = !!spec.cushion, M = geo.userData.maps;
    const vs = size / geo.userData.h;
    const m = new THREE.ShaderMaterial({
      vertexShader: VS, fragmentShader: cu ? FS2 : FS, transparent: true, depthTest: true, depthWrite: true, side: THREE.DoubleSide,
      uniforms: {
        warp: U.warp, K: U.K, dz: { value: ch || cu ? 1 : DZ }, tilt: { value: cu ? .6 : ch ? .3 : TILT }, map: { value: M?.front || null }, sideMap: { value: M?.side || null }, backMap: { value: M?.back || null }, toon: { value: ch ? 1 : 0 }, shoulder: { value: geo.userData.shoulder || 0 }, shz: { value: geo.userData.shoulderZ || 0 }, hipz: { value: geo.userData.hipZ || 0 }, arm: { value: 0 }, head: { value: 0 }, swing: { value: 0 }, drop: { value: 0 }, vs: { value: vs }, hip: { value: geo.userData.hip }, breathe: { value: 1 }, lean: { value: 0 }, lift: { value: new THREE.Vector2() }, roll: { value: 0 }, bob: { value: 0 }, legA: { value: new THREE.Vector2() }, armA: { value: new THREE.Vector2() }, wag: { value: 0 }, shx: { value: geo.userData.shoulderX || 0 }, tailA: { value: new THREE.Vector2() }, tailP: { value: new THREE.Vector2(...(geo.userData.tail || [0, 0])) }, grow: { value: .05 },
        light: { value: LIGHT }, amb: U.amb, nl: U.nl, lp: U.lp, lc: U.lc, haze: U.haze, hazeCol: U.hazeCol, camD: U.camD, tint: { value: new THREE.Vector4(1, 1, 1, 1) }
      }
    });
    const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.userData.ob = .5; mesh.userData.keepGeo = true;
    if (geo.userData.crit) {   /* 동물 인형: 어두운 윤곽선(같은 움직임 값을 나눠 쓴다) */
      const hm = new THREE.ShaderMaterial({ vertexShader: '#define HULL\n' + VS, fragmentShader: FSH, transparent: true, depthTest: true, depthWrite: true, side: THREE.BackSide, uniforms: m.uniforms });
      const hull = new THREE.Mesh(geo, hm); hull.frustumCulled = false; hull.userData.keepGeo = true; mesh.add(hull); mesh.userData.hull = hull;
    }
    return mesh;
  }
  return { model, geometry };
}

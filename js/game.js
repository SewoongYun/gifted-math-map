/* 우연의 섬 — 입체 무대
   도트 그림을 3D 공간에 세운다: 땅은 눕히고, 건물·나무·사람은 세우고, 카메라는 남쪽 하늘에서 비스듬히 내려다본다.
   지도 좌표 (x, y) → 공간 (x, 0, y·KZ). 세운 그림은 높이를 KY 배 늘려, 화면에서는 도트가 정사각으로 보인다. */
import * as THREE from 'three';
import { makeVox, LITGL } from './voxel.js';
import { paintPortraits } from './critters.js';

const W = window.WORLD, UI = window.UI, MAP = window.MAP, ROOM = window.ROOM, SPR = window.SPR, ART = window.ART, PX = window.PX;
const $ = s => document.querySelector(s), body = document.body;
const PITCH = 43 * Math.PI / 180, FOV = 38, KY = 1 / Math.cos(PITCH), KZ = 1 / Math.sin(PITCH);
const SEA = '#3a84b2', MW = MAP.W, MH = MAP.H;
const v3 = h => { const [r, g, b] = PX.rgb(h); return new THREE.Vector3(r / 255, g / 255, b / 255); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (dt, k) => 1 - Math.exp(-dt * k), lerp = (a, b, k) => a + (b - a) * k;

/* ── 기록: 이 기기에만 ── */
const KEY = 'gifted-map:v1';
let save = {}; try { save = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { save = {}; }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 저장 못 해도 계속 */ } };
if (save.job && !save.look) save.look = { job: save.job };
/* 성취와 쓴 글: 이 기기에 저장하고, 시트가 이어져 있으면 그쪽으로도 보낸다 */
const SYNC = window.SYNC, placeOf = id => W.places.find(p => p.id === id), isleName = p => W.acts.find(a => a.id === p.act)?.isle || '';
function track(g, id, v, old) {
  if (!SYNC?.on) return;
  if (g === 'visited' || g === 'memo') { const p = placeOf(id); if (!p) return; const o = { place: p.id, placeName: p.name, isle: isleName(p) }; if (g === 'visited') { if (!old) SYNC.log('방문', o); } else SYNC.text('소감', { ...o, book: '', field: '소감', text: v }); return; }
  const [pid, bi] = id.split(':'), p = placeOf(pid), b = p?.books[+bi]; if (!b) return;
  const o = { place: p.id, placeName: p.name, isle: isleName(p), book: bi, bookTitle: b.title };
  if (g === 'seen') { if (!old) SYNC.log('펼침', o); }
  else if (g === 'solved') { if (!old) SYNC.log('자물쇠', { ...o, text: '풀었음' }); }
  else if (g === 'notes') (v || []).forEach((t, i) => { if (t !== (old || [])[i]) SYNC.text('수첩', { ...o, field: b.open?.fields?.[i] || String(i + 1), text: t }); });
}
UI.store = { get: (g, id) => save[g]?.[id], set(g, id, v) { const old = save[g]?.[id]; (save[g] ||= {})[id] = v; persist(); track(g, id, v, old); } };
if (SYNC) { SYNC.who = save.me ? { ...save.me, job: W.jobs.find(j => j.id === save.look?.job)?.name || '' } : null; SYNC.stats = () => { const s = UI.progress(false); return { visited: s.visited, seen: s.seen, solved: s.solved, wrote: s.wrote }; }; }
const openQ = new URLSearchParams(location.search).get('open'), openList = openQ ? openQ.split(',') : W.open;
const isOpen = p => !p.sealed && (openList === 'all' || openList.includes(p.id));

/* ── 그리개 ── */
const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance' });
const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 9000);
const LITN = 10;
const U = { amb: { value: new THREE.Vector3(1, 1, 1) }, nl: { value: 0 }, lp: { value: Array.from({ length: LITN }, () => new THREE.Vector4(0, 0, 0, 1)) }, lc: { value: Array.from({ length: LITN }, () => new THREE.Vector4()) }, warp: { value: new THREE.Vector3(768, 600, 0) }, time: { value: 0 }, K: { value: new THREE.Vector2(KY, KZ) }, sh: { value: new THREE.Vector2(MAP.SHX, MAP.SHZ) }, hazeCol: { value: v3('#dff1f4') }, haze: { value: .3 }, camD: { value: 600 }, zero: { value: 0 }, face: { value: new THREE.Vector2(1, 0) } };

/* 사람은 작은 큐브로 쌓은 입체 모형(voxel.js). 그림 파일이 없으면 예전처럼 세운 그림 */
const VOX = window.ASSETS?.IMG ? makeVox(THREE, U, { IMG: window.ASSETS.IMG, recolor: window.ASSETS.recolor, KZ }) : null;
const HEADING = { d: 0, u: Math.PI, r: Math.PI / 2, l: -Math.PI / 2 };

const VS = `
uniform vec4 box; uniform float time; uniform float sway; uniform vec2 K; uniform vec2 sh; uniform vec2 face; uniform vec3 warp; uniform float wall;
varying vec2 vUv; varying float vDepth; varying vec3 vW;
/* 지도는 남쪽에서 본 모양으로 그렸다(깊이 방향 KZ 배). 시점을 돌리면 늘리는 방향도 카메라 쪽으로 같이 돌린다 */
vec3 bend(vec3 w) {
  vec2 u = vec2(sin(warp.z), cos(warp.z)), d = vec2(w.x - warp.x, w.z / K.y - warp.y);
  d += (K.y - 1.) * dot(d, u) * u;
  return vec3(warp.x + d.x, w.y, warp.y * K.y + d.y);
}
void main() {
  vUv = uv;
  #ifdef SPRITE
    float t = box.y + position.y * box.w;
    #ifdef LAY
      vec3 p = vec3(box.x + position.x * box.z + sh.x * t, .1, sh.y * t * K.y);
    #else
      float lx = box.x + position.x * box.z;
      vec2 fc = wall > .5 ? vec2(1., 0.) : face;   /* 다리 난간처럼 긴 것은 제자리에 선 벽 */
      vec3 p = vec3(lx * fc.x, t * K.x, lx * fc.y);   /* 나머지는 늘 카메라를 마주 보게 */
    #endif
    vec4 wp = modelMatrix * vec4(p, 1.);
    #ifdef LAY
      wp.xyz = bend(wp.xyz);
    #else
      vec3 a0 = modelMatrix[3].xyz; wp.xyz = bend(a0) + (wp.xyz - a0);
    #endif
    float ph = modelMatrix[3].x * .13 + modelMatrix[3].z * .07, gust = .7 + .45 * sin(time * .37 + modelMatrix[3].x * .004 + modelMatrix[3].z * .002);   /* 바람: 세졌다 약해졌다 */
    wp.x += sway * gust * position.y * position.y * (sin(time * 1.5 + ph) + .3 * sin(time * 3.7 + ph * 2.));
  #else
    vec4 wp = modelMatrix * vec4(position, 1.); wp.xyz = bend(wp.xyz);
  #endif
  vW = wp.xyz; vec4 mv = viewMatrix * wp; vDepth = -mv.z; gl_Position = projectionMatrix * mv;
}`;
/* 도트를 매끄럽게: 점과 점 사이 이음매에서만 한 화면 점 너비로 섞는다(도트는 또렷, 가장자리는 계단 없이) */
const FS = `
precision highp float;
uniform sampler2D map; uniform vec2 size; uniform vec4 rect; uniform vec4 tint; uniform vec4 solid; uniform float grad; uniform float haze; uniform vec3 hazeCol; uniform float camD;
#ifdef WATER
uniform sampler2D map2; uniform float mixk; uniform vec3 sea;
#endif
varying vec2 vUv; varying float vDepth;
${LITGL}
void main() {
  vec2 px = rect.xy + vec2(vUv.x, 1. - vUv.y) * rect.zw;
  vec2 seam = floor(px + .5);
  px = seam + clamp((px - seam) / max(fwidth(px), vec2(1e-4)), -.5, .5);
  vec2 uv = vec2(px.x / size.x, 1. - px.y / size.y);
  vec4 c = texture2D(map, uv);
  #ifdef WATER
    c = mix(c, texture2D(map2, uv), mixk);
    float e = min(min(px.x, size.x - px.x), min(px.y, size.y - px.y));
    c.rgb = mix(sea, c.rgb, smoothstep(0., 80., e));
  #endif
  if (solid.a > 0.) c = vec4(solid.rgb * c.a, c.a);
  c.rgb *= tint.rgb * (1. + grad * (vUv.y - .42));
  #ifndef ADD
    c.rgb *= lit();
  #endif
  c.rgb = mix(c.rgb, hazeCol * c.a, haze * smoothstep(camD * .97, camD * 1.32, vDepth));
  gl_FragColor = c * tint.a;
}`;

const mkTex = (cv, repeat) => { const t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.premultiplyAlpha = true; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const padded = img => { const c = PX.cv(img.width + 2, img.height + 2); PX.ctx(c).drawImage(img, 1, 1); return c; };
const texOf = (img, cache) => { let t = cache.get(img); if (!t) cache.set(img, t = { tex: mkTex(padded(img)), w: img.width + 2, h: img.height + 2 }); return t; };
const plain = (img) => ({ tex: mkTex(img), w: img.width, h: img.height });
const WHITE = plain(PX.make(2, 2, P => P.r(0, 0, 2, 2, '#fff')));
const GLOW = plain((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), g = q.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(.6, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); return c; })());
const SHAFT = plain((() => { const c = document.createElement('canvas'); c.width = 32; c.height = 64; const q = c.getContext('2d'), g = q.createLinearGradient(0, 64, 0, 0); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 32, 64); q.globalCompositeOperation = 'destination-in'; const h = q.createLinearGradient(0, 0, 32, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(.3, '#000'); h.addColorStop(.7, '#000'); h.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = h; q.fillRect(0, 0, 32, 64); return c; })());
const PUFF = PX.make(8, 8, P => P.ell(3.5, 3.5, 3, 3, '#fff'));
const SPARK = PX.make(5, 5, P => P.r(2, 0, 1, 5, '#fff').r(0, 2, 5, 1, '#fff'));

function mat(t, o = {}) {
  const defines = {}; if (o.add) defines.ADD = 1; if (o.sprite !== false) defines.SPRITE = 1; if (o.lay) defines.LAY = 1; if (o.water) defines.WATER = 1;
  const m = new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: FS, defines, transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true,
    uniforms: {
      map: { value: t.tex }, size: { value: new THREE.Vector2(t.w, t.h) }, rect: { value: new THREE.Vector4(0, 0, t.w, t.h) }, box: { value: new THREE.Vector4(0, 0, t.w, t.h) },
      tint: { value: new THREE.Vector4(1, 1, 1, 1) }, wall: { value: o.wall ? 1 : 0 }, solid: { value: new THREE.Vector4(0, 0, 0, 0) }, sway: { value: o.sway || 0 }, grad: { value: o.grad || 0 },
      time: U.time, K: U.K, face: U.face, sh: o.sh ? { value: new THREE.Vector2(...o.sh) } : U.sh, hazeCol: U.hazeCol, haze: o.haze === false ? U.zero : U.haze, camD: U.camD,
      map2: { value: o.map2 || t.tex }, mixk: { value: 0 }, sea: { value: v3(SEA) }, amb: U.amb, nl: U.nl, lp: U.lp, lc: U.lc
    }
  });
  if (o.lay) m.side = THREE.DoubleSide;   /* 땅에 눕힌 그림은 위에서 보면 뒤집혀 있어 양면으로 */
  if (o.add) { m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor; }
  return m;
}
const QUAD = new THREE.PlaneGeometry(1, 1).translate(.5, .5, 0);
const quad = (scene, m, x, y, order) => { const q = new THREE.Mesh(QUAD, m); q.position.set(x, 0, y * KZ); q.renderOrder = order; if (order - y > -1000) q.userData.ob = order - y; q.frustumCulled = false; scene.add(q); return q; };
/* 세운 그림 한 장 */
function sprite(scene, cache, img, ax, ay, x, y, o = {}) {
  const t = texOf(img, cache), m = mat(t, o), k = img.k || 1; m.uniforms.box.value.set(-(ax + k), ay + k - t.h * k, t.w * k, t.h * k);
  return quad(scene, m, x, y, y + (o.bias || 0));
}
/* 땅에 눕는 그림자 */
const SHADE = [0x23 / 255, 0x2a / 255, 0x4a / 255];
function shadowOf(scene, mesh, o = {}) {
  const u = mesh.material.uniforms, m = mat({ tex: u.map.value, w: u.size.value.x, h: u.size.value.y }, { lay: true, haze: o.haze });
  m.uniforms.rect = u.rect; m.uniforms.box = u.box; m.uniforms.solid.value.set(...SHADE, 1); m.uniforms.tint.value.w = o.a ?? .27;
  const q = quad(scene, m, 0, 0, -5000); q.position.copy(mesh.position); return q;
}
/* 빛 번짐 */
function glow(scene, x, y, h, size, col, a, o = {}) {
  const m = mat(GLOW, { add: true, haze: o.haze }); m.uniforms.box.value.set(-size / 2, h - size / 2, size, size); const c = v3(col); m.uniforms.tint.value.set(c.x, c.y, c.z, a);
  const q = quad(scene, m, x, y, y + (o.bias ?? 3)); q.userData = { a, ph: x * .37 + y * .11 }; return q;
}
/* 사람: 여덟 장 한 벌을 한 그림에 모아 두고 칸만 바꾼다 */
const TURN = .2, ROW = { d: 0, u: 1, l: 2, r: 3 }, BL = { d: 0, r: 1, l: 2, u: 3 }, CW = SPR.W + 2, CH = SPR.H + 2, SK = SPR.K, HEAD = Math.round((SPR.FOOT - 2) * SK);
function sheetTex(sheet) {
  const c = PX.cv(CW * 4, CH * 5), q = PX.ctx(c);
  for (const d of 'dulr') sheet[d].forEach((f, i) => q.drawImage(f, i * CW + 1, ROW[d] * CH + 1));
  for (const d of 'drlu') q.drawImage(sheet.blink[d], BL[d] * CW + 1, CH * 4 + 1);
  return { tex: mkTex(c), w: CW * 4, h: CH * 5 };
}
function actor(scene, sheet, x, y, o = {}) {
  const m = mat(sheetTex(sheet), o); m.uniforms.box.value.set(-CW / 2 * SK, (SPR.FOOT + 1 - CH) * SK, CW * SK, CH * SK); m.uniforms.rect.value.set(0, 0, CW, CH);
  const mesh = quad(scene, m, x, y, y), sh = shadowOf(scene, mesh, { haze: o.haze, a: .3 });
  const voxel = s => { const v = s.vox && VOX?.model(s.vox, s.vox.size); if (!v) return null; if (o.haze === false) v.material.uniforms.haze = U.zero; scene.add(v); return v; };
  let vx = voxel(sheet); mesh.visible = !vx;
  /* 입체 모형은 발밑에 둥근 그림자(앞모습 그림자는 몸을 돌리면 어색해서) */
  const blob = mat(GLOW, { lay: true, sh: [0, 1], haze: o.haze }); blob.uniforms.box.value.set(-8, -3.6, 16, 7.2); blob.uniforms.solid.value.set(...SHADE, 1); blob.uniforms.tint.value.w = .42; blob.uniforms.box.value.set(-7, -3, 14, 6);
  const bq = quad(scene, blob, x, y, -5000); bq.visible = !!vx; sh.visible = !vx;
  /* 볕에 눕는 그림자: 지도의 다른 그림자처럼 오른쪽·앞으로 비스듬히 */
  const cast = mat(GLOW, { lay: true, sh: [MAP.SHX, MAP.SHZ], haze: o.haze }); cast.uniforms.solid.value.set(...SHADE, 1); cast.uniforms.tint.value.w = .55;
  const cq = quad(scene, cast, x, y, -5001); cq.visible = !!vx; const castBox = () => { const H = (vx?.geometry.userData.h || 3.5) * (vx?.material.uniforms.vs.value || 10) * .9; cast.uniforms.box.value.set(-11, -H * .12, 22, H * 1.15); };
  castBox();
  const a = {
    mesh, sh, x, y, dir: 'd', walk: 0, blinkT: 2 + Math.random() * 3, shadows: [bq, cq],
    /* 몸을 돌릴 때(왼쪽 ↔ 다른 쪽) 종이 인형처럼 납작해졌다가 반대로 펴진다 */
    pose(dir, f, blink) {
      const now = performance.now() / 1000;
      if (dir !== a.want) { a.from = a.shown || dir; a.want = dir; a.t0 = now; }
      const k = (now - (a.t0 || 0)) / TURN, flip = (a.from === 'l') !== (dir === 'l');
      let show = dir, sx = 1;
      if (flip && k < 1) { sx = Math.max(.06, Math.abs(Math.cos(k * Math.PI))); if (k < .5) { show = a.from; f = 0; blink = false; } }
      a.shown = show;
      m.uniforms.rect.value.set(blink ? BL[show] * CW : f * CW, blink ? CH * 4 : ROW[show] * CH, CW, CH);
      m.uniforms.box.value.set(-CW / 2 * SK * sx, (SPR.FOOT + 1 - CH) * SK, CW * SK * sx, CH * SK);
      if (vx) a.move3d(dir, f, now);
    },
    /* 입체 모형: 바라볼 쪽(aim, 지도 방향)으로 천천히 돌고, 걸으면 다리를 앞뒤로 흔든다 */
    move3d(dir, f, now) {
      const u = vx.material.uniforms, G = vx.geometry.userData, dt = Math.min(.1, now - (a.tv || now)), want = a.aim ?? (U.warp.value.z + HEADING[dir]);
      a.tv = now; if (a.head === undefined) a.head = want;
      /* 도는 쪽은 가까운 쪽으로, 처음엔 빠르게 끝은 부드럽게(초당 최대 9 라디안) */
      const d = ((want - a.head) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI, stepA = d * ease(dt, 12);
      a.head += Math.sign(stepA) * Math.min(Math.abs(stepA), 9 * dt);
      if (f) a.stepT = now; a.amp = (a.amp || 0) + ((now - (a.stepT || 0) < .2 ? 1 : 0) - (a.amp || 0)) * ease(dt, 8);
      const ph = a.walk * Math.PI / 2, sn = Math.sin(ph), cs = Math.cos(ph), A = a.amp, Z = G.h / 46;   /* Z: 모형 크기에 맞춘 들썩임 */
      u.head.value = a.head;
      if (G.crit) {
        /* 수학 월드 동물처럼: 깡충깡충(두 다리를 거의 함께), 앞으로 기울고, 꼬리가 통통 */
        a.waveT = Math.max(0, (a.waveT || 0) - dt); if (A > .3) a.sitting = false;
        a.wk = (a.wk || 0) + ((a.waveT > 0 ? 1 : 0) - (a.wk || 0)) * ease(dt, 12);
        a.sk = (a.sk || 0) + ((a.sitting ? 1 : 0) - (a.sk || 0)) * ease(dt, 9);
        a.turnL = (a.turnL || 0) + (clamp(d * 1.4, -1, 1) - (a.turnL || 0)) * ease(dt, 8);   /* 도는 쪽으로 몸을 살짝 기울인다 */
        const s1 = Math.sin(ph + .6), s2 = Math.sin(ph + 1.05), sk = a.sk, wk = a.wk, idle = 1 - A;
        u.legA.value.set(lerp(s1 * .65 * A, -1.4, sk), lerp(s2 * .65 * A, -1.4, sk));
        const ar = -s1 * .7 * A + idle * Math.sin(now * 1.6 + a.x) * .05;
        u.armA.value.set(lerp(ar, -.5, sk), lerp(lerp(ar, -.5, sk), -.25, wk));
        u.wag.value = Math.sign(G.shoulderX || 1) * (2.75 + Math.sin(now * 14) * .35) * wk;   /* 인사: 팔을 옆으로 번쩍 들고 흔든다 */
        u.bob.value = Math.abs(Math.sin(ph / 2 + .3)) * .32 * A; u.drop.value = G.hip * .72 * sk; u.lift.value.set(0, 0);
        u.lean.value = (.2 + cs * .07) * A - .1 * sk; u.roll.value = -a.turnL * .16 * A + Math.sin(now * .9 + a.x) * .03 * idle;
        u.tailA.value.set(Math.sin(now * 2.2 + a.x) * .12 + Math.sin(ph) * .1 * A, -.3 * A + Math.sin(ph) * .12 * A + Math.sin(now * 1.7) * .05);
        u.breathe.value = 1 + .025 * Math.sin(now * 2.4 + a.x * .3) * idle;
        return;
      }
      u.arm.value = .5 * A * sn; u.armA.value.set(-u.arm.value, u.arm.value);
      if (G.legs) {
        const sw = .42 * A * sn;
        u.swing.value = sw; u.drop.value = G.legLen * (1 - Math.cos(sw));
        u.lift.value.set(1.8 * Z * A * Math.max(0, -cs), 1.8 * Z * A * Math.max(0, cs));   /* 앞으로 나가는 발을 든다 */
        u.bob.value = .9 * Z * A * Math.abs(cs);                                        /* 두 발이 모일 때 몸이 올라간다 */
      } else {   /* 긴 옷: 다리 대신 통통 뛰듯이 */
        u.swing.value = 0; u.drop.value = 0; u.lift.value.set(0, 0); u.bob.value = 1.3 * Z * A * Math.abs(cs);
      }
      u.legA.value.set(u.swing.value, -u.swing.value);
      u.roll.value = .06 * A * sn; u.lean.value = .08 * A;
      u.breathe.value = 1 + .02 * Math.sin(now * 2.4 + a.x * .3) * (1 - A);
    },
    sync() { mesh.position.set(a.x, 0, a.y * KZ); sh.position.copy(mesh.position); mesh.renderOrder = ord(a.x, a.y); bq.position.copy(mesh.position); cq.position.copy(mesh.position); if (vx) { vx.position.copy(mesh.position); vx.renderOrder = mesh.renderOrder + .5; if (vx.userData.hull) vx.userData.hull.renderOrder = mesh.renderOrder + .45; } },
    sheet(s) { m.uniforms.map.value.dispose(); const t = sheetTex(s); m.uniforms.map.value = sh.material.uniforms.map.value = t.tex; if (vx) { scene.remove(vx); vx.material.dispose(); vx.userData.hull?.material.dispose(); } vx = voxel(s); mesh.visible = !vx; bq.visible = cq.visible = !!vx; sh.visible = !vx; castBox(); a.sync(); if (vx) a.move3d(a.dir, 0, performance.now() / 1000); },
    idle(dt, dir) { a.blinkT -= dt; if (a.blinkT < -.13) a.blinkT = 2 + Math.random() * 3.5; a.pose(dir, 0, a.blinkT < 0); }
  };
  return a;
}
/* 작은 알갱이: 연기·먼지·반짝임 */
function pool(scene, n, img, o = {}) {
  const t = plain(padded(img)), items = [];
  for (let i = 0; i < n; i++) { const mesh = quad(scene, mat(t, o), 0, 0, 0); mesh.userData.ob = 2; mesh.visible = false; items.push({ mesh, life: 0 }); }
  return {
    spawn(p) { const it = items.find(i => i.life <= 0); if (!it) return; Object.assign(it, { vx: 0, vy: 0, vh: 0, s1: p.s0, wob: 0 }, p, { max: p.life }); const c = p.col; it.mesh.material.uniforms.tint.value.set(c.x, c.y, c.z, 0); it.mesh.visible = true; },
    update(dt) {
      for (const it of items) {
        if (it.life <= 0) continue; it.life -= dt; if (it.life <= 0) { it.mesh.visible = false; continue; }
        const k = 1 - it.life / it.max, s = it.s0 + (it.s1 - it.s0) * k, u = it.mesh.material.uniforms;
        it.x += (it.vx + Math.sin(U.time.value * 2 + it.max * 9) * it.wob) * dt; it.y += it.vy * dt; it.h += it.vh * dt;
        u.box.value.set(-s / 2, it.h - s / 2, s, s); u.tint.value.w = it.a * (k < .18 ? k / .18 : 1 - (k - .18) / .82);
        it.mesh.position.set(it.x, 0, it.y * KZ); it.mesh.renderOrder = it.y + 2;
      }
    },
    clear() { for (const it of items) { it.life = 0; it.mesh.visible = false; } }
  };
}
/* 섬의 작은 움직임: 풀밭 위 나비, 바다 위 갈매기, 가을 섬의 낙엽 */
const BUTTER = PX.make(5, 4, P => P.r(0, 0, 2, 3, '#fff').r(3, 0, 2, 3, '#fff').r(2, 1, 1, 3, '#6b5a5a'));
const GULL = PX.make(9, 4, P => P.p(0, 0, '#9aa3ad').r(1, 1, 2, 1, '#fff').r(3, 2, 3, 1, '#fff').p(4, 3, '#f2b632').r(6, 1, 2, 1, '#fff').p(8, 0, '#9aa3ad'));
const LEAF = PX.make(3, 2, P => P.r(0, 0, 2, 1, '#fff').r(1, 1, 2, 1, '#fff'));
const BCOL = ['#fff6c8', '#ffd1e6', '#cfe8ff', '#ffe08a', '#f7f7ff'].map(v3), LCOL = ['#e0a84a', '#d98a45', '#c9b04a', '#e8c25a'].map(v3);
function life(scene) {
  const mk = (img, n, ob, k = 1) => { const t = plain(padded(img)); return Array.from({ length: n }, () => { const m = quad(scene, mat(t), 0, 0, 0); m.userData.ob = ob; m.visible = false; return { m, u: m.material.uniforms, t: 0, w: (img.width + 2) * k, h: (img.height + 2) * k }; }); };
  const B = mk(BUTTER, 8, 3, 2.6), Gl = mk(GULL, 4, 400, 1.8), L = mk(LEAF, 14, 3, 2.8);
  let bT = 0, gT = 2, lT = 0;
  const put = (it, x, y, h, sx, a) => { it.m.position.set(x, 0, y * KZ); it.u.box.value.set(-it.w / 2 * sx, h, it.w * sx, it.h); it.u.tint.value.w = a; };
  return {
    update(dt, t, hw, hh) {
      if ((bT -= dt) < 0) { bT = 1.2; const it = B.find(i => i.t <= 0); if (it) { const x = cam.x + (Math.random() - .5) * hw * 1.6, y = cam.y + (Math.random() - .5) * hh * 1.4; if (world.T[(y | 0) * MW + (x | 0)] === 2) { Object.assign(it, { t: 7 + Math.random() * 6, x, y, vx: (Math.random() - .5) * 14, vy: (Math.random() - .5) * 8, ph: Math.random() * 9 }); it.max = it.t; it.m.visible = true; it.u.tint.value.set(...BCOL[Math.random() * BCOL.length | 0].toArray(), 0); } } }
      if ((gT -= dt) < 0) { gT = 5 + Math.random() * 6; const it = Gl.find(i => i.t <= 0); if (it) { const d = Math.random() < .5 ? -1 : 1; Object.assign(it, { t: 22, max: 22, x: cam.x - d * (hw + 60), y: cam.y + (Math.random() - .7) * hh, vx: d * (16 + Math.random() * 8), vy: (Math.random() - .5) * 4, ph: Math.random() * 9, hgt: 70 + Math.random() * 30 }); it.m.visible = true; it.u.tint.value.set(1, 1, 1, 0); } }
      if ((lT -= dt) < 0) { lT = .35; const trees = objsV.filter(v => v.fall && v.m.visible); const v = trees[Math.random() * trees.length | 0], it = L.find(i => i.t <= 0); if (v && it) { const h0 = v.h * (.45 + Math.random() * .3); Object.assign(it, { t: h0 / 7 + 1.5, x: v.x + (Math.random() < .5 ? -1 : 1) * (10 + Math.random() * 16), y: v.y + 2, hgt: h0, vx: 4 + Math.random() * 4, ph: Math.random() * 9 }); it.max = it.t; it.m.visible = true; it.u.tint.value.set(...LCOL[Math.random() * LCOL.length | 0].toArray(), 0); } }
      for (const it of B) { if (it.t <= 0) continue; it.t -= dt; if (it.t <= 0) { it.m.visible = false; continue; } it.x += (it.vx + Math.sin(t * 2.3 + it.ph) * 12) * dt; it.y += (it.vy + Math.cos(t * 1.7 + it.ph) * 7) * dt;
        const k = it.t / it.max, a = Math.min(1, (1 - k) * 4, k * 4); put(it, it.x, it.y, 5 + Math.abs(Math.sin(t * 3.1 + it.ph)) * 6, .25 + .75 * Math.abs(Math.sin(t * 17 + it.ph)), a); }
      for (const it of Gl) { if (it.t <= 0) continue; it.t -= dt; if (it.t <= 0 || Math.abs(it.x - cam.x) > hw * 2 + 140) { it.t = 0; it.m.visible = false; continue; } it.x += it.vx * dt; it.y += it.vy * dt;
        const fl = Math.sin(t * 7 + it.ph); put(it, it.x, it.y, it.hgt + Math.sin(t * .8 + it.ph) * 4, 1, Math.min(.95, (22 - it.t) * .8)); it.u.box.value.w = it.h * (.55 + .45 * fl); if (it.vx < 0) { it.u.box.value.x *= -1; it.u.box.value.z *= -1; } }
      for (const it of L) { if (it.t <= 0) continue; it.t -= dt; it.hgt = Math.max(0, it.hgt - 7 * dt); if (it.t <= 0) { it.m.visible = false; continue; } it.x += (it.vx + Math.sin(t * 3 + it.ph) * 10) * dt;
        put(it, it.x, it.y, it.hgt, Math.cos(t * 6 + it.ph), Math.min(1, it.t, (it.max - it.t) * 3)); }
    }
  };
}
const groundPlane = (scene, m, w, d, order) => { const g = new THREE.Mesh(new THREE.PlaneGeometry(w, d * KZ).rotateX(-Math.PI / 2), m); g.position.set(w / 2, 0, d * KZ / 2); g.renderOrder = order; g.frustumCulled = false; scene.add(g); return g; };

/* ── 이름표 ── */
const labels = $('#labels'), pv = new THREE.Vector3();
const toScreen = (x, h, y) => { const [wx, wz] = bendXZ(x, y); pv.set(wx, h * KY, wz).project(camera); return [(pv.x * .5 + .5) * innerWidth, (-pv.y * .5 + .5) * innerHeight]; };
const tag = (html, cls = '') => { const d = document.createElement('div'); d.className = 'tag off ' + cls; d.innerHTML = html; labels.appendChild(d); return d; };
const putTag = (d, x, h, y, show) => { if (!show) { d.classList.add('off'); return; } const [sx, sy] = toScreen(x, h, y); d.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -100%)`; d.classList.remove('off'); };
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const mark = document.createElement('i'); mark.className = 'mark off'; labels.appendChild(mark);

/* ══ 바깥: 섬 ══ */
let world, out, ground, objsV = [], fades = [], placeV = [], folk = [], glows = [], smoke, dust, emitters = [], clouds, player, alive;
const outCache = new Map();
function buildWorld() {
  world = MAP.build(W); out = new THREE.Scene(); out.background = new THREE.Color(SEA);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000).rotateX(-Math.PI / 2), mat(WHITE, { sprite: false })); sea.material.uniforms.solid.value.set(...v3(SEA).toArray(), 1); sea.position.set(MW / 2, -1, MH * KZ / 2); sea.renderOrder = -2e4; out.add(sea);
  const g0 = mkTex(world.ground[0]), g1 = mkTex(world.ground[1]);
  ground = groundPlane(out, mat({ tex: g0, w: MW, h: MH }, { sprite: false, water: true, map2: g1 }), MW, MH, -1e4);
  /* 구름 그림자: 부드러운 얼룩이 땅 위를 천천히 지나간다 */
  const cc = document.createElement('canvas'); cc.width = cc.height = 256; const cq = cc.getContext('2d'), cr = PX.rng(5);
  for (let i = 0; i < 7; i++) { const x = cr() * 256, y = cr() * 256, r = 34 + cr() * 44; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { const g = cq.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.6, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); cq.fillStyle = g; cq.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } }
  clouds = new THREE.Mesh(new THREE.PlaneGeometry(MW * 2, MH * KZ * 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true, uniforms: { map: { value: mkTex(cc, true) }, time: U.time, warp: U.warp, K: U.K },
    vertexShader: 'uniform vec3 warp; uniform vec2 K; varying vec3 vW; void main() { vec4 wp = modelMatrix * vec4(position, 1.); vW = wp.xyz; vec2 u = vec2(sin(warp.z), cos(warp.z)), d = vec2(wp.x - warp.x, wp.z / K.y - warp.y); d += (K.y - 1.) * dot(d, u) * u; wp.xz = vec2(warp.x + d.x, warp.y * K.y + d.y); gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: 'precision highp float; uniform sampler2D map; uniform float time; varying vec3 vW; void main() { float a = texture2D(map, vW.xz / vec2(1100., 1360.) + vec2(time * .007, time * .0035)).a * .15; gl_FragColor = vec4(vec3(.10, .14, .32) * a, a); }'
  }));
  clouds.position.set(MW / 2, .2, MH * KZ / 2); clouds.renderOrder = -4000; clouds.frustumCulled = false; out.add(clouds);

  for (const o of world.objs) {
    const ik = o.img.k || 1, IH = o.img.height * ik, IW = o.img.width * ik, tree = o.kind === 'tree', tall = IH > 40;
    const m = sprite(out, outCache, o.img, o.ax, o.ay, o.x, o.y, { sway: tree ? 2.2 : o.kind === 'bush' ? .9 : o.kind === 'reed' ? 1.6 : o.kind === 'flag' ? 1.2 : 0, grad: tall ? .16 : .06, wall: o.wall });
    if (o.wall) { m.userData.ox = IW / 2; m.material.side = THREE.DoubleSide; }
    const v = { m, x: o.wall ? o.x + IW / 2 : o.x, y: o.y, h: IH, bob: o.bob, fall: tree && world.isleAt(o.x, o.y) === 'three' }; objsV.push(v);
    if (tall && !o.front) fades.push({ ...v, x0: o.x - o.ax, x1: o.x - o.ax + IW, u: m.material.uniforms.tint.value, a: 1 });
    if (o.place) { const p = world.places.find(q => q.id === o.place); p.mesh = m; if (!isOpen(p)) m.material.uniforms.tint.value.set(.74, .78, .9, 1); }
    if (o.kind === 'lamp') glows.push(glow(out, o.x + (o.gx || 0), o.y, o.gh || 28, 46, '#ffd27a', .5));
    else if (o.glow) glows.push(glow(out, o.x + (o.gx || 0), o.y, o.gh || 10, 40, o.glow, .45));
  }
  /* 건물 이름표·불빛·굴뚝 연기 */
  for (const p of world.places) {
    p.tag = tag(`<small>${esc(p.no)} · ${esc(p.date)}</small>${esc(p.name)}`, isOpen(p) ? '' : 'shut'); p.cx = p.bx + p.w / 2;
    p.lamp = glow(out, p.x, p.y, 10, 96, '#ffc46a', .78); glows.push(p.lamp); p.lamp.visible = UI.placeLit(p); if (p.lamp.visible) p.tag.classList.add('lit');   /* 다 마친 건물에 불 */
    placeV.push(p);
  }
  const at = id => world.places.find(p => p.id === id);
  const L = at('light'), C = at('cave'), T = at('temple'), K = at('clinic'), F = at('works');
  if (L) glows.push(glow(out, L.x, L.y, L.fx?.lamp ?? 132, 120, '#ffe9a0', .55));
  if (C) glows.push(glow(out, C.x, C.y, C.fx?.lamp ?? 26, 90, '#6fe0e8', .4));
  if (T) glows.push(glow(out, T.x, T.y, T.fx?.lamp ?? 92, 80, '#ffd27a', .28));
  const chim = (p, dx, h) => p.fx ? (p.fx.smoke ? [p.bx + p.fx.smoke[0], p.y, p.fx.smoke[1]] : null) : [p.bx + dx, p.y, h];
  for (const e of [K && chim(K, 76, 92), F && chim(F, 84, 108)]) if (e) emitters.push(e);
  emitters.push(...world.smoke);
  /* 세로 다리의 난간: 진짜로 깊이 방향으로 선 벽 */
  for (const r of world.rails) { const img = ART.A.bridge(r.len).rail, m = mat(texOf(img, outCache), { sprite: false }); m.side = THREE.DoubleSide; const q = new THREE.Mesh(new THREE.PlaneGeometry(r.len * KZ, (img.height + 2) * KY).rotateY(Math.PI / 2), m); q.position.set(r.x, (img.height / 2) * KY, (r.y0 + r.len / 2) * KZ); q.renderOrder = r.y0 - 1; q.userData.ob = -1; q.userData.oy = r.y0 - q.position.z / KZ; q.frustumCulled = false; out.add(q); }
  smoke = pool(out, 26, PUFF, {}); dust = pool(out, 10, PUFF, {}); alive = life(out);
  /* 주민 */
  for (const f of W.folk) { const a = actor(out, SPR.sheet(SPR.npc(f)), f.at[0], f.at[1]); a.sync(); a.info = f; a.tag = tag(esc(f.name), 'mini'); folk.push(a); }
  player = actor(out, SPR.look(save.look || {}), world.start[0], world.start[1]); player.sync();
}
const walkAt = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && world.walk[(y | 0) * MW + (x | 0)] === 1;
const canOut = (x, y) => walkAt(x - 4, y) && walkAt(x + 4, y) && walkAt(x, y - 3) && walkAt(x, y + 1) && !folk.some(f => Math.hypot(x - f.x, (y - f.y) * 1.5) < 9);
function safeSpot(x, y) { if (canOut(x, y)) return [x, y]; for (let r = 4; r < 120; r += 4) for (let a = 0; a < 16; a++) { const nx = x + Math.cos(a * .3927) * r, ny = y + Math.sin(a * .3927) * r; if (canOut(nx, ny)) return [nx, ny]; } return world.start; }

/* ══ 안: 건물 속 ══ */
let room = null;
const KEEPER = {
  truss: { hair: 'short', hairc: 'brown', color: '#c98a2b', cloth: 'apron' }, temple: { hair: 'hood', hat: '#d9a23a', hairc: 'white', color: '#b0433f', cloth: 'robe' },
  clinic: { hair: 'bob', hairc: 'black', color: '#f1ede2', cloth: 'apron', accent: '#4fae6a' }, market: { hair: 'beret', hat: '#d9534a', hairc: 'red', color: '#7a52a0', cloth: 'doublet' },
  barn: { hair: 'short', hairc: 'blond', color: '#5a9e4f', cloth: 'apron' }, harbor: { hair: 'beret', hat: '#2b4a8f', hairc: 'gray', color: '#4a7fb5', cloth: 'plain' },
  works: { hair: 'short', hairc: 'black', color: '#6f7890', cloth: 'apron', accent: '#c98a2b' }, hq: { hair: 'spiky', hairc: 'red', color: '#c9473f', cloth: 'tunic' },
  archive: { hair: 'bob', hairc: 'gray', color: '#3c9685', cloth: 'robe' }, light: { hair: 'hood', hat: '#d2553f', hairc: 'white', color: '#3f6f9f', cloth: 'plain' }
};
const KCOL = { story: '#ffb37a', lab: '#8ff0b0', lock: '#c8d4ff', note: '#8fd0ff', guide: '#ff9aa0' };
function buildRoom(p, keepPos) {
  const R = ROOM.make(p, !!save.teacher), sc = new THREE.Scene(), cache = new Map(), H = { haze: false }; sc.background = new THREE.Color('#171019');
  const r = room = { place: p, R, scene: sc, cache, slots: [], glows: [], tags: [], keeper: null };
  groundPlane(sc, mat(plain(R.floor), { sprite: false, haze: false }), R.W, R.D, -1e4);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(R.W, R.WH * KY), mat(plain(R.wall), { sprite: false, haze: false })); wall.position.set(R.W / 2, R.WH * KY / 2, 0); wall.renderOrder = -9000; sc.add(wall);
  const wg = new THREE.Mesh(wall.geometry, mat(plain(R.glow), { sprite: false, haze: false, add: true })); wg.position.copy(wall.position); wg.position.z = .3; wg.renderOrder = -8990; sc.add(wg); r.glows.push(Object.assign(wg, { userData: { a: 1, ph: 3, slow: true } }));   /* 창·불꽃·전구는 어두워도 빛난다 */
  for (const s of [0, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(R.D * KZ, R.WH * KY).rotateY(s ? -Math.PI / 2 : Math.PI / 2), mat(plain(R.side), { sprite: false, haze: false })); m.position.set(s ? R.W : 0, R.WH * KY / 2, R.D * KZ / 2); m.renderOrder = -9500; sc.add(m); }
  /* 창으로 드는 볕, 횃불 */
  for (const wx of R.windows) { const m = mat(SHAFT, { lay: true, add: true, haze: false, sh: [.32, 1] }); m.uniforms.box.value.set(-17, 0, 34, 74); m.uniforms.tint.value.set(1, .9, .62, .2); r.glows.push(Object.assign(quad(sc, m, wx, 1, -8000), { userData: { a: .2, ph: wx, slow: true } })); }
  for (const tx of [R.W / 2 - 43, R.W / 2 + 44]) r.glows.push(glow(sc, tx, .5, R.WH - 28, 58, '#ffb04a', .5, { haze: false, bias: -8500 }));
  r.motes = pool(sc, 22, SPARK, { add: true, haze: false });
  /* 조명: 바탕은 어둑하게, 횃불(따뜻)·창(서늘)·가운데 등(은은)·펼친 책(제 색)이 둘레를 밝힌다 */
  const Lt = (x, h, y, rad, col, k, fl = 0) => ({ x, h, y, rad, c: v3(col), k, fl, ph: Math.random() * 9 });
  for (const o of R.props) { const m = sprite(sc, cache, o.img, o.ax, o.ay, o.x, o.z, { haze: false, grad: .1 }); shadowOf(sc, m, H); if (o.light) r.glows.push(glow(sc, o.x, o.z, 31, 46, o.light, .55, { haze: false })); }
  r.lights = [...R.props.filter(o => o.light).map(o => Lt(o.x, 30, o.z, 70, o.light, .8, .15)), Lt(R.W / 2, 64, R.D * .55, 120, '#ffcf96', .48), ...[R.W / 2 - 43, R.W / 2 + 44].map(x => Lt(x, 56, 2, 92, '#ff9a48', 1.05, 1)), ...R.windows.map(x => Lt(x, 40, 4, 76, '#6f8fe0', .55))];
  R.slots.forEach(s => { if (s.book.state === 'ready' && r.lights.length < LITN - 1) r.lights.push(Lt(s.x, 22, s.z, 40, KCOL[s.book.kind], .32, .4)); });
  r.lights.push(Lt(R.W / 2, 6, R.D + 4, 56, '#9fc4ff', .45));   /* 열린 문으로 드는 바깥 빛 */
  /* 책 받침대 */
  R.slots.forEach((s, i) => {
    const L = ART.A.lectern(s.book.kind, s.book.state), m = sprite(sc, cache, L.img, L.ax, L.ay, s.x, s.z, { haze: false, grad: .1 }); shadowOf(sc, m, H);
    if (s.book.state === 'empty') m.material.uniforms.tint.value.set(.86, .86, .92, 1);
    const g = s.book.state === 'ready' ? glow(sc, s.x, s.z, 22, 54, KCOL[s.book.kind], .5, { haze: false }) : null; if (g) r.glows.push(g);
    r.slots.push({ ...s, m, g, tag: tag(`<i class="n">${s.n}</i><span>${esc(s.book.title)}</span>`, 'mini step') });
  });
  if (p.keeper?.name) { const k = r.keeper = actor(sc, SPR.sheet(SPR.npc({ ...(KEEPER[p.id] || {}), name: p.keeper.name })), R.keeper[0], R.keeper[1], H); k.sync(); k.tag = tag(esc(p.keeper.name), 'mini'); }
  const P = r.player = actor(sc, SPR.look(save.look || {}), keepPos ? keepPos[0] : R.enter[0], keepPos ? keepPos[1] : R.enter[1], H); P.dir = 'u'; P.sync();
  r.lit = UI.placeLit(p); questTick();
  return r;
}
/* ── 한 회의 탐험: 차례·다음 책·불 켜기 ── */
const nextMark = tag('<i></i>', 'nextmark');
const keeperSheet = p => SPR.sheet(SPR.npc({ ...(KEEPER[p.id] || {}), name: p.keeper.name }));
const stepVerb = b => b.state !== 'ready' ? '살펴보기' : b.kind === 'lock' ? '풀기' : b.kind === 'note' ? '쓰기' : b.open?.type === 'video' ? '보기' : '펼치기';
function questTick() {
  const r = room; if (!r) return; const p = r.place; let now = null;
  for (const s of r.slots) {
    s.state = s.book.state !== 'ready' || s.book.kind === 'guide' ? 'planned' : UI.stepDone(p, s.idx) ? 'done' : !now ? (now = s, 'now') : 'todo';
    s.tag.className = 'tag mini step s-' + s.state + (s.tag.classList.contains('off') ? ' off' : '');
    if (s.g) s.g.userData.a = s.state === 'now' ? .78 : s.state === 'done' ? .16 : .38;
  }
  r.now = now;
  UI.quest({ keeper: p.keeper?.name, riddle: p.riddle, date: `${p.no} · ${p.date}`, lit: UI.placeLit(p), items: r.slots.map(s => ({ n: s.n, kind: s.book.kind, title: s.book.title, state: s.state })) });
  const lit = UI.placeLit(p);
  if (lit && !r.lit) {   /* 방금 다 마쳤다 */
    r.lit = true; p.tag.classList.add('lit'); if (p.lamp) p.lamp.visible = true;
    setTimeout(() => { UI.banner('건물에 불이 켜졌어요', p.name); if (r.keeper) r.keeper.waveT = 1.6; }, 350);
  }
}
function openStep(s) {
  const r = room; if (!r) return; keys.clear(); const p = r.place, b = s.book, o = b.open, id = p.id + ':' + s.idx;
  if (b.state === 'ready' && o && (o.type === 'page' || o.type === 'video')) { UI.store.set('seen', id, 1); UI.view(b.title, o.src, o.type === 'video'); }
  else if (b.state === 'ready' && o?.type === 'link') { UI.store.set('seen', id, 1); window.open(o.url, '_blank', 'noopener'); questTick(); }
  else UI.book(p, b);
}
UI.on.closed = () => { if (room) questTick(); };
UI.on.step = i => { const s = room?.slots[i]; if (s) openStep(s); };
function dropRoom() {
  if (!room) return; const r = room; room = null; U.nl.value = 0; U.amb.value.set(1, 1, 1);
  r.scene.traverse(o => { if (o.material) { const u = o.material.uniforms; if (u?.map?.value && ![GLOW.tex, SHAFT.tex, WHITE.tex].includes(u.map.value)) u.map.value.dispose(); o.material.dispose(); } if (o.geometry && o.geometry !== QUAD && !o.userData.keepGeo) o.geometry.dispose(); });
  for (const s of r.slots) s.tag.remove(); r.keeper?.tag.remove(); UI.quest(null); nextMark.classList.add('off');
}
const canIn = (x, y) => { const R = room.R; if (x < 9 || x > R.W - 9 || y < 15 || y > R.D - 2) return false; if (R.props.some(o => Math.hypot(x - o.x, (y - o.z) * 1.4) < o.r + 4)) return false; if (room.slots.some(s => Math.abs(x - s.x) < 11 && y > s.z - 7 && y < s.z + 4)) return false; const k = room.keeper; return !(k && Math.hypot(x - k.x, (y - k.y) * 1.5) < 10); };

/* ── 조작 ── */
const keys = new Set(); let playing = false, lock = false, target = null, resetArmed = 0;
const MOVE = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
addEventListener('keydown', e => {
  if (e.code === 'Escape') { if (!UI.closeTop() && UI.sayClose()) body.classList.remove('saying'); return; }
  if (UI.busy || !playing) return;
  if (MOVE[e.code]) { keys.add(e.code); e.preventDefault(); }
  else if (turnKeys[e.code]) { keys.add(e.code); e.preventDefault(); }
  else if (e.code === 'KeyR') { cam.spin = 0; cam.user = Math.round(cam.user / (2 * Math.PI)) * 2 * Math.PI; }
  else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) act(); }
  else if (e.code === 'KeyM') UI.on.atlas();
  else if (e.code === 'KeyZ' && !e.repeat) UI.on.sit();
  else if (e.code === 'KeyX' && !e.repeat) UI.on.wave();
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
function act() {
  if (UI.sayClose()) { body.classList.remove('saying'); return; }
  if (UI.busy || !playing || lock || !target) return; target.go();
}
const say = (name, line, sheet) => { UI.say(name, line, sheet); body.classList.add('saying'); keys.clear(); };
function step(P, dt, can) {
  let dx = UI.stick.x, dy = UI.stick.y; if (!UI.busy && !UI.saying && !lock) for (const k of keys) if (MOVE[k]) { dx += MOVE[k][0]; dy += MOVE[k][1]; } else dx = dy = 0;
  const len = Math.hypot(dx, dy); if (len > 1) { dx /= len; dy /= len; }
  const moving = len > .15;
  if (moving) {
    const A = axes(), mx = dx * A.r[0] + dy * A.u[0], my = dx * A.r[1] + dy * A.u[1], sp = 88 * dt, nx = P.x + mx * sp, ny = P.y + my * sp; let moved = false;
    if (can(nx, P.y)) { P.x = nx; moved = true; } if (can(P.x, ny)) { P.y = ny; moved = true; }
    P.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u'); P.walk += dt * 8.5; P.aim = Math.atan2(mx, my); P.pose(P.dir, (Math.floor(P.walk) + 1) % 4, false); P.moved = moved; P.vx = mx; P.vy = my;
  } else { P.walk = 0; P.moved = false; P.vx = P.vy = 0; P.idle(dt, P.dir); }
  P.sync(); return moving;
}
const faceTo = (a, P) => { const A = axes(), ex = P.x - a.x, ey = P.y - a.y, dx = ex * A.r[0] + ey * A.r[1], dy = ex * A.u[0] + ey * A.u[1]; return Math.hypot(dx, dy) > 44 ? 'd' : Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u'; };

async function enter(p) {
  lock = true; keys.clear(); await UI.fade(true);
  buildRoom(p); body.classList.add('inside'); camIn(true); UI.where(`${p.no} · ${p.date}`, p.name);
  const first = !UI.store.get('visited', p.id); UI.store.set('visited', p.id, 1);
  await UI.fade(false); lock = false;
  if (first && p.keeper?.name) setTimeout(() => { if (room?.place === p && !UI.busy) { room.keeper && (room.keeper.waveT = 1.3); say(p.keeper.name, p.keeper.line + (UI.tasks(p).length ? '' : ' 이곳 자료는 수업 날 열린다네.'), keeperSheet(p)); } }, 450);
}
async function leave() {
  if (!room || lock) return; lock = true; keys.clear(); const p = room.place; await UI.fade(true);
  if (!save.memo?.[p.id] && !save.told) { save.told = 1; persist(); setTimeout(() => UI.toast('위쪽 「기록」에서 소감을 남길 수 있어요'), 700); }
  dropRoom(); body.classList.remove('inside'); player.x = p.x; player.y = p.y + 7; player.dir = 'd'; player.aim = undefined; player.pose('d', 0); player.sync(); cam.x = player.x; cam.y = player.y; cam.zoom = zoomOut(); cam.yaw = cam.user;
  await UI.fade(false); lock = false;
}
async function travel(x, y) {
  lock = true; keys.clear(); await UI.fade(true); if (room) { dropRoom(); body.classList.remove('inside'); }
  [player.x, player.y] = safeSpot(x, y); player.dir = 'd'; player.aim = undefined; player.pose('d', 0); player.sync(); cam.x = player.x; cam.y = player.y; cam.zoom = zoomOut();
  await UI.fade(false); lock = false;
}

/* ── 카메라 ── */
const cam = { x: 768, y: 600, zoom: 1.4, yaw: 0, user: 0, spin: 0 };
/* 시점 기준 방향: r 화면 오른쪽, u 화면 아래(카메라 쪽). 지도 좌표로 */
const axes = (yaw = cam.yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return { r: [c, -s], u: [s, c] }; };
const ord = (x, y) => x * Math.sin(cam.yaw) + y * Math.cos(cam.yaw);
function sortScene(scene) { const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); for (const q of scene.children) { const b = q.userData.ob; if (b === undefined) continue; const y = q.position.z / KZ + (q.userData.oy || 0); q.renderOrder = (q.position.x + (q.userData.ox || 0)) * s + y * c + b; if (q.userData.hull) q.userData.hull.renderOrder = q.renderOrder - .05; } }
/* 지도 점 → 늘린 공간 (셰이더 bend 와 같은 셈) */
const bendXZ = (x, y) => { const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); let dx = x - cam.x, dy = y - cam.y; const k = (KZ - 1) * (dx * s + dy * c); dx += k * s; dy += k * c; return [cam.x + dx, cam.y * KZ + dy]; };
/* 돌리기: 마우스·손가락 끌기, Q·E 키. 놓으면 관성으로 부드럽게 멈춘다 */
const turnKeys = { KeyQ: -1, KeyE: 1 };
function turn(dt) {
  let k = 0; for (const c of keys) if (turnKeys[c]) k += turnKeys[c];
  if (k) cam.spin += (k * 1.7 - cam.spin) * ease(dt, 7);
  else if (!drag) cam.spin *= Math.exp(-dt * 3.2);
  if (!drag) cam.user += cam.spin * dt;
  if (Math.abs(cam.spin) < .002) cam.spin = 0;
  /* 그림은 남쪽에서 그린 것이라, 너무 돌리면 종이 인형처럼 보인다: 좌우로 조금만, 넘으면 고무줄처럼 돌아온다 */
  if (!drag && Math.abs(cam.user) > YAWMAX) { cam.user += (Math.sign(cam.user) * YAWMAX - cam.user) * ease(dt, 6); if (Math.sign(cam.spin) === Math.sign(cam.user)) cam.spin = 0; }
}
const YAWMAX = .5;
let drag = null;
$('#gl').addEventListener('pointerdown', e => { if (UI.busy || room) return; drag = { id: e.pointerId, x: e.clientX, t: performance.now(), v: 0 }; cam.spin = 0; $('#gl').setPointerCapture(e.pointerId); body.classList.add('turning'); });
$('#gl').addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const now = performance.now(), dx = e.clientX - drag.x, over = Math.max(0, Math.abs(cam.user) - YAWMAX), a = -dx * Math.PI / Math.max(600, innerWidth * .9) * (Math.sign(-dx) === Math.sign(cam.user) ? 1 / (1 + over * 8) : 1); cam.user += a; const dt = Math.max(1, now - drag.t) / 1000; drag.v = drag.v * .5 + (a / dt) * .5; drag.x = e.clientX; drag.t = now; });
const dragEnd = e => { if (!drag || e.pointerId !== drag.id) return; cam.spin = performance.now() - drag.t < 90 ? clamp(drag.v, -4, 4) : 0; drag = null; body.classList.remove('turning'); };
$('#gl').addEventListener('pointerup', dragEnd); $('#gl').addEventListener('pointercancel', dragEnd);
const isTouch = () => body.classList.contains('touch');
const zoomOut = () => clamp(Math.min(innerWidth / 400, innerHeight / 250), 2, 3.4);
const zoomIn = () => Math.min(innerHeight / 264, 4, Math.max(2, innerWidth / 150));
function placeCam() {
  const d = innerHeight / cam.zoom / 2 / Math.tan(FOV * Math.PI / 360), cp = Math.cos(PITCH), cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw); U.camD.value = d; U.face.value.set(Math.cos(cam.yaw * .5), -Math.sin(cam.yaw * .5));
  camera.position.set(cam.x + d * cp * sy, d * Math.sin(PITCH), cam.y * KZ + d * cp * cy); camera.lookAt(cam.x, 0, cam.y * KZ); U.warp.value.set(cam.x, cam.y, cam.yaw);
}
function camIn(snap, dt = 0) {
  const R = room.R, z = zoomIn(), half = innerWidth / z / 2, tx = half * 2 >= R.W + 28 ? R.W / 2 : clamp(room.player.x, half - 14, R.W - half + 14), ty = (R.D - R.WH) / 2 + (isTouch() ? 16 : 6) + (room.player.y - R.D / 2) * .16;   /* 앞으로 나오면 카메라도 조금 따라 내려온다 */
  const yaw = (room.player.x - R.W / 2) / R.W * .3;
  if (snap) { cam.x = tx; cam.y = ty; cam.zoom = z; cam.yaw = yaw; } else { const k = ease(dt, 6); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; cam.zoom += (z - cam.zoom) * k; cam.yaw += (yaw - cam.yaw) * ease(dt, 2.5); }
}
function resize() { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, save.lite ? 1 : 2)); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize);

/* ── 한 장면 ── */
let isleNow = null, isleSeen = false, last = performance.now(), smokeT = 0, dustT = 0, saveT = 0, moteT = 0;
const WARM = v3('#f6efe2'), DUSTC = v3('#ead9ae'), GOLD = v3('#ffe08a');
function frameOut(dt, t) {
  const P = player;
  if (playing) {
    const moving = step(P, dt, canOut);
    if (moving && P.moved && !save.lite && (dustT -= dt) < 0) { dustT = .26; const g = world.T[(P.y | 0) * MW + (P.x | 0)]; if (g === 3 || g === 1) dust.spawn({ x: P.x - P.vx * 4, y: P.y - .5, h: 2, vh: 5, vx: -P.vx * 8, life: .55, s0: 3, s1: 8, a: .5, col: DUSTC }); }
    const A = axes(), off = isTouch() ? 16 : -8, tx = clamp(P.x + P.vx * 14 + off * A.u[0], 0, MW), ty = clamp(P.y + P.vy * 8 + off * A.u[1], 0, MH), k = ease(dt, 4.2), z = zoomOut();
    turn(dt);
    cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; cam.zoom += (z - cam.zoom) * ease(dt, 2.2); cam.yaw += (cam.user + Math.sin(t * .23) * .012 - cam.yaw) * ease(dt, drag ? 18 : 7);
    if ((saveT += dt) > 2) { saveT = 0; save.pos = [Math.round(P.x), Math.round(P.y)]; persist(); }
  } else { /* 첫 화면: 섬 위를 천천히 떠돈다 */
    const k = ease(dt, .8); cam.x += (768 + Math.cos(t * .06) * 330 - cam.x) * k; cam.y += (610 + Math.sin(t * .083) * 190 - cam.y) * k; cam.zoom += (clamp(innerWidth / 760, 1.1, 1.9) - cam.zoom) * k; cam.user = Math.sin(t * .07) * .4; cam.yaw += (cam.user - cam.yaw) * ease(dt, 3); P.idle(dt, 'd');
  }
  placeCam();
  const hw = innerWidth / cam.zoom / 2, hh = innerHeight / cam.zoom / 2;
  const A = axes();
  for (const v of objsV) { const dx = v.x - cam.x, dy = v.y - cam.y, sx = dx * A.r[0] + dy * A.r[1], sy = dx * A.u[0] + dy * A.u[1]; v.m.visible = Math.abs(sx) < hw * 2.1 + 110 && sy > -hh * 2 - 50 && sy < hh * .95 + v.h * .8 + 30; if (v.bob && v.m.visible) v.m.position.y = Math.sin(t * 1.7 + v.x) * 1.3 - .6; }
  for (const f of fades) { if (!f.m.visible) continue; const dx = P.x - f.x, dy = P.y - f.y, sx = dx * A.r[0] + dy * A.r[1], sy = dx * A.u[0] + dy * A.u[1]; const hide = playing && sx > f.x0 - f.x + 3 && sx < f.x1 - f.x - 3 && sy < -3 && sy > -f.h * .92; f.a += ((hide ? .36 : 1) - f.a) * ease(dt, 9); f.u.w = f.a; }
  ground.material.uniforms.mixk.value = .5 - .5 * Math.cos(t * 1.9);
  for (const g of glows) g.material.uniforms.tint.value.w = g.userData.a * (.82 + .18 * Math.sin(t * 2.3 + g.userData.ph));
  clouds.visible = !save.lite;
  if (!save.lite) {
    if ((smokeT -= dt) < 0) { smokeT = .42; for (const [x, y, h] of emitters) if (Math.abs(x - cam.x) < hw + 80) smoke.spawn({ x: x + Math.random() * 2, y, h, vh: 9, vx: 3.5, wob: 3, life: 3.6, s0: 5, s1: 15, a: .6, col: WARM }); }
    smoke.update(dt); dust.update(dt); alive.update(dt, t, hw, hh);
  }
  /* 주민 · 이름표 · 다가간 것 */
  let best = null, bd = 1e9;
  for (const f of folk) {
    const d = Math.hypot(P.x - f.x, P.y - f.y); f.aim = playing && d < 70 ? Math.atan2(P.x - f.x, P.y - f.y) : f.home ?? 0; if (playing && d < 42 && !f.near && t - (f.waved || -99) > 20) { f.waveT = 1.3; f.waved = t; } f.near = d < 42; greet(f, f.info.name); f.idle(dt, faceTo(f, P)); putTag(f.tag, f.x, HEAD, f.y, playing && d < 70);
    if (d < 24 && d < bd) { bd = d; best = { key: 'f' + f.info.name, x: f.x, h: HEAD + 8, y: f.y, prompt: { kicker: '섬 사람', title: f.info.name, btn: '말 걸기' }, go: () => say(f.info.name, f.info.line, SPR.sheet(SPR.npc(f.info))) }; }
  }
  let near = null, nd = 1e9;
  for (const p of placeV) {
    const d = Math.hypot(P.x - p.cx, P.y - p.y); if (d < nd) { nd = d; near = p; }
    putTag(p.tag, p.cx, p.h + 5, p.y, playing && Math.abs(p.cx - cam.x) < hw + 60 && d < 330);
    if (Math.abs(P.x - p.x) <= p.door / 2 + 7 && P.y >= p.y - 2 && P.y <= p.y + 17) {
      const open = isOpen(p);
      best = { key: 'p' + p.id, x: p.x, h: 30, y: p.y, prompt: { kicker: `${p.no} · ${p.date}`, title: p.name, text: p.sealed ? '아직 길이 나지 않은 곳. 분류표에서 구상만 볼 수 있어요.' : open ? p.lesson : '아직 안개에 잠겨 있어요.', btn: open ? '들어가기' : '닫힘', off: !open }, go: () => open ? enter(p) : UI.toast('아직 열리지 않았어요') };
    }
  }
  setTarget(best);
  if (playing) {
    const id = world.isleAt(P.x, P.y), a = id && W.acts.find(x => x.id === id);
    if (id && id !== isleNow) { isleNow = id; if (a && isleSeen) UI.banner(a.isle, a.name); isleSeen = true; }
    UI.where(a ? a.name : id ? W.gap.name : '다리 위', nd < 130 ? near.name : a ? a.isle : W.title);
  }
  sortScene(out); renderer.render(out, camera);
}
function frameIn(dt, t) {
  const r = room, P = r.player, R = r.R, moving = step(P, dt, canIn);
  if (moving && P.dir === 'd' && P.y > R.D - 4.5 && Math.abs(P.x - R.W / 2) < 17) { leave(); }
  camIn(false, dt); placeCam();
  U.amb.value.set(.36, .32, .47); U.nl.value = r.lights.length;
  r.lights.forEach((L, i) => { const [wx, wz] = bendXZ(L.x, L.y), f = L.fl ? 1 - L.fl * (.14 + .1 * Math.sin(t * 9.3 + L.ph) * Math.sin(t * 5.1 + L.ph * 2)) : 1; U.lp.value[i].set(wx, L.h * KY, wz, L.rad); U.lc.value[i].set(L.c.x * L.k * f, L.c.y * L.k * f, L.c.z * L.k * f, 0); });
  for (const g of r.glows) { const d = g.userData; g.material.uniforms.tint.value.w = d.a * (d.slow ? .85 + .15 * Math.sin(t * .7 + d.ph) : .8 + .2 * Math.sin(t * 7 + d.ph) * Math.sin(t * 3.1 + d.ph)); }
  if (!save.lite && (moteT -= dt) < 0) {
    moteT = .16; const s = r.slots[Math.random() * r.slots.length | 0];
    if (s?.g && Math.random() < .7) r.motes.spawn({ x: s.x + (Math.random() - .5) * 14, y: s.z + .5, h: 18 + Math.random() * 6, vh: 11, wob: 5, life: 1.5, s0: 5, s1: 2, a: .9, col: v3(KCOL[s.book.kind]) });
    else r.motes.spawn({ x: 20 + Math.random() * (R.W - 40), y: 20 + Math.random() * (R.D - 30), h: 8 + Math.random() * 50, vh: 2, wob: 4, life: 3.4, s0: 3, s1: 3, a: .22, col: GOLD });
  }
  r.motes.update(dt);
  let best = null, bd = 1e9;
  for (const s of r.slots) {
    const d = Math.hypot(P.x - s.x, (P.y - s.z - 6) * 1.2); putTag(s.tag, s.x, 33, s.z, !UI.saying); s.tag.classList.toggle('short', s !== r.now && d > 26);   /* 번호만: 지금 할 책·가까운 책은 제목까지 */
    if (s.g) s.g.material.uniforms.box.value.y = 22 - 27 + Math.sin(t * 2 + s.x) * 1.2;
    if (d < 19 && d < bd) { bd = d; const st = s.book.state; best = { key: 'b' + s.x + s.z + s.state, x: s.x, h: 40, y: s.z, prompt: { kicker: `${s.n}번째 · ${W.kinds[s.book.kind].name}${s.state === 'done' ? ' · 마침 ✓' : s.state === 'planned' ? (st === 'planned' ? ' · 덮인 책' : st === 'empty' ? ' · 빈 받침' : '') : ''}`, title: s.book.title, btn: stepVerb(s.book) }, go: () => openStep(s) }; }
  }
  putTag(nextMark, r.now?.x || 0, 50 + Math.abs(Math.sin(t * 3)) * 3, r.now?.z || 0, !!r.now && !UI.saying && !(best && best.go && r.now && best.key.startsWith('b' + r.now.x + r.now.z)));
  const k = r.keeper;
  if (k) { const d = Math.hypot(P.x - k.x, P.y - k.y); k.aim = d < 44 ? Math.atan2(P.x - k.x, P.y - k.y) : 0; if (d < 40 && !k.near && t - (k.waved || -99) > 20) { k.waveT = 1.3; k.waved = t; } k.near = d < 40; greet(k, r.place.keeper.name); k.idle(dt, faceTo(k, P)); putTag(k.tag, k.x, HEAD, k.y, true); if (d < 26 && d < bd + 4) best = { key: 'k', x: k.x, h: HEAD + 8, y: k.y, prompt: { kicker: '이곳을 지키는 사람', title: r.place.keeper.name, btn: '말 걸기' }, go: () => say(r.place.keeper.name, r.place.keeper.line, SPR.sheet(SPR.npc({ ...(KEEPER[r.place.id] || {}), name: r.place.keeper.name }))) }; }
  if (!best && P.y > R.D - 16 && Math.abs(P.x - R.W / 2) < 20) best = { key: 'x', x: R.W / 2, h: 8, y: R.D - 2, prompt: { kicker: r.place.name, title: '밖으로 나가기', btn: '나가기' }, go: leave };
  setTarget(best);
  sortScene(r.scene); renderer.render(r.scene, camera);
}
function setTarget(b) {
  target = playing && !lock ? b : null; UI.prompt(target ? { key: target.key, ...target.prompt } : null);
  if (!target || UI.busy || UI.saying) { mark.classList.add('off'); return; }
  const [sx, sy] = toScreen(target.x, target.h, target.y); mark.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`; mark.classList.remove('off');
}
function tick(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; U.time.value += dt; const t = U.time.value;
  if (room) { for (const p of placeV) p.tag.classList.add('off'); for (const f of folk) f.tag.classList.add('off'); frameIn(dt, t); } else frameOut(dt, t);
  requestAnimationFrame(tick);
}

/* ── 화면과 잇기 ── */
UI.on.act = act;
UI.on.start = (look, me) => {
  const first = !playing, fresh = !save.me?.nick && me?.nick; save.look = look; save.me = { id: save.me?.id || Math.random().toString(36).slice(2, 10), team: me?.team || '', nick: me?.nick || '' }; persist();
  const sheet = SPR.look(look); player.sheet(sheet); room?.player.sheet(sheet); UI.hud(look, save.me, sheet); playing = true; cam.spin = 0; cam.user = Math.round(cam.user / (2 * Math.PI)) * 2 * Math.PI;
  if (SYNC) { SYNC.who = { ...save.me, job: W.jobs.find(j => j.id === look.job)?.name || '' }; if (first || fresh) SYNC.log('입단', { text: [save.me.team, save.me.nick].filter(Boolean).join(' ') }); }
  if (first) { const s = save.pos ? safeSpot(save.pos[0], save.pos[1]) : world.start; player.x = s[0]; player.y = s[1]; player.sync(); }
};
/* 앉기·인사: 내 동물이 앉거나 손을 흔들고, 가까운 주민도 손을 흔들어 답한다 */
/* 손을 흔드는 동안 이름표에 인사말 */
function greet(f, name) { const on = f.waveT > 0; if (on === !!f.greetOn) return; f.greetOn = on; f.tag.innerHTML = on ? esc(name) + ' <b class="hi">안녕!</b>' : esc(name); }
const me3d = () => room ? room.player : player;
UI.on.sit = () => { const P = me3d(); if (P) P.sitting = !P.sitting; };
UI.on.wave = () => { const P = me3d(); if (!P) return; P.sitting = false; P.waveT = 1.5; for (const f of (room ? [room.keeper] : folk)) if (f && Math.hypot(P.x - f.x, P.y - f.y) < 80) setTimeout(() => { f.waveT = 1.3; }, 250 + Math.random() * 300); };
UI.on.atlas = () => { keys.clear(); UI.atlas({ teacher: !!save.teacher, isOpen, here: room?.place.id }); };
UI.on.record = () => { keys.clear(); UI.record({ me: save.me, look: save.look, sheet: SPR.look(save.look), teacher: !!save.teacher }); };
UI.on.settingsOpen = () => { keys.clear(); UI.settings({ teacher: !!save.teacher, lite: !!save.lite }); };
UI.on.travel = id => { const p = world.places.find(q => q.id === id); if (p) travel(p.x, p.y + 9); };
UI.on.setting = (k, v) => {
  if (k === 'teacher') { save.teacher = v; persist(); if (room) { const p = room.place, at = [room.player.x, room.player.y]; dropRoom(); buildRoom(p, at); } UI.toast(v ? '선생님 보기: 길잡이의 책이 보입니다' : '선생님 보기를 껐어요'); }
  else if (k === 'lite') { save.lite = v; persist(); body.classList.toggle('lite', v); resize(); if (v) { smoke.clear(); dust.clear(); } }
  else if (k === 'job') UI.pickJob({ look: save.look, me: save.me });
  else if (k === 'home') travel(world.start[0], world.start[1]);
  else if (k === 'reset') { if (performance.now() - resetArmed < 9000) { const keep = { look: save.look, me: save.me, teacher: save.teacher, lite: save.lite }; save = keep; persist(); for (const p of placeV) p.tag.classList.remove('lit'); UI.toast('기록을 지웠어요'); resetArmed = 0; } else { resetArmed = performance.now(); UI.toast('설정에서 한 번 더 누르면 지워집니다'); } }
};

/* ── 시작 ── */
body.classList.toggle('lite', !!save.lite); resize();
(window.ASSETS?.ready || Promise.resolve()).then(() => requestAnimationFrame(() => setTimeout(() => {
  try {
    if (window.ASSETS?.IMG) try { paintPortraits(window.ASSETS.IMG); } catch (e) { console.warn('초상 그림', e); }   /* 직업 고르기·초상도 동물로 */
    buildWorld(); placeCam(); requestAnimationFrame(tick);
    $('#loading').classList.add('done'); UI.fade(false); UI.showTitle(save.look ? { look: save.look, me: save.me } : null);
    window.GAME = { world, cam, get player() { return room ? room.player : player; }, get room() { return room; }, get scene() { return room ? room.scene : out; }, get alive() { return alive; }, travel, enter, leave, renderer, save: () => save };
  } catch (e) { console.error(e); $('#loading').innerHTML = '<b>섬을 그리지 못했어요. 새로 고쳐 주세요.</b>'; }
}, 30)));

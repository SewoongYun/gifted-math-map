/* 수학 월드의 동물 친구들(js/mw/critter.js 그대로)을 이 지도에 데려온다.
   - 직업마다 어울리는 동물 + 직업 소품(모자·무기). 주민은 이름마다 다른 동물·소품.
   - 동물 모형(여러 조각)을 한 덩어리 기하로 굽고, 꼭짓점에 '부위'를 붙인다:
     0 몸·머리, 1·2 다리(엉덩이 축), 3·4 팔(어깨 축), 5 꼬리. 움직임은 voxel.js 셰이더가 맡는다.
   - 직업 고르기·초상(2D)에 쓸 또렷한 그림과, 빙글빙글 돌려 보는 3D 창(window.CRIT)도 만든다. */
import * as THREE from 'three';
import { makeCritter, CRITTERS, FOLK } from './mw/critter.js';
import { S, Cyl, B, mesh } from './mw/kit.js';

/* 직업 → 동물과 차림 (어울림 위주) */
export const JOB_ANIMAL = {
  hero:    { base: 'fox',      name: '여우',   scarf: '#c4352d', hat: 'band',   items: ['sword:0', 'shield:1'] },
  warrior: { base: 'bear',     name: '곰',     scarf: '#8a5a36', hat: 'viking', items: ['axe:0'] },
  sword:   { base: 'cat',      name: '고양이', scarf: '#2d3c68', hat: 'hachi',  items: ['katana:0'] },
  mage:    { base: 'owl',      name: '부엉이', scarf: '#6c4cab', hat: 'wizard', items: ['staff:0'], props: ['glasses'] },
  archer:  { base: 'squirrel', name: '다람쥐', scarf: '#4f8a35', hat: 'robin',  items: ['bow:0', 'quiver'] },
  bard:    { base: 'frog',     name: '개구리', scarf: '#2f9a8c', hat: 'beret',  items: ['lute'], props: ['bowtie'] }
};
/* 주민: 이름마다 동물과 소품을 달리 */
const NPC = {
  '다리 목수': ['beaver'], '다리 일꾼': ['beaver', { props: ['hammer'] }],
  '사원지기': ['owl'], '기록관': ['cat', { scarf: '#b8432f', props: ['glasses', 'book'] }],
  '방역 대장': ['rabbit', { scarf: '#2b8a57', props: ['glasses'] }], '섬 주민': ['rabbit', { scarf: '#e86aa0' }],
  '주사위 상인': ['frog'], '연못지기': ['frog', { props: ['bobble'] }],
  '콩밭 주인': ['squirrel', { scarf: '#e8a030' }], '공방 기술자': ['bear', { scarf: null, props: ['hardhat', 'hammer'] }],
  '항구 관리인': ['penguin'], '뱃사람': ['penguin', { scarf: '#2f6fe0', props: [] }], '등대지기': ['sledder'],
  '탐험대장': ['fox', { scarf: '#e0bf85', props: ['goggles'] }], '늙은 탐험가': ['turtle', { props: ['goggles', 'cane'] }],
  '나루지기': ['raccoon', { props: ['cane'] }], '시장 손님': ['raccoon'], '마을 할머니': ['turtle']
};
const BY_PIC = { v0: 'beaver', v1: 'owl', v2: 'rabbit', v3: 'frog', v4: 'squirrel', v5: 'penguin', v6: 'turtle', v7: 'raccoon' };

/* 설계도 등록: 직업·주민마다 목도리 색·소품만 바꾼 새 이름 */
const base = id => CRITTERS[id] || FOLK[id];
for (const [job, j] of Object.entries(JOB_ANIMAL)) FOLK['job-' + job] = { ...base(j.base), scarf: j.scarf, props: j.props || [] };
for (const [name, [id, o]] of Object.entries(NPC)) FOLK['npc-' + name] = { ...base(id), ...(o || {}) };

/* 손에 든 것: 손 자리(팔 그룹의 -0.42)에 붙이고, 팔을 앞으로 든 만큼(-0.4) 되돌려 똑바로 세운다. 크게, 몸 바깥쪽으로 */
function hand(arm, out) { const g = new THREE.Group(); g.position.set(out * .08, -.42, .1); g.rotation.x = .4; g.scale.setScalar(1.6); arm.add(g); return g; }
function dress(c, job) {
  const j = JOB_ANIMAL[job]; if (!j) return;
  const H = c.hatG;
  if (j.hat === 'wizard') { const w = new THREE.Group(); w.scale.setScalar(1.15); w.add(Cyl(.8, .8, .06, '#4a3fa8', 0, .02, 0, 18), mesh(new THREE.ConeGeometry(.46, 1.05, 12), '#4a3fa8', 0, .58, 0), Cyl(.47, .47, .12, '#f2b632', 0, .08, 0, 16), S(.1, '#ffe07a', 0, 1.12, 0)); H.add(w); }
  else if (j.hat === 'viking') {
    H.add(S(.62, '#c3cad3', 0, -.1, 0, 1.08, .74, 1.08), Cyl(.68, .68, .12, '#8a5a36', 0, -.18, 0, 20));
    for (const sx of [-1, 1]) { const h = mesh(new THREE.ConeGeometry(.13, .62, 10), '#f4ecd6', sx * .72, .2, 0); h.rotation.z = -sx * .75; H.add(h); }
  }
  else if (j.hat === 'hachi') { const r = mesh(new THREE.TorusGeometry(.6, .07, 6, 26), '#f4f6fa', 0, -.24, 0); r.rotation.x = Math.PI / 2; H.add(r); for (const sx of [-1, 1]) { const t = B(.08, .32, .04, '#c4352d', sx * .08, -.5, -.62); t.rotation.z = sx * .3; H.add(t); } }
  else if (j.hat === 'beret') { const b = S(.6, '#c23a2d', .08, -.02, 0, 1.15, .42, 1.1); b.rotation.z = -.22; H.add(b, Cyl(.04, .04, .12, '#8a2a20', .02, .2, 0, 6)); const f = mesh(new THREE.ConeGeometry(.06, .5, 6), '#f2b632', -.42, .18, -.1); f.rotation.z = .9; H.add(f); }
  else if (j.hat === 'band') { const r = mesh(new THREE.TorusGeometry(.6, .06, 6, 26), '#f2b632', 0, -.2, 0); r.rotation.x = Math.PI / 2; H.add(r, mesh(new THREE.OctahedronGeometry(.11), '#2f8fe0', 0, -.2, .62)); }
  else if (j.hat === 'robin') { const h = mesh(new THREE.ConeGeometry(.62, .55, 14), '#4f8a35', 0, .08, 0); h.scale.set(1, 1, 1.25); h.rotation.x = -.2; const f = mesh(new THREE.ConeGeometry(.06, .6, 6), '#d1493f', .34, .32, -.1); f.rotation.z = -.9; H.add(h, f); }
  for (const it of j.items) {
    const [what, side] = it.split(':'), i = +side || 0, arm = c.arms[i], out = i ? 1 : -1;
    if (what === 'sword') { const h = hand(arm, out); h.rotation.z = -out * .38; h.add(Cyl(.045, .045, .22, '#6b4428', 0, -.08, 0, 6), B(.36, .08, .12, '#f2b632', 0, .12, 0), B(.14, .86, .05, '#cfdbe8', 0, .58, 0), B(.05, .8, .06, '#f8fbff', .03, .58, 0), S(.06, '#f2b632', 0, -.11, 0)); }
    else if (what === 'shield') { const h = hand(arm, out); const d = mesh(new THREE.CylinderGeometry(.36, .36, .08, 22), '#2f5fb8', .06, .05, .1); d.rotation.x = Math.PI / 2; const rim = mesh(new THREE.TorusGeometry(.36, .055, 6, 22), '#f2b632', .06, .05, .14); h.add(d, rim, S(.1, '#f2b632', .06, .05, .16, 1, 1, .6)); }
    else if (what === 'axe') { const h = hand(arm, out); h.rotation.z = -out * .2; h.add(Cyl(.05, .05, 1.05, '#7a4a2a', 0, -.3, 0, 6), B(.44, .36, .07, '#d6dce4', out * .18, .48, 0)); }
    else if (what === 'katana') { const h = hand(arm, out); h.rotation.z = -out * .38; h.add(Cyl(.045, .045, .28, '#2a2030', 0, -.13, 0, 6), Cyl(.1, .1, .035, '#f2b632', 0, .14, 0, 10), B(.08, .9, .04, '#cfdbe8', 0, .6, 0)); }
    else if (what === 'staff') { const h = hand(arm, out); h.add(Cyl(.05, .055, 1.6, '#7a4a2a', 0, -.62, 0, 6), mesh(new THREE.OctahedronGeometry(.2), '#7fdcf2', 0, 1.1, 0)); const r = mesh(new THREE.TorusGeometry(.13, .035, 6, 14), '#f2b632', 0, .93, 0); r.rotation.x = Math.PI / 2; h.add(r); }
    else if (what === 'bow') { const h = hand(arm, out); const b = mesh(new THREE.TorusGeometry(.6, .05, 6, 20, Math.PI * .8), '#8a5a32', 0, .05, 0); b.rotation.set(0, Math.PI / 2, -Math.PI * .4); h.add(b, Cyl(.01, .01, 1.1, '#f2efe7', -.03, -.5, 0, 4)); }
    else if (what === 'quiver') { const q = Cyl(.14, .12, .72, '#7a4a2a', .2, .7, -.52, 10); q.rotation.z = -.35; c.kid.add(q); for (const dx of [-.06, .06]) c.kid.add(mesh(new THREE.ConeGeometry(.06, .18, 6), '#f4ecd6', .47 + dx, 1.45, -.52)); }
    else if (what === 'lute') { const l = S(.34, '#c98a3e', -.1, .82, .64, 1, 1.25, .45); l.rotation.z = .6; const n = B(.1, .62, .06, '#7a4a2a', .2, .95, .68); n.rotation.z = .6; c.kid.add(l, n, S(.08, '#4a2a1a', -.1, .84, .79, 1, 1, .3)); }
  }
}

const idOf = spec => spec.job ? 'job-' + spec.job : spec.name && NPC[spec.name] ? 'npc-' + spec.name : BY_PIC[spec.critter] || spec.critter;
function build(spec) { const c = makeCritter(idOf(spec)); if (spec.job) dress(c, spec.job); for (const a of c.arms) a.rotation.x = -.4; return c; }

/* 동물 한 마리를 굽기: 조각마다 위치·색·부위 */
function bake(c) {
  c.kid.updateMatrixWorld(true);
  const P = [], N = [], C = [], A = [], I = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(), col = new THREE.Color();
  const partOf = o => { for (let p = o; p; p = p.parent) { const i = c.legs.indexOf(p); if (i >= 0) return 1 + i; const k = c.arms.indexOf(p); if (k >= 0) return 3 + k; if (p === c.tail) return 5; } return 0; };
  const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  c.kid.traverse(o => {
    if (!o.isMesh || !shown(o)) return;
    const g = o.geometry, pos = g.attributes.position, nor = g.attributes.normal, vc = o.material.vertexColors && g.attributes.color, pt = partOf(o), b = P.length / 3;
    nm.getNormalMatrix(o.matrixWorld); col.copy(o.material.color || new THREE.Color(1, 1, 1));
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
      if (vc) C.push(vc.getX(i) * col.r, vc.getY(i) * col.g, vc.getZ(i) * col.b); else C.push(col.r, col.g, col.b);
      A.push(pt);
    }
    const flip = o.matrixWorld.determinant() < 0;
    if (g.index) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) flip ? I.push(b + ix[i], b + ix[i + 2], b + ix[i + 1]) : I.push(b + ix[i], b + ix[i + 1], b + ix[i + 2]); }
    else for (let i = 0; i < pos.count; i += 3) flip ? I.push(b + i, b + i + 2, b + i + 1) : I.push(b + i, b + i + 1, b + i + 2);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
  geo.setAttribute('part', new THREE.Float32BufferAttribute(A, 1));
  geo.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
  /* 팔·다리·꼬리가 매달린 자리(돌리는 축) */
  const sh = c.arms[1].getWorldPosition(new THREE.Vector3()), hp = c.legs[0].getWorldPosition(new THREE.Vector3()), tl = c.tail ? c.tail.getWorldPosition(new THREE.Vector3()) : hp;
  geo.userData = { keep: true, chibi: true, crit: true, hip: hp.y, hipZ: hp.z, shoulder: sh.y, shoulderZ: sh.z, shoulderX: sh.x, tail: [tl.y, tl.z], h: 3.5, w: 1.4, legLen: hp.y, legs: true };
  return geo;
}

const cache = new Map();
export function critterGeometry(spec) {
  const key = 'cr|' + (spec.job || spec.name || spec.critter);
  if (!cache.has(key)) cache.set(key, bake(build(spec)));
  return cache.get(key);
}

/* ── 그림으로 찍기(초상·직업 카드) ── 렌더러 하나를 돌려 쓴다 */
let R0 = null;
const studio = () => { const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x9a8a70, 1.55)); const L = new THREE.DirectionalLight(0xffffff, 1.9); L.position.set(-2, 4, 4); sc.add(L); return sc; };
function frameCam(obj, pad, w, h, up = 1.2, yaws = null) {
  /* 비스듬히 내려다보는 카메라에서 모형이 화면에 차지하는 범위를 재서 꼭 맞게(귀·모자·발이 잘리지 않게) */
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj, true), mid = box.getCenter(new THREE.Vector3()), a = w / h;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 60); cam.position.set(mid.x, mid.y + up, mid.z + 8); cam.lookAt(mid); cam.updateMatrixWorld(true);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const v = new THREE.Vector3();
  const y0r = obj.rotation.y;
  for (const yw of yaws || [y0r]) { obj.rotation.y = yw; obj.updateMatrixWorld(true);
  obj.traverse(o => { if (!o.isMesh || !o.visible) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } }); }
  obj.rotation.y = y0r; obj.updateMatrixWorld(true);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hh = Math.max((y1 - y0) / 2, (x1 - x0) / 2 / a) * pad;
  cam.left = cx - hh * a; cam.right = cx + hh * a; cam.top = cy + hh; cam.bottom = cy - hh; cam.updateProjectionMatrix(); return cam;
}
/* job: 직업 이름, w·h: 그림 크기(실제 픽셀), face: 얼굴만 크게 */
export function snapshot(spec, w, h, { face = false, yaw = .35 } = {}) {
  if (!R0) { R0 = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R0.setClearColor(0x000000, 0); }
  R0.setSize(w, h, false);
  const sc = studio(), c = build(spec); c.kid.rotation.y = yaw; sc.add(c.kid); c.kid.updateMatrixWorld(true);
  const cam = face ? frameCam(c.head, 1.02, w, h, .6) : frameCam(c.kid, 1.04, w, h);
  if (face) cam.position.y -= .05;
  R0.render(sc, cam);
  const out = document.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d', { willReadFrequently: true }).drawImage(R0.domElement, 0, 0); return out;
}

/* ── 걷는 도트 그림 굽기 ── 여덟 방향 × (서기 · 걷기 넷 · 앉기 · 인사 둘). 2:1 비스듬한 화면에 맞춰 30° 위에서 찍어 도트로 줄인다 */
const POSES = [[0], [.62, .1], [0, .16], [-.62, .1], [0, .16], ['sit'], ['wave', 0], ['wave', 1]];
const sheets = new Map();
export function sprites(spec, H = 38) {
  const key = (spec.job || spec.name || spec.critter) + '|' + H; if (sheets.has(key)) return sheets.get(key);
  const K = 4, c = build(spec), sc = studio(), yaws = Array.from({ length: 8 }, (_, i) => i * Math.PI / 4); sc.add(c.kid);
  const up = 8 * Math.tan(Math.PI / 6), cam = frameCam(c.kid, 1.16, 1, 1, up, yaws); c.kid.position.set(0, 0, 0);
  const S = Math.round(H * 1.32); if (!R0) snapshot(spec, 8, 8);
  cam.updateMatrixWorld(true); const foot = new THREE.Vector3(0, 0, 0).project(cam), ax = Math.round((foot.x * .5 + .5) * S), ay = Math.round((-foot.y * .5 + .5) * S);
  const big = document.createElement('canvas'); big.width = big.height = S * K; const bq = big.getContext('2d', { willReadFrequently: true }), a0 = c.arms.map(a => a.rotation.x), hip = c.legs[0].position.y;
  const bake1 = (y, [p, lift = 0]) => { R0.setSize(S * K, S * K, false);
    c.kid.rotation.y = y; c.kid.position.y = typeof p === 'number' ? lift : p === 'sit' ? -hip * .55 : 0;
    c.legs.forEach((l, i) => l.rotation.x = p === 'sit' ? -1.35 : typeof p === 'number' ? p * (i ? -1 : 1) : 0);
    c.arms.forEach((a, i) => { a.rotation.x = p === 'sit' ? -.5 : typeof p === 'number' ? a0[i] + p * (i ? .8 : -.8) : a0[i]; a.rotation.z = p === 'wave' && i ? Math.sign(a.position.x || 1) * (2.5 + (lift ? .45 : 0)) : 0; });
    c.kid.updateMatrixWorld(true); R0.render(sc, cam); bq.clearRect(0, 0, S * K, S * K); bq.drawImage(R0.domElement, 0, 0);
    const d = bq.getImageData(0, 0, S * K, S * K).data, out = document.createElement('canvas'); out.width = out.height = S; const oq = out.getContext('2d'), im = oq.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { let r = 0, g = 0, b = 0, n = 0; for (let v = 0; v < K; v++) for (let u = 0; u < K; u++) { const o = ((j * K + v) * S * K + i * K + u) * 4; if (d[o + 3] > 128) { r += d[o]; g += d[o + 1]; b += d[o + 2]; n++; } } if (n < K * K * .45) continue; const o = (j * S + i) * 4, q = v => { v = v / n; return Math.min(255, Math.round((v * .94 + 9) / 17) * 17); }; im.data[o] = q(r); im.data[o + 1] = q(g); im.data[o + 2] = q(b); im.data[o + 3] = 255; }
    oq.putImageData(im, 0, 0); return window.PX.outline(out, .22, '#2f2b2a');
  };
  /* 필요한 장면만 그때그때 굽는다 */
  const cv = yaws.map(y => { const m = [], o = {}; POSES.forEach((q, f) => Object.defineProperty(o, f, { get: () => m[f] ||= bake1(y, q) })); return o; });
  const res = { cv, ax: ax + 1, ay: ay + 1, h: H, size: S + 2 }; sheets.set(key, res); return res;
}

/* ── 빙글빙글 돌려 보는 3D 창 ── 끌면 돌리고, 놓으면 다시 천천히 돈다 */
export function viewer(canvas, job) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); R.setClearColor(0x000000, 0);
  const dpr = Math.min(2, devicePixelRatio || 1), W = canvas.clientWidth || 200, H = canvas.clientHeight || 260; R.setPixelRatio(dpr); R.setSize(W, H, false);
  const sc = studio(), c = build({ job }); sc.add(c.kid);
  const cam = frameCam(c.kid, 1.04, W, H, 1.4, [0, .8, 1.6, 2.4, 3.2, 4, 4.8, 5.6]);
  let yaw = .5, spin = .9, drag = null, raf = 0, last = performance.now(), alive = true, t = 0;
  const down = e => { drag = e.clientX; spin = 0; canvas.setPointerCapture?.(e.pointerId); };
  const move = e => { if (drag === null) return; yaw += (e.clientX - drag) * .012; drag = e.clientX; };
  const up = () => { drag = null; spin = .9; };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); addEventListener('pointerup', up);
  const loop = now => {
    if (!alive) return; const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    yaw += spin * dt; c.kid.rotation.y = yaw; c.kid.position.y = Math.abs(Math.sin(t * 2.2)) * .06;
    c.tail.rotation.z = Math.sin(t * 2.2) * .08; c.arms[1].rotation.x = -.4 + Math.sin(t * 1.6) * .08;
    R.render(sc, cam); raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return {
    turn() { yaw += Math.PI / 2; },
    stop() { alive = false; cancelAnimationFrame(raf); removeEventListener('pointerup', up); R.dispose(); R.forceContextLoss?.(); }
  };
}
export const animalName = job => JOB_ANIMAL[job]?.name || '';
window.CRIT = { snapshot, viewer, animalName, sprites, NPC };

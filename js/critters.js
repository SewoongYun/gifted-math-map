/* 수학 월드의 동물 친구들(js/mw/critter.js 그대로)을 이 지도에 데려온다.
   - 직업마다 동물 하나 + 직업 소품(모자·무기)을 입힌다. 주민은 수학 월드의 섬 주민 동물.
   - 동물 모형(여러 조각)을 한 덩어리 기하로 굽고, 꼭짓점에 '부위'를 붙인다:
     0 몸·머리, 1·2 다리(엉덩이 축), 3·4 팔(어깨 축). 걷기·돌기는 voxel.js 셰이더가 맡는다.
   - 직업 고르기·초상 그림(2D)도 같은 동물로 보이게, 그림 칸(IMG j-*)에 동물을 그려 넣는다. */
import * as THREE from 'three';
import { makeCritter, CRITTERS, FOLK } from './mw/critter.js';
import { S, Cyl, B, mesh, TAU } from './mw/kit.js';

/* 직업 → 동물과 차림 */
export const JOB_ANIMAL = {
  hero:    { base: 'squirrel', scarf: '#c4352d', hat: 'band',    items: ['sword:0', 'shield:1'] },
  warrior: { base: 'bear',     scarf: '#8a5a36', hat: 'viking',  items: ['axe:0'] },
  sword:   { base: 'fox',      scarf: '#2d3c68', hat: 'hachi',   items: ['katana:0'] },
  mage:    { base: 'cat',      scarf: '#6c4cab', hat: 'wizard',  items: ['staff:0'] },
  archer:  { base: 'rabbit',   scarf: '#4f8a35', hat: null,      items: ['bow:1', 'quiver'] },
  bard:    { base: 'raccoon',  scarf: '#2f9a8c', hat: 'beret',   items: ['lute'], props: [] }
};
/* 주민 그림 번호 → 수학 월드 섬 주민 */
const VILLAGER = { v0: 'beaver', v1: 'owl', v2: 'rabbit', v3: 'frog', v4: 'turtle', v5: 'penguin', v6: 'turtle', v7: 'raccoon' };

/* 직업 차림의 동물 설계도를 섬 주민 목록에 등록(목도리 색·소품만 바꾼 새 이름) */
for (const [job, j] of Object.entries(JOB_ANIMAL)) {
  const k = CRITTERS[j.base] || FOLK[j.base];
  FOLK['job-' + job] = { ...k, scarf: j.scarf, ...(j.props ? { props: j.props } : {}) };
}

/* 손에 든 것: 손 자리(팔 그룹의 -0.42)에 붙이고, 팔이 앞으로 든 만큼(-0.4) 되돌려 똑바로 세운다 */
function hand(arm) { const g = new THREE.Group(); g.position.set(0, -.42, .08); g.rotation.x = .4; g.scale.setScalar(1.45); arm.add(g); return g; }   /* 작은 몸에서도 잘 보이게 크게 */
function dress(c, job) {
  const j = JOB_ANIMAL[job]; if (!j) return;
  const H = c.hatG;
  if (j.hat === 'wizard') H.add(Cyl(.8, .8, .06, '#4a3fa8', 0, .02, 0, 18), mesh(new THREE.ConeGeometry(.46, 1.05, 12), '#4a3fa8', 0, .58, 0), Cyl(.47, .47, .12, '#f2b632', 0, .08, 0, 16), S(.09, '#ffe07a', 0, 1.12, 0));
  else if (j.hat === 'viking') {
    H.add(S(.6, '#b9c0c9', 0, -.1, 0, 1.08, .72, 1.08), Cyl(.66, .66, .1, '#8a5a36', 0, -.16, 0, 20));
    for (const sx of [-1, 1]) { const h = mesh(new THREE.ConeGeometry(.11, .5, 10), '#efe6cf', sx * .68, .18, 0); h.rotation.z = -sx * .8; H.add(h); }
  }
  else if (j.hat === 'hachi') { const r = mesh(new THREE.TorusGeometry(.6, .06, 6, 26), '#e8f0f8', 0, -.24, 0); r.rotation.x = Math.PI / 2; H.add(r); H.add(S(.09, '#c4352d', 0, -.24, -.6)); }
  else if (j.hat === 'beret') { const b = S(.56, '#c23a2d', .08, -.02, 0, 1.15, .42, 1.1); b.rotation.z = -.22; H.add(b, Cyl(.04, .04, .1, '#8a2a20', .02, .2, 0, 6)); }
  else if (j.hat === 'band') { const r = mesh(new THREE.TorusGeometry(.6, .05, 6, 26), '#f2b632', 0, -.2, 0); r.rotation.x = Math.PI / 2; H.add(r, S(.08, '#2f8fe0', 0, -.2, .6)); }
  for (const it of j.items) {
    const [what, side] = it.split(':'), arm = c.arms[+side || 0];
    if (what === 'sword') { const h = hand(arm); h.add(Cyl(.04, .04, .22, '#6b4428', 0, -.08, .08, 6), B(.32, .06, .1, '#f2b632', 0, .12, .08), B(.1, .7, .04, '#e8edf2', 0, .18, .08), S(.05, '#f2b632', 0, -.1, .08)); }
    else if (what === 'shield') { const h = hand(arm); const d = mesh(new THREE.CylinderGeometry(.34, .34, .07, 22), '#2f5fb8', .1, .05, .16); d.rotation.x = Math.PI / 2; const rim = mesh(new THREE.TorusGeometry(.34, .05, 6, 22), '#f2b632', .1, .05, .2); h.add(d, rim, S(.09, '#f2b632', .1, .05, .21, 1, 1, .6)); }
    else if (what === 'axe') { const h = hand(arm); h.add(Cyl(.045, .045, 1.05, '#7a4a2a', 0, -.3, .08, 6), B(.4, .32, .06, '#cfd5de', .16, .5, .08)); }
    else if (what === 'katana') { const h = hand(arm); h.add(Cyl(.04, .04, .26, '#2a2030', 0, -.12, .08, 6), Cyl(.09, .09, .03, '#f2b632', 0, .14, .08, 10), B(.06, .78, .03, '#e8edf2', 0, .17, .08)); }
    else if (what === 'staff') { const h = hand(arm); h.add(Cyl(.045, .05, 1.55, '#7a4a2a', 0, -.6, .08, 6), mesh(new THREE.OctahedronGeometry(.18), '#7fdcf2', 0, 1.08, .08)); const r = mesh(new THREE.TorusGeometry(.12, .03, 6, 14), '#f2b632', 0, .92, .08); r.rotation.x = Math.PI / 2; h.add(r); }
    else if (what === 'bow') { const h = hand(arm); const b = mesh(new THREE.TorusGeometry(.6, .045, 6, 20, Math.PI * .8), '#8a5a32', .02, .05, .1); b.rotation.set(0, Math.PI / 2, -Math.PI * .4); h.add(b, Cyl(.008, .008, 1.1, '#f2efe7', -.02, -.5, .1, 4)); }
    else if (what === 'quiver') { const q = Cyl(.13, .11, .7, '#7a4a2a', .18, .7, -.5, 10); q.rotation.z = -.35; c.kid.add(q); for (const dx of [-.05, .05]) c.kid.add(mesh(new THREE.ConeGeometry(.05, .16, 6), '#e8e2d0', .45 + dx, 1.42, -.5)); }
    else if (what === 'lute') { const l = S(.32, '#c98a3e', -.08, .82, .62, 1, 1.25, .45); l.rotation.z = .6; const n = B(.09, .6, .05, '#7a4a2a', .2, .95, .66); n.rotation.z = .6; c.kid.add(l, n, S(.07, '#4a2a1a', -.08, .84, .76, 1, 1, .3)); }
  }
}

/* 동물 한 마리를 굽기: 조각마다 위치·색·부위 */
function bake(c) {
  for (const a of c.arms) a.rotation.x = -.4;        // 수학 월드처럼 팔을 살짝 앞으로
  c.kid.updateMatrixWorld(true);
  const P = [], N = [], C = [], A = [], I = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(), col = new THREE.Color();
  const partOf = o => { for (let p = o; p; p = p.parent) { const i = c.legs.indexOf(p); if (i >= 0) return 1 + i; const k = c.arms.indexOf(p); if (k >= 0) return 3 + k; } return 0; };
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
  /* 다리·팔이 매달린 자리(돌리는 축) */
  const w = new THREE.Vector3(), sh = c.arms[0].getWorldPosition(w).clone(), hp = c.legs[0].getWorldPosition(new THREE.Vector3());
  geo.userData = { keep: true, chibi: true, hip: hp.y, hipZ: hp.z, shoulder: sh.y, shoulderZ: sh.z, h: 3.5, w: 1.4, legLen: hp.y, legs: true };
  return geo;
}

const cache = new Map();
const idOf = spec => spec.job ? 'job-' + spec.job : VILLAGER[spec.critter] || spec.critter;
function build(spec) {
  const c = makeCritter(idOf(spec)); if (spec.job) dress(c, spec.job); return c;
}
export function critterGeometry(spec) {
  const key = 'cr|' + (spec.job || spec.critter);
  if (!cache.has(key)) cache.set(key, bake(build(spec)));
  return cache.get(key);
}

/* 2D 그림 칸(직업 고르기·초상)에도 같은 동물을: 원래 그림이 차지하던 자리에 맞춰 그린다 */
export function paintPortraits(IMG) {
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setClearColor(0x000000, 0);
  const S0 = 360; R.setSize(S0, S0, false);
  for (const job of Object.keys(JOB_ANIMAL)) {
    const cv = IMG['j-' + job]; if (!cv) continue;
    const q = cv.getContext('2d'), d = q.getImageData(0, 0, cv.width, cv.height).data;
    let x0 = cv.width, y0 = cv.height, x1 = 0, y1 = 0;
    for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x8a8070, 1.5)); const L = new THREE.DirectionalLight(0xffffff, 1.8); L.position.set(-2, 4, 4); sc.add(L);
    const c = build({ job }); for (const a of c.arms) a.rotation.x = -.4; c.kid.rotation.y = .3; sc.add(c.kid);
    const box = new THREE.Box3().setFromObject(c.kid), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
    const half = Math.max(size.x, size.y) / 2 * 1.04, cam = new THREE.OrthographicCamera(-half, half, half, -half, .1, 50);
    cam.position.set(mid.x, mid.y + 1.2, mid.z + 8); cam.lookAt(mid.x, mid.y, mid.z); sc.add(cam);
    R.render(sc, cam);
    /* 그린 그림의 실제 테두리를 찾아, 원래 그림 자리(발은 바닥에 맞춰)에 꽉 차게 */
    const tmp = document.createElement('canvas'); tmp.width = tmp.height = S0; const tq = tmp.getContext('2d'); tq.drawImage(R.domElement, 0, 0);
    const td = tq.getImageData(0, 0, S0, S0).data; let a0 = S0, b0 = S0, a1 = 0, b1 = 0;
    for (let y = 0; y < S0; y++) for (let x = 0; x < S0; x++) if (td[(y * S0 + x) * 4 + 3] > 60) { a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y); }
    const k = Math.min((x1 - x0 + 1) / (a1 - a0 + 1), (y1 - y0 + 1) / (b1 - b0 + 1)), w = (a1 - a0 + 1) * k, h = (b1 - b0 + 1) * k;
    q.clearRect(0, 0, cv.width, cv.height); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high';
    q.drawImage(tmp, a0, b0, a1 - a0 + 1, b1 - b0 + 1, Math.round((x0 + x1 + 1) / 2 - w / 2), Math.round(y1 + 1 - h), Math.round(w), Math.round(h));
  }
  R.dispose(); R.forceContextLoss?.();
}

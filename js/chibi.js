/* 둥근 3D 사람(꼬마 인형): 수학 월드의 동물 친구들처럼 머리·몸·팔다리·옷·소품을 도형으로 빚어
   한 덩어리로 굽는다. 그림을 두껍게 늘린 것이 아니라 진짜 입체라서 옆·뒤에서 봐도 자연스럽다.
   - 키 약 2.5 머리(머리가 크고 몸이 짧은 귀여운 비율). 앞이 +z, 위가 +y, 발바닥이 y = 0.
   - 꼭짓점마다 색과 '부위' 번호를 붙인다: 0 몸·머리, 1·2 다리(엉덩이 축으로 흔듦), 3·4 팔(어깨 축으로 흔듦).
   - 그리는 쪽(voxel.js 의 셰이더)이 걷기·돌기·시점 휘기를 맡는다. */
export function makeChibi(THREE) {
  const TAU = Math.PI * 2, HIP = .6, SHOULDER = 1.2;
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const col = c => new THREE.Color(c);

  /* ── 사람 설계도 ── 색은 그림에서 골랐다. R 은 오른손(화면 왼쪽), L 은 왼손 */
  const SKIN = '#f6d3b6';
  const JOB = {
    hero:    { hair: '#f3c64a', style: 'spiky', eye: '#3a78d0', top: '#cfd5de', trim: '#e3b24c', sleeve: '#cfd5de', belt: '#8a5a32', legs: '#5d6474', boots: '#7a4a2a', armor: true, cape: '#c4352d', props: ['sword:R', 'shield:L'] },
    warrior: { hair: '#eab44a', style: 'short', eye: '#3a6fb0', top: '#aab1bb', trim: '#7d5432', sleeve: '#8f97a3', belt: '#6b4428', legs: '#4c4b57', boots: '#8a5a36', armor: true, beard: '#e8b246', hat: 'viking', props: ['axe:R'] },
    sword:   { hair: '#27375e', style: 'pony', eye: '#2c3c6a', top: '#f2efe7', trim: '#2d3c68', sleeve: '#f2efe7', belt: '#b8433a', skirt: '#2d3c68', long: true, boots: '#3a3030', props: ['katana'] },
    mage:    { hair: '#f290b6', style: 'long', eye: '#8a4fc0', top: '#5d3f97', trim: '#e3b24c', sleeve: '#5d3f97', belt: '#e3b24c', skirt: '#5d3f97', long: true, boots: '#3d2a5a', hat: 'witch', hatCol: '#6c4cab', props: ['staff:R'] },
    archer:  { hair: '#e9c35c', style: 'short', eye: '#3f8a4a', top: '#4f8a35', trim: '#8a5a32', sleeve: '#4f8a35', belt: '#7a4a2a', legs: '#7a5434', boots: '#5a3a22', hat: 'bandana', hatCol: '#5c9c3b', quiver: true, props: ['bow:L'] },
    bard:    { hair: '#e88a3a', style: 'short', eye: '#2f8a80', top: '#2f9a8c', trim: '#e3b24c', sleeve: '#2f9a8c', belt: '#7a4a2a', legs: '#6b4a3a', boots: '#5a3a22', hat: 'beret', hatCol: '#c23a2d', props: ['lute'] }
  };
  const FOLK = {
    v0: { hair: '#7a4a2a', style: 'short', eye: '#4a3020', top: '#efe2c4', sleeve: '#efe2c4', belt: '#6b4428', legs: '#4d5a73', boots: '#5a3a22', apron: '#8a5a34', props: ['hammer:R'] },
    v1: { hair: '#ecebe8', style: 'bald', eye: '#4a3020', closed: true, top: '#c23a2f', trim: '#e3b24c', sleeve: '#c23a2f', belt: '#e3b24c', skirt: '#c23a2f', long: true, boots: '#4a3020', hat: 'scarf', hatCol: '#eab43a', mustache: '#ecebe8', props: [] },
    v2: { hair: '#1f1f2a', style: 'bob', eye: '#3a3040', top: '#f5f5f2', trim: '#cfd6dc', sleeve: '#f5f5f2', belt: '#f5f5f2', skirt: '#f5f5f2', coat: true, legs: '#3a3a48', boots: '#2a2a30', props: ['clipboard:R', 'flask:L'] },
    v3: { hair: '#6b3f26', style: 'short', eye: '#4a3020', top: '#efe2c4', vest: '#6b3f8a', sleeve: '#efe2c4', belt: '#7a4a2a', legs: '#5a3a6a', boots: '#6b4428', hat: 'beret', hatCol: '#b8322b', props: ['dice:L'] },
    v4: { hair: '#e8c46a', style: 'short', eye: '#3a78c0', top: '#efe2c4', sleeve: '#efe2c4', belt: '#6b4428', legs: '#7a5434', boots: '#5a3a22', apron: '#4f8a3a', props: ['sack:R'] },
    v5: { hair: '#8a8a8a', style: 'short', eye: '#4a3020', top: '#2f4a8a', trim: '#f2f2ee', sleeve: '#2f4a8a', belt: '#7a4a2a', legs: '#e8e0cc', boots: '#6b4428', sailor: true, hat: 'cap', hatCol: '#2c3e6b', props: ['clipboard:R', 'spyglass:L'] },
    v6: { hair: '#bdb8b2', style: 'bun', eye: '#4a3020', closed: true, top: '#dcc6a8', sleeve: '#dcc6a8', belt: '#dcc6a8', skirt: '#8a6a9a', long: true, boots: '#6b4428', apron: '#f2eee6', props: [] },
    v7: { hair: '#ece8e2', style: 'short', eye: '#4a3020', top: '#8f2f2f', trim: '#c9a050', sleeve: '#8f2f2f', belt: '#5a3a22', legs: '#4a3a30', boots: '#5a3a22', skirt: '#8f2f2f', coat: true, beard: '#ece8e2', props: ['cane:L', 'bag'] }
  };

  /* ── 굽는 판: 도형을 차례로 얹어 한 덩어리 기하로 ── */
  function Baker() {
    const P = [], N = [], C = [], A = [], I = [];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color();
    /* 꼭짓점 합치기(이음매에서 빛이 갈리지 않게) */
    function weld(g) {
      g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, map = new Map(), pos = [], idx = [];
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;
        let j = map.get(k); if (j === undefined) { j = pos.length / 3; map.set(k, j); pos.push(x, y, z); } idx.push(j);
      }
      const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(idx); return o;
    }
    /* geo: 도형, paint: 색(문자) 또는 (p 자리, d 방향, c 색) => void, part: 부위,
       at: [x, y, z], rot: [rx, ry, rz], scl: [sx, sy, sz], shape: (p, d) => void 꼭짓점 빚기 */
    function add(geo, paint, part = 0, at = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1], shape) {
      const soft = /Sphere|Lathe/.test(geo.type), g = soft ? weld(geo) : geo, p = g.attributes.position, d = new THREE.Vector3();   /* 둥근 것만 이음매를 합친다(상자는 모서리를 살림) */
      const cl = new Float32Array(p.count * 3), base = typeof paint === 'string' ? col(paint) : null;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i); d.copy(v).normalize();
        if (shape) { shape(v, d); p.setXYZ(i, v.x, v.y, v.z); }
        if (base) c.copy(base); else { c.set('#ff00ff'); paint(v, d, c); }
        cl[i * 3] = c.r; cl[i * 3 + 1] = c.g; cl[i * 3 + 2] = c.b;
      }
      if (soft || shape) g.computeVertexNormals();
      m.compose(new THREE.Vector3(...at), q.setFromEuler(e.set(rot[0], rot[1], rot[2], 'YXZ')), new THREE.Vector3(...scl)); nm.getNormalMatrix(m);
      const n = g.attributes.normal, b = P.length / 3, w = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z);
        w.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(w.x, w.y, w.z);
        C.push(cl[i * 3], cl[i * 3 + 1], cl[i * 3 + 2]); A.push(part);
      }
      if (g.index) { const ix = g.index.array; for (let i = 0; i < ix.length; i++) I.push(b + ix[i]); } else for (let i = 0; i < p.count; i++) I.push(b + i);   /* 다면체는 번호표가 없다 */
    }
    function done(flip) {
      if (flip) { for (let i = 0; i < P.length; i += 3) { P[i] = -P[i]; N[i] = -N[i]; } for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } for (let i = 0; i < A.length; i++) A[i] = A[i] === 1 ? 2 : A[i] === 2 ? 1 : A[i] === 3 ? 4 : A[i] === 4 ? 3 : A[i]; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
      g.setAttribute('part', new THREE.Float32BufferAttribute(A, 1));
      g.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
      let top = 0; for (let i = 1; i < P.length; i += 3) top = Math.max(top, P[i]);
      return { g, top };
    }
    return { add, done };
  }

  const Sph = (r, w = 22, h = 16, ...more) => new THREE.SphereGeometry(r, w, h, ...more);
  const Cyl = (rt, rb, h, s = 14, open = false, t0 = 0, tl = TAU) => new THREE.CylinderGeometry(rt, rb, h, s, 1, open, t0, tl);
  const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  /* 돌림 도형: 윤곽 점 사이를 촘촘히 채워야 허리띠·단 같은 색 띠가 또렷하다 */
  const lathe = (pts, round) => {
    const v = pts.map(([x, y]) => new THREE.Vector2(x, y));
    let q = round ? new THREE.SplineCurve(v).getPoints(36) : v.flatMap((a, i) => i ? [1, 2, 3, 4].map(t => v[i - 1].clone().lerp(a, t / 4)) : [a]);
    q.forEach(p => { p.x = Math.max(0, p.x); });
    return new THREE.LatheGeometry(q, 22);
  };
  const hueShift = (hex, deg) => { if (!deg) return hex; const c = col(hex), h = {}; c.getHSL(h); if (h.s < .12) return hex; c.setHSL((h.h + deg / 360) % 1, h.s, h.l); return '#' + c.getHexString(); };

  /* ── 한 사람 빚기 ── */
  function person(k) {
    const B = Baker(), dark = (hex, t = .22) => { const c = col(hex); c.lerp(col('#1a1020'), t); return '#' + c.getHexString(); };
    const longWear = !!k.skirt, legs = !k.long;
    const HC = [0, 1.92, .02], HR = .6;                     /* 머리 가운데와 반지름 */

    /* 다리와 신발 */
    for (const sx of [-1, 1]) {
      const pt = sx < 0 ? 1 : 2, x = sx * .17;
      B.add(Cyl(.135, .12, .5), k.legs || k.skirt, pt, [x, .38, 0]);
      B.add(Sph(.16, 14, 10), k.boots, pt, [x, .1, .05], [0, 0, 0], [1, .75, 1.45]);
      B.add(Cyl(.145, .15, .22), k.boots, pt, [x, .2, 0]);
    }
    /* 몸통: 엉덩이가 조금 넓은 물방울. 허리띠·옷깃·조끼를 꼭짓점 색으로 */
    const top = k.top, trim = k.trim || dark(top, .3);
    B.add(lathe([[0, .5], [.33, .52], [.37, .66], [.36, .9], [.34, 1.12], [.27, 1.27], [.12, 1.34], [0, 1.35]], true), (p, d, c) => {
      const y = p.y, front = d.z > 0 ? sm(.2, .9, d.z) : 0;
      c.set(y < .66 ? (k.legs || k.skirt || top) : top);
      if (k.armor) { c.lerp(col('#ffffff'), .12 * sm(.8, 1.2, y) * front); if (Math.abs(p.x) < .045 && d.z > .3 && y > .7) c.set(trim); }
      if (k.vest && !(Math.abs(p.x) < .13 && d.z > .2)) c.set(k.vest);
      if (k.sailor && y > 1.08 && (d.z < -.2 || Math.abs(p.x) < .2 - (1.3 - y) * .5)) c.set(trim);
      if (k.trim && !k.armor && !k.sailor && Math.abs(p.x - .04) < .05 && d.z > .3 && y > .72) c.set(trim);
      if (y > .64 && y < .74) c.set(k.belt);
    }, 0, [0, 0, 0], [0, 0, 0], [1, 1, .8]);
    if (k.armor) for (const sx of [-1, 1]) B.add(Sph(.19, 16, 10), sx < 0 ? k.top : k.top, sx < 0 ? 3 : 4, [sx * .4, SHOULDER + .04, 0], [0, 0, sx * .5], [1.1, .75, 1]);
    if (k.armor) B.add(Box(.14, .08, .06), trim, 0, [0, .69, .3]);   /* 허리띠 고리 */
    /* 치마·긴 옷·외투 자락 */
    if (longWear) {
      const lo = k.long ? .04 : k.coat ? .28 : .3, wide = k.long ? .56 : .5;
      B.add(lathe([[0, lo], [wide, lo], [wide - .01, lo + .08], [.5, (lo + .6) / 2], [.42, .6], [.36, .74]]), (p, d, c) => { c.set(k.skirt); if (k.trim && p.y < lo + .07) c.set(trim); if (k.coat && Math.abs(p.x) < .06 && d.z > .5) c.set(dark(k.skirt, .35)); }, 0, [0, 0, 0], [0, 0, 0], [1, 1, .82]);
    }
    if (k.apron) B.add(Cyl(.43, .5, k.long ? .66 : .6, 14, true, -1, 2), k.apron, 0, [0, k.long ? .5 : .55, 0], [0, 0, 0], [1, 1, .82]), B.add(Cyl(.39, .4, .3, 12, true, -.7, 1.4), k.apron, 0, [0, 1.0, 0], [0, 0, 0], [1, 1, .82]);
    if (k.cape) B.add(Cyl(.38, .5, 1.0, 16, true, Math.PI - 1.25, 2.5), (p, d, c) => { c.set(k.cape); if (p.y > .44) c.lerp(col('#e3b24c'), 0); }, 0, [0, .78, -.02], [.06, 0, 0], [1, 1, .9]);
    if (k.sailor) B.add(Box(.2, .14, .04), '#c23a2f', 0, [0, 1.05, .3]);
    if (k.quiver) { B.add(Cyl(.1, .09, .62), '#7a4a2a', 0, [.12, 1.08, -.34], [-.3, 0, -.4]); for (const dx of [-.04, .04]) B.add(new THREE.ConeGeometry(.05, .14, 6), '#e8e2d0', 0, [.24 + dx, 1.4, -.43], [-.3, 0, -.4]); }
    if (k.bag) { B.add(Box(.3, .26, .14), '#8a5a34', 0, [.38, .78, .1], [0, .4, 0]); B.add(Cyl(.03, .03, .9), '#6b4428', 0, [.06, 1.05, .24], [0, 0, .8]); }

    /* 팔: 어깨에 매달려 흔들리고, 손에 든 소품도 같이 흔들린다 */
    const hands = {};
    for (const sx of [-1, 1]) {
      const pt = sx < 0 ? 3 : 4, ax = sx * .42, tilt = sx * .2;
      B.add(Cyl(.105, .095, .46), k.sleeve || top, pt, [ax + sx * .05, SHOULDER - .22, 0], [0, 0, tilt]);
      if (k.trim && (k.long || k.coat)) B.add(Cyl(.12, .12, .07), trim, pt, [ax + sx * .1, SHOULDER - .43, 0], [0, 0, tilt]);
      B.add(Sph(.115, 12, 10), k.armor ? '#8a8f99' : SKIN, pt, [ax + sx * .11, SHOULDER - .52, .02]);
      hands[sx < 0 ? 'R' : 'L'] = { pt, x: ax + sx * .11, y: SHOULDER - .52, z: .02, sx };
    }
    /* 목·머리 */
    B.add(Cyl(.1, .11, .14), SKIN, 0, [0, 1.36, 0]);
    B.add(Sph(HR, 30, 22), (p, d, c) => { c.set(SKIN); c.lerp(col('#f2a7a0'), .5 * Math.exp(-((Math.abs(d.x) - .48) ** 2 + (d.y + .3) ** 2) / .012) * sm(.3, .7, d.z)); }, 0, HC, [0, 0, 0], [1.04, .96, .98],
      (p, d) => { p.x *= 1 - .1 * sm(-.1, -.9, d.y); p.z *= 1 - .08 * sm(-.1, -.9, d.y); });
    for (const sx of [-1, 1]) B.add(Sph(.11, 10, 8), SKIN, 0, [HC[0] + sx * .6, HC[1] - .06, 0], [0, 0, 0], [.5, 1, .8]);   /* 귀 */
    const onHead = (dx, dy, dz, s = 1) => { const v = new THREE.Vector3(dx, dy, dz).normalize().multiplyScalar(HR * s); return [HC[0] + v.x * 1.04, HC[1] + v.y * .96, HC[2] + v.z * .98]; };
    /* 눈: 크고 동그랗게, 반짝이 하나. 감은 눈은 가는 초승달 */
    for (const sx of [-1, 1]) {
      const at = onHead(sx * .36, -.04, .92, .97);
      if (k.closed) { B.add(new THREE.TorusGeometry(.075, .018, 6, 10, Math.PI), '#3a2418', 0, [at[0], at[1] - .02, at[2] + .03], [0, sx * .3, 0]); continue; }
      B.add(Sph(.12, 14, 12), (p, d, c) => { c.set('#24161a'); c.lerp(col(k.eye), sm(.1, -.7, d.y) * .9); }, 0, at, [0, sx * .32, 0], [.82, 1.22, .5]);
      B.add(Sph(.038, 8, 6), '#ffffff', 0, [at[0] - .03, at[1] + .06, at[2] + .055]);
      B.add(Box(.14, .025, .02), dark(k.hair, .2), 0, [at[0] + sx * .01, at[1] + .19, at[2] - .03], [0, sx * .32, sx * -.12]);   /* 눈썹 */
    }
    { const at = onHead(0, -.42, .9, 1); B.add(Sph(.035, 8, 6), '#c0564e', 0, at, [0, 0, 0], [1.3, .7, .6]); }        /* 입 */
    { const at = onHead(0, -.2, 1, 1); B.add(Sph(.035, 8, 6), '#ecb898', 0, at); }                                     /* 코 */

    /* 머리카락: 머리보다 조금 큰 껍질. 얼굴 자리는 머리 속으로 밀어 넣는다 */
    if (k.style !== 'bald') {
      const st = k.style, back = { short: -.42, spiky: -.42, pony: -.4, bob: -.72, long: -.6, bun: -.4 }[st], side = { short: -.05, spiky: -.05, pony: -.05, bob: -.55, long: -.4, bun: -.1 }[st];
      B.add(Sph(HR * 1.07, 30, 22), (p, d, c) => { c.set(k.hair); c.lerp(col('#1a1020'), .25 * sm(.2, -.6, d.y)); c.lerp(col('#ffffff'), .12 * sm(.5, .95, d.y)); }, 0, HC, [0, 0, 0], [1.05, .97, 1],
        (p, d) => {
          const ang = Math.atan2(d.x, d.z), fringe = .38 + .07 * Math.cos(ang * 9);   /* 앞머리 끝은 들쭉날쭉 */
          const lim = d.z > .35 ? fringe : d.z > -.2 ? side + (fringe - side) * sm(-.2, .35, d.z) : back + (side - back) * sm(-.6, -.2, d.z);
          if (d.y < lim) p.multiplyScalar(.82);
          if (st === 'bob' || st === 'long') p.x *= 1 + .08 * sm(.2, -.5, d.y);
        });
      if (st === 'spiky') for (let i = 0; i < 7; i++) { const a = -1.1 + i * .37, at = onHead(Math.sin(a) * .9, .62, Math.cos(a) * .5 + .2, 1.02); B.add(new THREE.ConeGeometry(.13, .34, 6), k.hair, 0, at, [Math.cos(a) * .7, 0, -Math.sin(a) * .8]); }
      if (st === 'spiky') for (const sx of [-1, 1]) B.add(new THREE.ConeGeometry(.12, .36, 6), k.hair, 0, onHead(sx * .9, .1, -.3, 1.02), [0, 0, -sx * 1.9]);
      if (st === 'pony') { B.add(Sph(.2, 14, 12), k.hair, 0, [0, 1.62, -.66], [-.35, 0, 0], [.9, 2.3, .9]); B.add(Cyl(.1, .1, .08), '#f2efe7', 0, [0, 1.98, -.62], [1.2, 0, 0]); }
      if (st === 'long') B.add(Sph(.5, 18, 14), (p, d, c) => { c.set(k.hair); c.lerp(col('#1a1020'), .2 * sm(.3, -.8, d.y)); }, 0, [0, 1.5, -.2], [.12, 0, 0], [1.12, 1.35, .62]);
      if (st === 'bun') B.add(Sph(.22, 14, 10), k.hair, 0, [0, 2.38, -.3]);
    }
    if (k.beard) B.add(Sph(.42, 18, 14), (p, d, c) => { c.set(k.beard); c.lerp(col('#7a5020'), .2 * sm(.4, -.4, d.y)); }, 0, [0, 1.62, .22], [0, 0, 0], [1.05, 1.15, .75],
      (p, d) => { if (d.y > .45) p.y = .45 * .42; });
    if (k.beard || k.mustache) for (const sx of [-1, 1]) B.add(Sph(.1, 10, 8), k.beard || k.mustache, 0, onHead(sx * .16, -.3, 1, 1.03), [0, 0, sx * -.5], [1.5, .6, .7]);

    /* 모자 */
    const H = k.hatCol;
    if (k.hat === 'viking') {
      B.add(Sph(HR * 1.13, 26, 14, 0, TAU, 0, Math.PI * .42), (p, d, c) => { c.set('#b9c0c9'); if (Math.abs(p.x) < .06) c.set('#8f97a3'); }, 0, [HC[0], HC[1] + .03, HC[2]]);
      B.add(new THREE.TorusGeometry(HR * 1.13 * Math.sin(Math.PI * .42), .065, 8, 28), '#8a5a36', 0, [HC[0], HC[1] + .03 + HR * 1.13 * Math.cos(Math.PI * .42), HC[2]], [Math.PI / 2, 0, 0]);
      B.add(Box(.07, .2, .05), '#8f97a3', 0, onHead(0, .3, 1, 1.12));
      for (const sx of [-1, 1]) {
        B.add(new THREE.ConeGeometry(.12, .55, 10), '#efe6cf', 0, [sx * .78, HC[1] + .42, 0], [0, 0, -sx * .75]);
        B.add(Cyl(.13, .13, .08), '#8a5a36', 0, [sx * .62, HC[1] + .24, 0], [0, 0, -sx * .9]);
      }
    } else if (k.hat === 'witch') {
      B.add(Cyl(.86, .86, .05, 28), H, 0, [0, HC[1] + .46, 0], [-.08, 0, .05]);
      B.add(Cyl(.12, .58, 1.15, 20), (p, d, c) => { c.set(H); if (p.y < -.38 && p.y > -.54) c.set('#e3b24c'); }, 0, [0, HC[1] + 1.04, -.05], [-.08, 0, .05], [1, 1, 1],
        (p) => { const t = (p.y + .575) / 1.15; p.z -= .35 * t * t; p.x += .15 * t * t * t; });
    } else if (k.hat === 'beret') {
      B.add(Sph(.66, 24, 14), H, 0, [.06, HC[1] + .42, -.02], [0, 0, -.2], [1.12, .42, 1.08]);
      B.add(Cyl(.04, .04, .1), dark(H, .3), 0, [.02, HC[1] + .7, 0]);
    } else if (k.hat === 'cap') {
      B.add(Cyl(.7, .62, .26, 24), H, 0, [0, HC[1] + .46, -.02], [-.05, 0, 0], [1, 1, 1]);
      B.add(Cyl(.9, .9, .04, 18, false, -1.1, 2.2), '#1a2440', 0, [0, HC[1] + .32, 0], [.12, 0, 0]);
      B.add(Cyl(.63, .63, .07, 24), '#f2f2ee', 0, [0, HC[1] + .36, -.02]);
    } else if (k.hat === 'bandana' || k.hat === 'scarf') {
      B.add(Sph(HR * 1.12, 28, 16, 0, TAU, 0, Math.PI * .45), H, 0, [HC[0], HC[1] + .02, HC[2] - .01], [-.2, 0, 0]);
      const kx = k.hat === 'scarf' ? .55 : 0, kz = k.hat === 'scarf' ? -.2 : -.62;
      B.add(Sph(.12, 10, 8), H, 0, [kx, HC[1] + .12, kz]); B.add(Sph(.1, 10, 8), H, 0, [kx + .08, HC[1] - .12, kz - .04], [0, 0, .5], [.8, 1.6, .5]);
    }

    /* 손에 든 것·찬 것 */
    for (const s of k.props) {
      const [what, side] = s.split(':'), h = hands[side || 'R'] || hands.R, at = (dx, dy, dz) => [h.x + dx, h.y + dy, h.z + dz];
      const P = (geo, c, d, rot = [0, 0, 0], scl) => B.add(geo, c, h.pt, at(...d), rot, scl);
      if (what === 'sword') { P(Box(.1, .8, .04), '#e8edf2', [0, .5, .06]); P(Box(.34, .06, .1), '#e3b24c', [0, .09, .06]); P(Cyl(.035, .035, .2), '#6b4428', [0, -.04, .06]); P(Sph(.05, 8, 6), '#e3b24c', [0, -.16, .06]); }
      else if (what === 'shield') { P(Cyl(.31, .31, .06, 24), '#2f5fb8', [.06, .05, .14], [Math.PI / 2, 0, 0]); P(new THREE.TorusGeometry(.32, .045, 6, 24), '#e3b24c', [.06, .05, .16]); P(Sph(.08, 10, 8), '#e3b24c', [.06, .05, .18], [0, 0, 0], [1, 1, .6]); P(Box(.05, .4, .02), '#e3b24c', [.06, .05, .175]); }
      else if (what === 'axe') { P(Cyl(.04, .04, 1.15), '#7a4a2a', [0, .3, .06]); P(Box(.36, .3, .05), (p, d, c) => c.set(p.x > .12 || p.x < -.12 ? '#e8edf2' : '#9aa2ad'), [0, .78, .06]); }
      else if (what === 'staff') { P(Cyl(.04, .045, 1.7), '#7a4a2a', [0, .45, .06]); P(new THREE.OctahedronGeometry(.17), '#7fdcf2', [0, 1.38, .06], [0, .5, 0], [1, 1.4, 1]); P(new THREE.TorusGeometry(.12, .03, 6, 14), '#e3b24c', [0, 1.22, .06], [Math.PI / 2, 0, 0]); }
      else if (what === 'bow') { P(new THREE.TorusGeometry(.55, .04, 6, 20, Math.PI * .8), '#8a5a32', [-.05, .1, .1], [0, Math.PI / 2, Math.PI / 2 + Math.PI * .1]); P(Cyl(.008, .008, 1.05), '#f2efe7', [-.05, .1, .02]); }
      else if (what === 'hammer') { P(Cyl(.035, .035, .55), '#a06a3c', [0, .12, .06]); P(Box(.32, .14, .14), '#77726a', [0, .4, .06]); }
      else if (what === 'clipboard') { P(Box(.32, .4, .03), '#8a5a34', [0, .1, .16], [-.3, 0, 0]); P(Box(.26, .3, .035), '#f4f1e8', [0, .08, .17], [-.3, 0, 0]); }
      else if (what === 'flask') { P(Sph(.11, 10, 8), '#5fc45a', [0, .02, .12]); P(Cyl(.035, .035, .12), '#e8f4f0', [0, .14, .12]); }
      else if (what === 'sack') { P(Sph(.22, 12, 10), '#a07a4a', [0, -.05, .12], [0, 0, 0], [1, 1.15, 1]); P(Cyl(.06, .1, .1), '#8a6438', [0, .2, .12]); }
      else if (what === 'dice') for (const [dx, dy] of [[0, .14], [.14, .22], [-.1, .28]]) P(Box(.11, .11, .11), '#f8f6f0', [dx, dy, .12], [.5, .6, 0]);
      else if (what === 'spyglass') { P(Cyl(.05, .07, .5), '#c9a050', [0, -.05, .12], [.4, 0, 0]); }
      else if (what === 'cane') { P(Cyl(.035, .035, .78), '#6b4428', [.02, -.38, .08]); P(Sph(.06, 8, 6), '#6b4428', [.02, .02, .08]); }
      else if (what === 'katana') { B.add(Box(.07, 1.05, .07), '#2a2030', 0, [-.3, .78, .24], [.2, 0, -1.15]); B.add(Box(.06, .3, .07), '#b8433a', 0, [.25, 1.0, .3], [.2, 0, -1.15]); B.add(Box(.16, .05, .1), '#e3b24c', 0, [.08, .9, .28], [.2, 0, -1.15]); }
      else if (what === 'lute') { B.add(Sph(.28, 16, 12), (p, d, c) => { c.set('#c98a3e'); if (Math.hypot(p.x, p.y) < .07 && d.z > .5) c.set('#4a2a1a'); }, 0, [-.06, .82, .36], [0, 0, .7], [1, 1.25, .45]); B.add(Box(.08, .55, .05), '#7a4a2a', 0, [.22, 1.1, .38], [0, 0, .7]); }
    }
    return B;
  }

  const cache = new Map();
  /* spec: { chibi: 'hero' | 'v3', hue, flip } */
  function geometry(spec) {
    const key = `c|${spec.chibi}|${spec.hue || 0}|${spec.flip ? 1 : 0}`;
    if (cache.has(key)) return cache.get(key);
    let k = JOB[spec.chibi] || FOLK[spec.chibi]; if (!k) return null;
    if (spec.hue) { k = { ...k }; for (const f of ['top', 'sleeve', 'vest', 'skirt', 'legs', 'apron', 'hatCol', 'trim']) if (k[f]) k[f] = hueShift(k[f], spec.hue); }
    const { g, top } = person(k).done(spec.flip);
    g.userData = { keep: true, chibi: true, hip: HIP, shoulder: SHOULDER, h: top, w: 1.2, legLen: HIP, legs: !k.long };
    cache.set(key, g); return g;
  }
  return { geometry, has: id => !!(JOB[id] || FOLK[id]) };
}

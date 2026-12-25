/* 방 가운데의 만지는 체험물 열 가지
   goals: 미션 셋 / btns(s): 단추 / press(s, k, api) / tap(s, x, y, api) / tick(s, dt, api) / draw(P, s, t)
   api.done(i) 미션 마침, api.say(말), tale(i): 이야기 그림에 쓸 장면
   그림판은 240 × 140 점, 글자는 P.txt 로 (또렷하게 따로 찍는다) */
(() => {
  const { dk, lt, hash, FOL } = ISO, R = Math.random, TAU = Math.PI * 2;
  const INK = '#2f2b2a', CR = '#fbf3df', PAPER = '#f4ead2', RED = '#d65442', TEAL = '#4e7f86', MINT = '#8cc3a9', GOLD = '#e8b84a', OL = '#a7a04f', WOOD = '#a87650', GREY = '#b3a892', GREEN = '#5f7d4c';
  const paper = (P, c = PAPER) => { P.r(0, 0, 240, 140, c); P.r(0, 0, 240, 1, lt(c, .5)); for (let i = 0; i < 40; i++) P.p(hash(i, 1, 2) * 240, hash(i, 2, 2) * 140, dk(c, .06)); };
  const line = (P, a, b, c, t = 3) => { P.line(a[0], a[1], b[0], b[1], INK, t + 2); P.line(a[0], a[1], b[0], b[1], c, t); };
  const bar = (P, x, y, w, h, c) => { if (h <= 0) return; P.r(x - 1, y - h - 1, w + 2, h + 1, INK).r(x, y - h, w, h, c).r(x, y - h, w, 1, lt(c, .35)).r(x + w - 2, y - h, 2, h, dk(c, .16)); };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(TAU * R());
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const T = {};

  /* ── 1. 밀어 보는 틀 ── */
  const poly = n => Array.from({ length: n }, (_, i) => { const a = Math.PI / 2 + Math.PI / n + i * TAU / n; return [120 + Math.cos(a) * 45, 72 + Math.sin(a) * 45]; });
  const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const rods = s => [...s.home.map((_, i) => [i, (i + 1) % s.n]), ...s.extra];
  function rigid(s) {   /* 강성 행렬의 계수가 2n − 3 이면 단단하다 */
    const M = rods(s).map(([a, b]) => { const r = Array(s.n * 2).fill(0), dx = s.home[a][0] - s.home[b][0], dy = s.home[a][1] - s.home[b][1]; r[a * 2] = dx; r[a * 2 + 1] = dy; r[b * 2] = -dx; r[b * 2 + 1] = -dy; return r; }); let rank = 0;
    for (let c = 0; c < s.n * 2 && rank < M.length; c++) { let p = rank; for (let i = rank; i < M.length; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i; if (Math.abs(M[p][c]) < 1e-6) continue; [M[p], M[rank]] = [M[rank], M[p]]; for (let i = rank + 1; i < M.length; i++) { const k = M[i][c] / M[rank][c]; for (let j = c; j < s.n * 2; j++) M[i][j] -= k * M[rank][j]; } rank++; }
    return rank >= 2 * s.n - 3;
  }
  const frame = n => ({ n, home: poly(n), pt: poly(n), extra: [], sel: -1, push: 0, back: 0, shake: 0 });
  T.truss = {
    name: '밀어 보는 틀', goals: ['네모 틀을 밀어서 찌그러뜨리기', '네모 틀에 막대 1개를 더해 버티게 만들기', '오각형 틀을 막대 2개로 버티게 만들기'],
    intro: '빨간 관절 두 개를 차례로 누르면 막대가 이어져. 먼저 네모 틀을 그냥 밀어 볼래?', init: () => frame(4),
    btns: s => [{ k: '3', label: '세모', on: s.n === 3 }, { k: '4', label: '네모', on: s.n === 4 }, { k: '5', label: '오각형', on: s.n === 5 }, { k: 'push', label: '밀기!', main: true, off: s.push > 0 || s.back > 0 }, { k: 'clear', label: '막대 빼기', off: !s.extra.length }],
    press(s, k, api) { if (k === 'push') { s.push = 1.3; s.rig = rigid(s); s.sel = -1; } else if (k === 'clear') { s.extra = []; s.pt = poly(s.n); } else { Object.assign(s, frame(+k)); api.say(k === '3' ? '세모구나. 막대를 더하지 않고 밀어 봐.' : k === '4' ? '네모야. 어디를 이으면 버틸까?' : '오각형이네. 막대를 가장 적게 써서 버티게 해 봐.'); } },
    tap(s, x, y, api) {
      if (s.push > 0 || s.back > 0) return; let b = -1, d = 14; s.home.forEach((p, i) => { const k = len(p, [x, y]); if (k < d) { d = k; b = i; } }); if (b < 0) { s.sel = -1; return; }
      if (s.sel < 0 || s.sel === b) { s.sel = s.sel === b ? -1 : b; return; } const a = Math.min(s.sel, b), c = Math.max(s.sel, b); s.sel = -1; if (c - a === 1 || c - a === s.n - 1) { api.say('거긴 이미 막대가 있어. 건너편 관절을 골라 봐.'); return; }
      const i = s.extra.findIndex(e => e[0] === a && e[1] === c); if (i >= 0) s.extra.splice(i, 1); else { s.extra.push([a, c]); api.pop?.(); }
    },
    tick(s, dt, api) {
      if (s.push > 0) { s.push -= dt; if (s.rig) { s.shake = Math.sin(s.push * 40) * 1.4 * Math.max(0, s.push); s.pt = s.home.map(p => [p[0] + (p[1] < 100 ? s.shake * (110 - p[1]) / 90 : 0), p[1]]); }
          else { const low = Math.max(...s.home.map(p => p[1])); for (let it = 0; it < 3; it++) { s.pt.forEach((p, i) => { if (s.home[i][1] < low - 2) { p[0] += dt * 26 * (110 - s.home[i][1]) / 60; p[1] += dt * 5; } }); for (let q = 0; q < 30; q++) for (const [a, b] of rods(s)) { const A = s.pt[a], B = s.pt[b], L = len(s.home[a], s.home[b]), d = len(A, B) || 1, k = (d - L) / d, fa = s.home[a][1] > low - 2, fb = s.home[b][1] > low - 2, wa = fa ? 0 : fb ? 1 : .5, wb = fb ? 0 : fa ? 1 : .5; const dx = (B[0] - A[0]) * k, dy = (B[1] - A[1]) * k; A[0] += dx * wa; A[1] += dy * wa; B[0] -= dx * wb; B[1] -= dy * wb; } for (const p of s.pt) p[1] = Math.min(p[1], low); } }
          if (s.push <= 0) { s.back = 1.6; const e = s.extra.length; if (!s.rig) { if (s.n === 4) { api.done(0); api.say('스르르… 막대 길이는 그대로인데 모양이 무너졌어! 관절 두 개를 이어서 막대를 더해 봐.'); } else api.say(s.n === 5 && e === 1 ? '아직 흔들려. 네모가 남아 있어서 그래.' : '찌그러졌어! 어디가 네모로 남아 있을까?'); }
            else if (s.n === 3) api.say('꿈쩍도 안 해! 세 변의 길이가 정해지면 세모는 모양이 하나뿐이거든.'); else if (s.n === 4) { if (e === 1) { api.done(1); api.say('막대 하나로 네모가 세모 두 개가 됐어. 이제 버틴다!'); } else api.say('버티긴 하는데, 막대를 하나 덜 써도 되지 않을까?'); } else if (e === 2) { api.done(2); api.say('막대 두 개로 세모 세 개! 규칙이 보이지?'); } else api.say('버틴다! 그런데 막대를 더 아낄 수 있어. 두 개로 해 봐.'); }
        return true; }
      if (s.back > 0) { s.back -= dt; if (s.back < .6) s.pt.forEach((p, i) => { p[0] += (s.home[i][0] - p[0]) * Math.min(1, dt * 9); p[1] += (s.home[i][1] - p[1]) * Math.min(1, dt * 9); }); if (s.back <= 0) s.pt = poly(s.n); return true; }
    },
    draw(P, s, t) {
      P.r(0, 0, 240, 140, '#3f5145'); for (let i = 0; i < 240; i += 12) P.r(i, 0, 1, 140, '#4a5d50'); for (let i = 4; i < 140; i += 12) P.r(0, i, 240, 1, '#4a5d50'); const g = Math.max(...s.home.map(p => p[1])); P.r(20, g + 5, 200, 3, WOOD).r(20, g + 8, 200, 1, INK);
      for (const [a, b] of s.extra) line(P, s.pt[a], s.pt[b], MINT, 3); for (let i = 0; i < s.n; i++) line(P, s.pt[i], s.pt[(i + 1) % s.n], '#e2bf8a', 4);
      s.pt.forEach((p, i) => { if (i === s.sel) P.ell(p[0], p[1], 8 + Math.sin(t * 6), 8 + Math.sin(t * 6), GOLD); P.ell(p[0], p[1], 5, 5, INK).ell(p[0], p[1], 4, 4, RED).p(p[0] - 1, p[1] - 2, '#f5b5a4'); });
      if (s.push > 0) { const x = 40 + (1.3 - s.push) * 14; P.r(x, 36, 22, 10, INK).r(x + 1, 37, 20, 8, '#f0d2a8').r(x + 16, 34, 7, 14, INK).r(x + 17, 35, 5, 12, '#f0d2a8'); }
      P.txt(120, 14, `막대 ${s.n}개${s.extra.length ? ' + ' + s.extra.length + '개' : ''}`, CR, 9, 'center');
    },
    tale: i => { const s = frame(i === 2 ? 3 : 4); if (i === 1) s.pt = s.home.map(p => p[1] < 90 ? [p[0] + 34, p[1] + 10] : p); return s; }
  };

  /* ── 2. 원판 옮기기 ── */
  const tower = n => ({ n, pegs: [Array.from({ length: n }, (_, i) => n - i), [], []], sel: -1, moves: 0, best: 2 ** n - 1, fin: 0, fly: null });
  const DC = [RED, GOLD, MINT, TEAL, OL];
  T.temple = {
    name: '원판 옮기기', goals: ['원판 2장을 3번 만에 옮기기', '원판 3장을 7번 만에 옮기기', '원판 4장을 15번 만에 옮기기'], intro: '막대를 누르면 맨 위 원판을 들고, 다른 막대를 누르면 내려놔. 오른쪽 끝으로 모두 옮겨 봐.', init: () => tower(2),
    btns: s => [2, 3, 4].map(n => ({ k: String(n), label: n + '장', on: s.n === n })).concat([{ k: 'hint', label: '한 수 도움', off: s.fin > 0 }, { k: 're', label: '처음부터', off: !s.moves }]),
    move(s, a, b, api) { const d = s.pegs[a][s.pegs[a].length - 1], top = s.pegs[b][s.pegs[b].length - 1]; if (!d) return; if (top && top < d) { api.say('큰 원판은 작은 원판 위에 못 올려.'); api.no?.(); return; } s.pegs[a].pop(); s.pegs[b].push(d); s.moves++; api.pop?.();
      if (s.pegs[2].length === s.n) { s.fin = 1; if (s.moves === s.best) { api.done(s.n - 2); api.say(s.n === 2 ? '3번! 가장 적은 횟수야. 이제 3장으로 해 볼까?' : s.n === 3 ? '7번! 3, 7… 다음은 몇일까? 4장으로 확인해 봐.' : '15번! 3, 7, 15… 한 장 늘 때마다 어떻게 변하는지 보이지?'); } else api.say(`${s.moves}번 만에 옮겼어. 더 적게도 할 수 있어! 처음부터 다시 해 봐.`); } },
    press(s, k, api) { if (k === 're') Object.assign(s, tower(s.n)); else if (k === 'hint') { s.sel = -1; const at = d => s.pegs.findIndex(p => p.includes(d)); let to = 2, mv = null; for (let d = s.n; d > 0; d--) { const f = at(d); if (f !== to) { mv = [f, to]; to = 3 - f - to; } } if (mv) T.temple.move(s, mv[0], mv[1], api); } else { Object.assign(s, tower(+k)); api.say(`원판 ${k}장. 가장 적은 횟수로 옮겨 봐.`); } },
    tap(s, x, y, api) { if (s.fin) return; const p = Math.max(0, Math.min(2, Math.floor(x / 80))); if (s.sel < 0) { if (s.pegs[p].length) s.sel = p; } else { const a = s.sel; s.sel = -1; if (a !== p) T.temple.move(s, a, p, api); } },
    draw(P, s, t) { paper(P, '#e4d6b3'); P.r(0, 112, 240, 28, '#cdbb95').r(0, 112, 240, 1, '#ece0c2'); P.r(1, 108, 238, 8, INK).r(2, 109, 236, 6, '#a87650').r(2, 109, 236, 1, '#c9a27a');
      s.pegs.forEach((pg, i) => { const x = 40 + i * 80; if (s.sel === i) P.r(x - 34, 30, 69, 78, 'rgba(232,184,74,.25)'); P.r(x - 2, 38, 5, 71, INK).r(x - 1, 39, 3, 70, WOOD); pg.forEach((d, j) => { const up = s.sel === i && j === pg.length - 1, w = 14 + d * 12, y = up ? 24 + Math.sin(t * 5) * 1.5 : 97 - j * 12, c = DC[d - 1]; P.r(x - w / 2 - 1, y - 1, w + 2, 12, INK).r(x - w / 2, y, w, 10, c).r(x - w / 2, y, w, 2, lt(c, .35)).r(x - w / 2, y + 8, w, 2, dk(c, .2)); }); });
      P.txt(200, 133, '여기로', '#8a5f45', 8, 'center').txt(120, 14, `옮긴 횟수 ${s.moves}번`, INK, 10, 'center'); if (s.fin) P.txt(120, 27, s.moves === s.best ? '가장 적은 횟수!' : `더 적게 할 수 있어요`, s.moves === s.best ? GREEN : RED, 9, 'center'); },
    tale: i => { const s = tower(5); if (i === 1) { s.pegs = [[5, 4, 3], [1], [2]]; s.moves = 2; } if (i === 2) { s.pegs = [[], [], [5, 4, 3, 2, 1]]; s.moves = 31; } return s; }
  };

  /* ── 3. 화살표 막기 ── */
  const face = (P, x, y, ill, k = 0) => { P.ell(x, y, 5, 5, INK).ell(x, y, 4, 4, ill ? '#e98a78' : '#f0d2a8').r(x - 2, y - 1, 1, 1, INK).r(x + 2, y - 1, 1, 1, INK); if (ill) P.r(x - 1, y + 2, 3, 1, INK).p(x - 3, y + 1, RED).p(x + 3, y - 3, RED); else P.p(x - 1, y + 1, INK).r(x, y + 2, 1, 1, INK).p(x + 1, y + 1, INK); };
  const town = b => ({ b, days: [10], run: 0 });
  T.clinic = {
    name: '화살표 막기', goals: ['하나도 막지 않고 3일 지켜보기', '환자가 늘지도 줄지도 않게 만들기', '가장 적게 막아서 환자가 줄어들게 만들기'], intro: '앓는 사람 한 명이 다음 날 두 명에게 옮겨. 열 명이면 화살표가 20개지. 먼저 막지 말고 사흘을 지켜봐.', init: () => town(0),
    btns: s => [{ k: '-5', label: '−5' , off: s.run > 0 || s.b < 1 }, { k: '-', label: '−1', off: s.run > 0 || s.b < 1 }, { k: '+', label: '＋1', off: s.run > 0 || s.b > 19 }, { k: '+5', label: '＋5', off: s.run > 0 || s.b > 19 }, { k: 'go', label: '사흘 지내 보기', main: true, off: s.run > 0 }],
    press(s, k) { if (k === 'go') { s.days = [10]; s.run = 2.1; s.next = 0; } else { s.b = Math.max(0, Math.min(20, s.b + { '-5': -5, '-': -1, '+': 1, '+5': 5 }[k])); s.days = [10]; } },
    tick(s, dt, api) { if (s.run <= 0) return; s.run -= dt; if (s.days.length < 4 && s.run < 2.1 - s.days.length * .6) { s.days.push(Math.round(s.days[s.days.length - 1] * 2 * (20 - s.b) / 20)); api.pop?.(); } if (s.run <= 0) { const e = s.days[3]; if (s.b === 0) { api.done(0); api.say('10, 20, 40, 80! 날마다 두 배야. 화살표를 막아서 환자가 그대로이게 해 볼래?'); } else if (e > 10) api.say(`${s.b}개를 막았는데도 늘어나네. 조금 더 막아 보자.`); else if (e === 10) { api.done(1); api.say('딱 절반을 막으니 그대로야. 줄어들려면 몇 개를 막아야 할까? 가장 적게!'); } else if (s.b === 11) { api.done(2); api.say('절반보다 하나만 더 막아도 줄기 시작해! 한 사람이 옮기는 수가 1보다 작아지는 순간이지.'); } else api.say('줄었다! 그런데 더 적게 막아도 줄어들지 않을까?'); } return true; },
    draw(P, s, t) { paper(P, '#e3eedd'); for (let i = 0; i < 10; i++) { const x = 16 + i * 11.4, y = 26; face(P, x, y, true); for (const k of [0, 1]) { const n = i * 2 + k, off = n < s.b, x1 = x + (k ? 3 : -3); P.line(x, 34, x1, 50, off ? '#c9c4ae' : INK).r(x1 - 1, 49, 3, 1, off ? '#c9c4ae' : INK).p(x1, 51, off ? '#c9c4ae' : INK); if (off) P.line(x1 - 2, 40, x1 + 2, 44, RED).line(x1 + 2, 40, x1 - 2, 44, RED); else face(P, x1, 58 + k * 12, true); } }
      P.txt(66, 13, '옮길 기회 20개', INK, 9, 'center').txt(66, 95, `${s.b}개 막음`, s.b ? RED : INK, 13, 'center').txt(66, 111, `막은 비율 ${s.b * 5}%`, '#6b5a4c', 9, 'center'); P.r(133, 6, 1, 128, '#c5d3bd'); P.r(146, 118, 84, 1, INK);
      s.days.forEach((d, i) => { const h = Math.min(92, d * 1.1); bar(P, 150 + i * 20, 118, 14, h, i ? (d > 10 ? RED : d === 10 ? GOLD : MINT) : GREY); P.txt(157 + i * 20, 114 - h, String(d), INK, 9, 'center'); }); for (let i = 0; i < 4; i++) P.txt(157 + i * 20, 130, i ? i + '일' : '오늘', '#6b5a4c', 7, 'center'); },
    tale: i => i === 0 ? town(0) : i === 1 ? { b: 0, days: [10, 20, 40, 80], run: 0 } : { b: 11, days: [10], run: 0 }
  };

  /* ── 4. 수상한 주사위 ── */
  const PIP = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const die = (P, x, y, n, s = 11, c = '#ffffff') => { P.r(x - 1, y, s + 2, s, INK).r(x, y - 1, s, s + 2, INK).r(x, y, s, s, c).r(x, y + s - 2, s, 2, dk(c, .14)); const m = s >> 1, g = Math.max(2, Math.round(s * .28)); for (const [a, b] of PIP[n]) P.r(x + m + a * g, y + m + b * g, s > 12 ? 2 : 1, s > 12 ? 2 : 1, n === 1 ? RED : INK); };
  const stall = () => ({ bad: R() * 3 | 0, on: 0, c: [0, 1, 2].map(() => Array(6).fill(0)), last: [1, 1, 1], roll: 0, out: -1 }), sum = a => a.reduce((x, y) => x + y, 0);
  T.market = {
    name: '수상한 주사위 찾기', goals: ['주사위를 10번 던져 보기', '세 주사위를 모두 100번 넘게 던지기', '수상한 주사위를 근거로 가려내기'], intro: '가·나·다 상자를 눌러 주사위를 고르고 던져 봐. 셋 중 하나는 6이 유난히 잘 나와.', init: stall,
    btns: s => { const all = s.c.every(c => sum(c) >= 100); return [10, 100, 1000].map(n => ({ k: String(n), label: n + '번', main: n === 100 && !all, off: s.roll > 0 || s.out >= 0 })).concat([0, 1, 2].map(i => ({ k: 'x' + i, label: `${'가나다'[i]}가 수상해!`, off: !all || s.out >= 0, main: all }))); },
    press(s, k, api) { if (k[0] === 'x') { const i = +k[1]; if (i === s.bad) { s.out = i; const c = s.c[i], p = pct(c[5], sum(c)); api.done(2); api.say(`맞아! 6이 ${p}%나 나왔어. 공정하면 약 17%인데 말이야. 많이 던졌으니 자신 있게 말할 수 있지.`); } else { api.no?.(); Object.assign(s, stall()); api.say('이런, 억울한 상인이었어! 주사위를 다시 섞었으니 처음부터 던져 보자. 1000번이면 더 또렷해.'); } return; }
      const c = s.c[s.on], n = +k; for (let i = 0; i < n; i++) { const v = s.on === s.bad && R() < .13 ? 5 : R() * 6 | 0; c[v]++; s.last[s.on] = v + 1; } s.roll = .5; api.pop?.(); const N = sum(c); if (N >= 10) api.done(0);
      if (s.c.every(q => sum(q) >= 100)) { if (!api.has(1)) api.say('셋 다 충분히 던졌어. 6의 막대가 빨간 점선보다 훌쩍 높은 주사위는?'); api.done(1); } else api.say(N < 30 ? '열 번쯤으로는 들쭉날쭉해. 우연인지 속임수인지 아직 몰라.' : '많이 던지니 막대가 고르게 맞춰지네. 다른 주사위도 던져 봐.'); },
    tap(s, x, y) { if (s.roll > 0) return; s.on = Math.max(0, Math.min(2, Math.floor(x / 80))); }, tick(s, dt) { if (s.roll > 0) { s.roll -= dt; return true; } },
    draw(P, s, t) { P.r(0, 0, 240, 140, '#45694e'); for (let i = 0; i < 3; i++) { const x = i * 80, c = s.c[i], N = sum(c), on = s.on === i; P.r(x + 4, 4, 72, 132, on ? GOLD : '#35523d').r(x + 5, 5, 70, 130, s.out === i ? '#f0c9bd' : on ? CR : '#d5cfb4'); die(P, x + 10, 10, s.roll > 0 && on ? 1 + (t * 20 | 0) % 6 : s.last[i], 15); P.txt(x + 32, 21, '가나다'[i], INK, 12).txt(x + 71, 20, N + '번', '#6b5a4c', 6.5, 'right');
        const m = Math.max(N / 6 * 2.1, 1); for (let k = 0; k < 6; k++) { bar(P, x + 10 + k * 11, 120, 8, Math.min(82, c[k] / m * 82), k === 5 ? RED : TEAL); P.txt(x + 14 + k * 11, 131, String(k + 1), INK, 7, 'center'); } if (N) for (let q = 8; q < 72; q += 4) P.r(x + q, 120 - 82 / 2.1, 2, 1, '#c0392b'); } if (s.out >= 0) P.txt(s.out * 80 + 40, 44, '찾았다!', RED, 10, 'center'); },
    tale: i => { const s = stall(); s.bad = 1; if (i > 0) { s.c = i === 1 ? [[1, 0, 1, 0, 1, 0], [0, 1, 0, 0, 0, 2], [0, 1, 0, 1, 1, 0]] : [[17, 15, 18, 16, 17, 17], [14, 15, 13, 15, 14, 29], [16, 18, 16, 17, 16, 17]]; s.last = [3, 6, 5]; s.on = 1; } return s; }
  };

  /* ── 5. 콩 뿌리기 ── */
  const field = () => ({ n: 0, k: 0, dots: [], fall: 0, ask: false, ok: false });
  T.barn = {
    name: '콩 뿌리기', goals: ['콩 10알 뿌려 보기', '콩 1000알 넘게 뿌리기', '콩의 비율로 연못 넓이 어림하기'], intro: '밭은 네모, 연못은 동그라미. 콩을 골고루 뿌리면 넓은 쪽에 더 많이 떨어지겠지?', init: field,
    btns: s => s.ask && !s.ok ? [200, 314, 390].map(n => ({ k: 'a' + n, label: `약 ${n} ㎡` })).concat([{ k: '1000', label: '더 뿌리기' }]) : [10, 100, 1000].map(n => ({ k: String(n), label: n + '알', main: n === 100 })).concat([{ k: 'clear', label: '콩 줍기', off: !s.n }]),
    press(s, k, api) { if (k === 'clear') { Object.assign(s, field()); return; } if (k[0] === 'a') { if (k === 'a314') { s.ok = true; api.done(2); api.say(`정답! 밭 넓이 400 ㎡에 비율 ${(s.k / s.n).toFixed(2)}를 곱하면 약 ${Math.round(400 * s.k / s.n)} ㎡야. 자 없이 넓이를 쟀어!`); } else { api.no?.(); api.say('연못에 빠진 비율을 밭 넓이 400에 곱해 봐.'); } return; }
      for (let i = 0; i < +k; i++) { const x = R(), y = R(), h = Math.hypot(x - .5, y - .5) <= .5; s.n++; if (h) s.k++; s.dots.push([x, y, h]); } if (s.dots.length > 2600) s.dots.splice(0, s.dots.length - 2600); api.pop?.(); api.done(0);
      if (s.n >= 1000) { api.done(1); if (!s.ok) { s.ask = true; api.say(`${s.n}알 중 ${s.k}알이 연못에 빠졌어. 밭 넓이가 400 ㎡라면 연못은 약 몇 ㎡일까?`); } } else api.say(s.n < 60 ? '조금만 뿌리면 비율이 들쭉날쭉해. 더 뿌려 볼까?' : '점점 한 값에 자리 잡고 있어. 1000알을 넘겨 봐.'); },
    draw(P, s, t) { P.r(0, 0, 240, 140, '#c9c27a'); for (let j = 0; j < 140; j += 7) for (let i = 0; i < 240; i += 9) P.r(i + (j % 2) * 4, j, 2, 1, '#b5ad63'); P.r(9, 9, 122, 122, INK).r(10, 10, 120, 120, '#a8854f'); for (let i = 0; i < 12; i++) P.r(10, 14 + i * 10, 120, 2, '#97743f'); P.ell(70, 70, 60, 60, '#4f9298').ell(70, 70, 58, 58, '#7cc4c4'); for (const [a, b] of [[50, 40], [84, 60], [60, 96], [92, 98]]) P.r(a + Math.sin(t + a) * 2, b, 9, 1, '#c8ebe4');
      for (const [x, y, h] of s.dots) P.r(10 + x * 118, 10 + y * 118, 2, 2, h ? '#fff3c2' : '#5a3b32'); P.r(140, 12, 92, 116, INK).r(141, 13, 90, 114, CR); P.txt(186, 28, '뿌린 콩', '#6b5a4c', 8, 'center').txt(186, 43, `${s.n}알`, INK, 13, 'center').txt(186, 60, '연못에 빠진 콩', '#6b5a4c', 8, 'center').txt(186, 75, `${s.k}알`, TEAL, 13, 'center').txt(186, 94, '비율', '#6b5a4c', 8, 'center').txt(186, 113, s.n ? (s.k / s.n).toFixed(3) : '—', RED, 16, 'center'); },
    tale: i => { const s = field(), m = [0, 40, 900][i]; for (let k = 0; k < m; k++) { const x = hash(k, 1, 9), y = hash(k, 2, 9), h = Math.hypot(x - .5, y - .5) <= .5; s.n++; if (h) s.k++; s.dots.push([x, y, h]); } return s; }
  };

  /* ── 6. 몇 명에게 물어볼까 ── */
  const dock = () => ({ p: [.35, .55, .75][R() * 3 | 0], got: { 3: [], 30: [], 300: [] }, last: null, ok: false, t: 0 });
  T.harbor = {
    name: '몇 명에게 물어볼까', goals: ['3명에게 묻기를 다섯 번 해 보기', '300명에게 묻기를 다섯 번 해 보기', '생선을 좋아하는 사람의 진짜 비율 맞히기'], intro: '"생선 좋아해요?" 하고 물어보는 거야. 세 명에게만 물으면 어떤 결과가 나올까? 여러 번 해 봐.', init: dock,
    btns: s => { const a = [3, 30, 300].map(n => ({ k: String(n), label: n + '명', main: true })); if (s.got[3].length >= 5 && s.got[300].length >= 5) a.push(...[35, 55, 75].map(n => ({ k: 'g' + n, label: `진짜는 ${n}%`, off: s.ok }))); return a; },
    press(s, k, api) { if (k[0] === 'g') { if (+k.slice(1) === Math.round(s.p * 100)) { s.ok = true; api.done(2); api.say('맞았어! 300명 결과는 진짜 비율 둘레에 옹기종기 모였지. 많이 물을수록 덜 흔들려.'); } else { api.no?.(); api.say('초록 점이 모여 있는 곳을 다시 봐.'); } return; }
      const n = +k; let y = 0; for (let i = 0; i < n; i++) if (R() < s.p) y++; s.got[n].push(y / n); if (s.got[n].length > 24) s.got[n].shift(); s.last = [n, y]; s.t = .4; api.pop?.(); if (n === 3 && s.got[3].length >= 5) { if (!api.has(0)) api.say('세 명씩은 0%도 나오고 100%도 나와. 이걸 믿을 수 있을까? 이번엔 300명에게 다섯 번!'); api.done(0); } else if (n === 300 && s.got[300].length >= 5) { if (!api.has(1)) api.say('300명 결과는 거의 같은 자리에 모이네. 진짜 비율은 몇 %일까?'); api.done(1); } else api.say(`${n}명 중 ${y}명이 좋아한대. ${pct(y, n)}%네!`); },
    tick(s, dt) { if (s.t > 0) { s.t -= dt; return true; } },
    draw(P, s, t) { P.r(0, 0, 240, 140, '#a9cfd0'); for (let i = 0; i < 30; i++) P.r(hash(i, 1, 4) * 240, hash(i, 2, 4) * 60, 9, 1, '#c5e2df'); P.r(0, 58, 240, 82, '#c9a27a'); for (let i = 58; i < 140; i += 9) P.r(0, i, 240, 1, '#b08a62');
      for (let i = 0; i < 10; i++) face(P, 22 + i * 22, 44 + (i % 2) * 5 - (s.t > 0 ? Math.abs(Math.sin((s.t + i) * 12)) * 3 : 0), false); if (s.last) { P.r(60, 6, 120, 24, INK).r(61, 7, 118, 22, CR).poly([[114, 29], [124, 29], [117, 35]], CR); P.txt(120, 22, `${s.last[0]}명 중 ${s.last[1]}명 · ${pct(s.last[1], s.last[0])}%`, INK, 10, 'center'); }
      P.r(8, 63, 224, 72, INK).r(9, 64, 222, 70, CR); [3, 30, 300].forEach((n, r) => { const y = 78 + r * 18, c = [RED, GOLD, GREEN][r]; P.txt(38, y + 4, n + '명', INK, 9, 'right').r(46, y, 172, 1, GREY); for (let i = 0; i <= 10; i++) P.r(46 + i * 17.2, y - 1, 1, 3, GREY); const v = s.got[n]; v.forEach((q, i) => { const same = v.slice(0, i).filter(z => Math.abs(z - q) < .02).length; P.ell(46 + q * 172, y - Math.min(7, same * 2), 3, 3, INK).ell(46 + q * 172, y - Math.min(7, same * 2), 2, 2, c); }); }); P.txt(46, 131, '0%', '#6b5a4c', 7, 'center').txt(132, 131, '50%', '#6b5a4c', 7, 'center').txt(216, 131, '100%', '#6b5a4c', 7, 'center'); if (s.ok) for (let y = 68; y < 122; y += 3) P.r(46 + s.p * 172, y, 1, 2, TEAL); },
    tale: i => { const s = dock(); s.p = .55; if (i > 0) { s.last = [3, 3]; s.got[3] = [1]; } if (i > 1) { s.last = null; s.got[3] = [1, .33, .67, 0]; s.got[300] = [.54, .56, .55, .57]; } return s; }
  };

  /* ── 7. 로봇 가르치기 ── */
  const cat = c => { const k = c ? [.33, .67] : [.67, .33]; return [Math.max(.03, Math.min(.97, k[0] + gauss() * .115)), Math.max(.03, Math.min(.97, k[1] + gauss() * .115)), c]; };
  const pet = (P, x, y, c, k = 1) => { const f = c ? '#dd9c56' : '#b9957a'; if (c) P.poly([[x - 7, y - 3], [x - 6, y - 11], [x - 1, y - 6]], f).poly([[x + 7, y - 3], [x + 6, y - 11], [x + 1, y - 6]], f); else P.ell(x - 7, y, 3, 6, '#7a5542').ell(x + 7, y, 3, 6, '#7a5542'); P.ell(x, y, 7, 6, f).r(x - 3, y - 1, 1, 2, INK).r(x + 3, y - 1, 1, 2, INK); if (c) P.r(x, y + 2, 1, 1, RED).r(x - 10, y + 2, 4, 1, INK).r(x + 7, y + 2, 4, 1, INK); else P.ell(x, y + 3, 3, 2, CR).r(x - 1, y + 2, 3, 1, INK); };
  const brain = () => ({ d: [], res: null, seen: 0 }), mid = (d, c) => { const v = d.filter(p => p[2] === c); return v.length ? [sum(v.map(p => p[0])) / v.length, sum(v.map(p => p[1])) / v.length] : null; };
  T.works = {
    name: '로봇 가르치기', goals: ['아무것도 안 가르치고 시험 보기', '사진 2장만 보여 주고 시험 보기', '90% 넘게 맞히는 로봇 만들기'], intro: '이 로봇은 고양이도 개도 몰라. 가르치지 않고 시험부터 보면 몇 점일까?', init: brain,
    btns: s => [{ k: '2', label: '사진 2장' }, { k: '10', label: '사진 10장' }, { k: '100', label: '사진 100장' }, { k: 'test', label: '시험 50장', main: true }, { k: 'clear', label: '기억 지우기', off: !s.d.length }],
    press(s, k, api) { if (k === 'clear') { Object.assign(s, brain()); api.say('로봇이 다 잊었어. 다시 가르쳐 보자.'); return; } if (k !== 'test') { for (let i = 0; i < +k; i++) s.d.push(cat(i % 2)); if (s.d.length > 600) s.d.splice(0, s.d.length - 600); s.res = null; api.pop?.(); api.say(`사진을 ${s.d.length}장 봤어. 고양이는 귀가 뾰족하고, 개는 주둥이가 길다는 걸 점으로 기억해.`); return; }
      const a = mid(s.d, 1), b = mid(s.d, 0); let ok = 0; for (let i = 0; i < 50; i++) { const q = cat(R() < .5 ? 1 : 0), g = a && b ? (Math.hypot(q[0] - a[0], q[1] - a[1]) < Math.hypot(q[0] - b[0], q[1] - b[1]) ? 1 : 0) : R() < .5 ? 1 : 0; if (g === q[2]) ok++; } s.res = ok; const p = ok * 2, n = s.d.length; api.pop?.();
      if (!n) { api.done(0); api.say(`${p}%… 아무것도 모르니 동전 던지기나 마찬가지야. 사진을 2장만 보여 줘 볼까?`); } else if (n <= 2) { api.done(1); api.say(`사진 2장으로 ${p}%. 하필 어떤 사진이었느냐에 따라 점수가 널뛰어. 기억을 지우고 다시 해 보면 알 거야.`); if (p >= 90) api.say(`${p}%? 운 좋은 사진 2장이었나 봐! 많이 보여 주면 늘 이만큼 할까?`); } else if (p >= 90) { api.done(2); api.say(`${p}%! 사진이 많으니 고양이와 개 사이에 제대로 된 금을 그었어.`); } else api.say(`${p}%. 조금만 더! 사진을 더 보여 주거나 시험을 다시 봐.`); },
    draw(P, s, t) { P.r(0, 0, 240, 140, '#4e5d59'); P.r(8, 8, 126, 124, INK).r(9, 9, 124, 122, CR); const X = v => 18 + v * 108, Y = v => 118 - v * 104, a = mid(s.d, 1), b = mid(s.d, 0); if (a && b) for (let j = 10; j < 130; j += 2) for (let i = 10; i < 132; i += 2) { const u = (i - 18) / 108, v = (118 - j) / 104, c = Math.hypot(u - a[0], v - a[1]) < Math.hypot(u - b[0], v - b[1]); P.r(i, j, 2, 2, c ? '#f8e2c0' : '#dbe5e0'); }
      P.r(16, 120, 112, 1, INK).r(16, 14, 1, 107, INK); P.txt(126, 129, '주둥이 길이 →', '#6b5a4c', 7, 'right').txt(20, 19, '↑ 귀 뾰족함', '#6b5a4c', 7); for (const p of s.d.slice(-300)) P.r(X(p[0]) - 1, Y(p[1]) - 1, 3, 3, INK).p(X(p[0]), Y(p[1]), p[2] ? '#ff9d3c' : '#7fd0ff').r(X(p[0]) - 1, Y(p[1]), 2, 1, p[2] ? '#dd8d4c' : TEAL); if (a) pet(P, X(a[0]), Y(a[1]), 1); if (b) pet(P, X(b[0]), Y(b[1]), 0);
      const y = 40 + Math.sin(t * 2); P.r(164, y - 12, 48, 34, INK).r(165, y - 11, 46, 32, '#c3d0c2').r(170, y - 6, 36, 18, '#2f3f3b').ell(180, y + 3, 3, 3, s.res >= 45 ? '#ffe08a' : MINT).ell(196, y + 3, 3, 3, s.res >= 45 ? '#ffe08a' : MINT).r(187, y - 20, 2, 8, INK).ell(188, y - 21, 2, 2, RED).r(176, y + 22, 24, 12, INK).r(177, y + 22, 22, 11, '#8fa39a');
      P.txt(188, 92, `본 사진 ${s.d.length}장`, CR, 9, 'center').txt(188, 112, s.res === null ? '시험 전' : s.res * 2 + '%', s.res >= 45 ? '#ffe08a' : CR, s.res === null ? 10 : 18, 'center'); if (s.res !== null) P.txt(188, 125, `50장 중 ${s.res}장`, '#c3d0c2', 8, 'center'); },
    tale: i => { const s = brain(); for (let k = 0; k < [0, 6, 90][i]; k++) { const c = k % 2, m = c ? [.33, .67] : [.67, .33]; s.d.push([m[0] + (hash(k, 1, 5) - .5) * .4, m[1] + (hash(k, 2, 5) - .5) * .4, c]); } if (i === 2) s.res = 47; return s; }
  };

  /* ── 8. 식빵 실험 ── */
  const plan = () => ({ m: -1, n: -1, h: -1, runs: [], fall: 0, note: '' });
  const toast = (P, x, y, jam) => { P.r(x - 7, y - 5, 15, 12, INK).r(x - 6, y - 6, 13, 14, INK).r(x - 6, y - 5, 13, 12, '#c98a4e').r(x - 4, y - 3, 9, 8, jam ? RED : '#f3dcae'); if (jam) P.r(x - 3, y - 2, 3, 2, '#f09a86'); };
  T.hq = {
    name: '식빵 실험 설계하기', goals: ['셀 수 있는 것을 정하기', '충분히 여러 번 되풀이하기', '조건을 똑같이 맞추기'], intro: '식빵은 정말 잼 바른 쪽으로 떨어질까? 세 가지를 정하고 실험해 봐. 좋은 설계일수록 결과가 흔들리지 않아.', init: plan,
    btns: s => [['m0', '떨어진 느낌 적기', s.m === 0], ['m1', '잼 쪽이 아래인 횟수 세기', s.m === 1], ['n0', '3번', s.n === 0], ['n1', '20번', s.n === 1], ['n2', '100번', s.n === 2], ['h0', '아무 데서나 떨어뜨리기', s.h === 0], ['h1', '같은 높이에서', s.h === 1]].map(([k, label, on], i) => ({ k, label, on, br: i === 2 })).concat([{ k: 'go', label: '실험하기', main: true, off: s.m < 0 || s.n < 0 || s.h < 0 || s.fall > 0 }]),
    press(s, k, api) { if (k !== 'go') { const f = k[0], v = +k[1]; if (s[f] !== v) { s[f] = v; s.runs = []; } return; } s.fall = 1; api.pop?.(); s.runs = []; const N = [3, 20, 100][s.n]; for (let r = 0; r < 6; r++) { const p = s.h ? .62 : .3 + R() * .5; let c = 0; for (let i = 0; i < N; i++) if (R() < p) c++; s.runs.push(c / N); } },
    tick(s, dt, api) { if (s.fall <= 0) return; s.fall -= dt; if (s.fall <= 0) { if (s.m) api.done(0); if (s.n === 2) api.done(1); if (s.h) api.done(2); api.say(!s.m ? '"많이 떨어진 것 같다"… 이걸로는 그래프를 그릴 수 없어. 셀 수 있는 걸 정해 볼까?' : s.n < 2 ? `여섯 모둠이 똑같이 해 봤는데 결과가 제각각이야. ${s.n ? '조금 나아졌지만 더 많이' : '세 번은 너무 적어. 더 많이'} 해 보자.` : !s.h ? '100번이나 했는데도 모둠마다 달라. 떨어뜨리는 높이가 제멋대로라서 그래!' : '여섯 모둠 결과가 0.62 둘레에 모였어! 누가 해도 비슷하게 나오는 실험, 이게 좋은 설계야.'); } return true; },
    draw(P, s, t) { paper(P, '#e9d9b6'); P.r(8, 8, 70, 124, INK).r(9, 9, 68, 122, '#d5e3dd').r(9, 110, 68, 21, '#a87650').r(9, 110, 68, 1, INK); P.r(14, 40, 26, 3, INK).r(16, 43, 3, 67, WOOD); const f = s.fall > 0 ? 1 - s.fall : 0; toast(P, s.h === 0 ? 48 + Math.sin(t * 3) * 10 : 48, s.fall > 0 ? 34 + (f * 4 % 1) * 66 : 34, s.fall > 0 ? (f * 8 | 0) % 2 : 1); toast(P, 30, 104, 0); toast(P, 58, 104, 1);
      P.r(88, 8, 144, 124, INK).r(89, 9, 142, 122, CR); P.txt(160, 22, '여섯 모둠의 결과', INK, 9, 'center'); P.r(104, 112, 118, 1, INK); for (const v of s.runs.length && s.m && s.fall <= 0 ? [0, .5, 1] : [0]) P.txt(101, 115 - v * 78, v.toFixed(1), '#6b5a4c', 7, 'right').r(104, 112 - v * 78, 118, 1, v ? '#e0d2b0' : INK); if (!s.m && s.runs.length) P.txt(162, 72, '"그런 것 같다"', GREY, 11, 'center').txt(162, 88, '"아닌 것 같기도…"', GREY, 9, 'center'); else if (s.runs.length && s.fall <= 0) s.runs.forEach((v, i) => { bar(P, 109 + i * 19, 112, 12, v * 78, [RED, GOLD, MINT, TEAL, OL, '#dd8d4c'][i]); P.txt(115 + i * 19, 125, v.toFixed(2), INK, 7, 'center'); }); else P.txt(162, 76, s.fall > 0 ? '떨어뜨리는 중…' : '실험 전이에요', GREY, 9, 'center'); },
    tale: i => { const s = plan(); if (i === 1) { s.m = 0; s.n = 0; s.h = 0; s.runs = [0, 1, .3]; } if (i === 2) { s.m = 1; s.n = 2; s.h = 1; s.runs = [.6, .63, .61, .64, .62, .6]; } return s; }
  };

  /* ── 9. 기록 가려내기 ── */
  const CARDS = [['요즘 갈매기가 많아진 것 같다.', 0], ['40일 중 26일, 아침에 안개가 꼈다.', 1], ['우리 반은 전부 떡볶이를 좋아한다. (2명에게 물음)', 0], ['동전을 200번 던져 앞면이 104번 나왔다.', 1], ['빨간 양말을 신으면 이긴다. 진짜다!', 0], ['30명 중 18명이 걸어서 학교에 온다.', 1]];
  const desk = () => ({ q: [0, 1, 2, 3, 4, 5], good: [], bad: [], axis: 45, st: 0, flash: 0 });
  const wrap = (str, n) => { const o = ['']; for (const w of str.split(' ')) { if ((o[o.length - 1] + ' ' + w).length > n && o[o.length - 1]) o.push(w); else o[o.length - 1] += (o[o.length - 1] ? ' ' : '') + w; } return o; };
  T.archive = {
    name: '기록 가려내기', goals: ['기록 카드 6장 가려내기', '부풀린 그래프의 축을 바로잡기', '그래프에서 진짜 차이 읽기'], intro: '이 기록에 "몇 번 가운데 몇 번"이 있는지 봐. 근거가 있으면 왼쪽, 느낌뿐이면 오른쪽이야.', init: desk,
    btns: s => s.st === 0 ? [{ k: 'y', label: '근거 있다', main: true }, { k: 'n', label: '느낌뿐이다' }] : s.st === 1 ? [45, 40, 20, 0].map(n => ({ k: 'a' + n, label: `축을 ${n}부터`, on: s.axis === n })) : [['r2', '두 배'], ['r4', '4%포인트'], ['r9', '차이 없음']].map(([k, label]) => ({ k, label, off: s.st > 2 })),
    press(s, k, api) { if (s.st === 0) { const i = s.q.shift(), g = k === 'y' ? 1 : 0; if (CARDS[i][1] === g) { (g ? s.good : s.bad).push(i); api.pop?.(); api.say(g ? '맞아, 몇 번 가운데 몇 번인지 적혀 있어.' : i === 2 ? '그렇지! 숫자는 있지만 두 명으로 "전부"라고 할 순 없지.' : '맞아, 느낌만 있고 센 것이 없어.'); } else { s.q.push(i); api.no?.(); api.say(i === 2 ? '몇 명에게 물었는지 다시 봐. 두 명이 전부일까?' : g ? '몇 번 가운데 몇 번인지 찾을 수 있어?' : '세어 본 횟수가 적혀 있는데?'); }
        if (!s.q.length) { s.st = 1; api.done(0); api.say('다 가려냈어! 다음은 이 그래프야. 나가 가보다 두 배도 넘게 커 보이지? 축의 시작 숫자를 바꿔 봐.'); } }
      else if (s.st === 1) { s.axis = +k.slice(1); if (!s.axis) { s.st = 2; api.done(1); api.say('축을 0부터 그리니 제 모습이 나왔어. 그럼 둘의 진짜 차이는 얼마일까?'); } else api.say('막대 길이가 바뀌었네. 숫자는 그대로인데! 어디서 시작해야 공평할까?'); }
      else if (k === 'r4') { s.st = 3; api.done(2); api.say('52 − 48 = 4%포인트. 그래프를 보면 축이 어디서 시작하는지부터 확인해야 해.'); } else { api.no?.(); api.say('막대 위의 숫자를 견줘 봐.'); } },
    draw(P, s, t) { P.r(0, 0, 240, 140, '#5f7d4c').r(0, 0, 240, 6, '#6b4a3a').r(0, 134, 240, 6, '#6b4a3a'); if (s.st === 0) { const i = s.q[0]; for (let k = Math.min(3, s.q.length) - 1; k >= 0; k--) P.r(54 + k * 3, 24 + k * 3, 132, 62, INK).r(55 + k * 3, 25 + k * 3, 130, 60, k ? '#e4d6b3' : CR); P.r(60, 38, 120, 1, '#e8b0a4').txt(120, 35, '기록 카드', RED, 7, 'center'); wrap(CARDS[i][0], 15).forEach((l, k) => P.txt(120, 54 + k * 13, l, INK, 9, 'center')); [[14, '근거 있다', s.good], [134, '느낌뿐', s.bad]].forEach(([x, n, a]) => { P.r(x, 104, 92, 24, INK).r(x + 1, 105, 90, 22, x < 50 ? MINT : '#d9b98c').txt(x + 30, 120, n, INK, 9, 'center'); a.forEach((_, k) => P.r(x + 62 + k * 8, 110, 6, 12, INK).r(x + 63 + k * 8, 111, 4, 10, CR)); }); }
      else { P.r(40, 10, 160, 120, INK).r(41, 11, 158, 118, CR); P.txt(120, 25, '좋아하는 간식 (%)', INK, 9, 'center'); P.r(76, 34, 1, 80, INK).r(76, 113, 104, 1, INK); const top = 55, h = v => (v - s.axis) / (top - s.axis) * 76; [[92, 48, TEAL, '가 과자'], [138, 52, RED, '나 과자']].forEach(([x, v, c, n]) => { bar(P, x, 113, 26, h(v), c); P.txt(x + 13, 109 - h(v), v + '%', INK, 9, 'center').txt(x + 13, 125, n, INK, 8, 'center'); }); P.txt(72, 116, String(s.axis), s.axis ? RED : GREEN, 9, 'right').txt(72, 41, '55', '#6b5a4c', 8, 'right'); if (s.axis) P.line(72, 108, 80, 105, RED).line(72, 105, 80, 102, RED); } },
    tale: i => { const s = desk(); if (i === 0) s.q = [1, 2, 3]; if (i === 1) s.q = [0, 2, 3]; if (i === 2) { s.st = 1; s.axis = 45; } return s; }
  };

  /* ── 10. 발표 포스터 ── */
  const PART = [['질문', '정말 1의 눈이 적게 나올까?', RED], ['방법', '주사위를 600번 던진다', GOLD], ['결과', '1의 눈 103번, 약 0.17', MINT], ['결론', '6분의 1에 가깝다. 적지 않다!', TEAL]];
  const board = () => ({ put: [], left: [2, 0, 3, 1], st: 0, g: -1, lit: 0 });
  T.light = {
    name: '발표 포스터 만들기', goals: ['포스터 네 조각을 차례대로 붙이기', '알맞은 그래프 고르기', '등대에 불 켜기'], intro: '포스터 조각이 뒤섞였어. 듣는 사람이 따라올 수 있게 차례대로 눌러서 붙여 봐.', init: board,
    btns: s => s.st === 0 ? s.left.map(i => ({ k: 'p' + i, label: PART[i][0] })) : s.st === 1 ? [['g0', '원그래프'], ['g1', '막대그래프'], ['g2', '꺾은선그래프']].map(([k, label]) => ({ k, label })) : [{ k: 'lamp', label: s.lit ? '등대가 켜졌어요' : '등대 불 켜기', main: true, off: s.lit > 0 }],
    press(s, k, api) { if (k[0] === 'p') { const i = +k[1]; if (i === s.put.length) { s.put.push(i); s.left = s.left.filter(x => x !== i); api.pop?.(); api.say(['그렇지, 무엇이 궁금했는지부터!', '다음은 어떻게 알아봤는지.', '그래서 무엇이 나왔는지.', '마지막으로 하고 싶은 말!'][i]); if (s.put.length === 4) { s.st = 1; api.done(0); api.say('다 붙였다! 이제 "던진 횟수가 늘수록 상대도수가 어떻게 변하는지" 보여 줄 그래프를 골라 줘.'); } } else { api.no?.(); api.say(s.put.length ? '듣는 사람이 "그래서?" 하고 물을 다음 말은 뭘까?' : '무엇이 궁금했는지 모르면 듣는 사람이 어리둥절할걸?'); } }
      else if (k[0] === 'g') { s.g = +k[1]; if (s.g === 2) { s.st = 2; api.done(1); api.say('맞아, 변해 가는 모습은 꺾은선! 흔들리다가 6분의 1에 붙는 게 한눈에 보여. 이제 등대를 켜자!'); } else { api.no?.(); api.say(s.g ? '막대는 서로 견줄 때 좋아. 변해 가는 모습에는?' : '원그래프는 전체에서 차지하는 몫을 볼 때 좋아. 변해 가는 모습에는?'); } } else { s.lit = .01; api.done(2); api.say('불이 켜졌다! 이 빛을 보고 모두 광장으로 모일 거야.'); } },
    tick(s, dt) { if (s.lit > 0 && s.lit < 1) { s.lit = Math.min(1, s.lit + dt); return true; } return s.lit > 0; },
    draw(P, s, t) { const on = s.lit > 0; P.r(0, 0, 240, 140, on ? '#35506a' : '#cfe6e2').r(0, 104, 240, 36, on ? '#2c5f74' : '#7fbcc0'); for (let i = 0; i < 26; i++) P.r(hash(i, 1, 6) * 240, 106 + hash(i, 2, 6) * 32, 8, 1, on ? '#47809a' : '#b4dcd8'); if (on) { for (let i = 0; i < 24; i++) P.p(hash(i, 5, 6) * 240, hash(i, 6, 6) * 90, CR); const a = Math.sin(t * .7) * .35; for (const d of [0, Math.PI]) { const c = 'rgba(255,233,160,.34)'; P.poly([[206, 36], [206 + Math.cos(a + d - .12) * 230, 36 + Math.sin(a + d - .12) * 230], [206 + Math.cos(a + d + .12) * 230, 36 + Math.sin(a + d + .12) * 230]], c); } }
      P.r(190, 118, 32, 10, INK).r(191, 119, 30, 8, '#b8b09c'); for (let j = 0; j < 72; j++) { const w = 7 + j * .07; P.r(206 - w - 1, 46 + j, w * 2 + 2, 1, INK).r(206 - w, 46 + j, w * 2, 1, (j / 18 | 0) % 2 ? CR : RED).r(206 + w * .4, 46 + j, w * .6, 1, (j / 18 | 0) % 2 ? '#d9cdb0' : '#b04436'); } P.r(196, 43, 21, 4, INK).r(199, 30, 15, 13, INK).r(200, 31, 13, 12, on ? '#ffe9a0' : '#a9c8c4').poly([[196, 30], [206, 18], [217, 30]], RED);
      P.r(8, 10, 168, 118, INK).r(9, 11, 166, 116, WOOD).r(13, 15, 158, 108, '#e4d6b3'); for (let i = 0; i < 4; i++) { const x = 17 + (i % 2) * 77, y = s.st ? 19 + (i >> 1) * 26 : 19 + (i >> 1) * 52, h = s.st ? 23 : 48; if (i < s.put.length) { const [n, d, c] = PART[i]; P.r(x, y, 74, h, INK).r(x + 1, y + 1, 72, h - 2, CR).r(x + 1, y + 1, 72, s.st ? 10 : 13, c).txt(x + 5, y + (s.st ? 9 : 11), n, INK, s.st ? 6.5 : 9); if (s.st) P.txt(x + 3, y + 19, d, INK, 5.2); else wrap(d, 10).forEach((l, k) => P.txt(x + 37, y + 27 + k * 11, l, INK, 7.5, 'center')); } else P.r(x, y, 74, h, '#cdbb95').txt(x + 37, y + h / 2 + 4, String(i + 1), '#b3a07a', 14, 'center'); }
      if (s.st) { P.r(17, 73, 151, 46, INK).r(18, 74, 149, 44, CR); if (s.g < 0) P.txt(92, 100, '어떤 그래프를 붙일까?', GREY, 9, 'center'); else if (s.g === 0) { P.ell(92, 96, 18, 18, TEAL); P.poly([[92, 96], [92, 78], [108, 87]], RED); } else if (s.g === 1) for (let i = 0; i < 6; i++) bar(P, 44 + i * 17, 114, 11, 24 + hash(i, 1, 1) * 9, TEAL); else { P.r(26, 112, 134, 1, INK).r(26, 78, 1, 34, INK); for (let x = 28; x < 160; x += 4) P.r(x, 97, 2, 1, RED); let y0 = 82; for (let x = 28; x < 158; x += 3) { const y = 97 + (hash(x, 1, 7) - .5) * 460 / (x - 14) ; P.line(x, y0, x + 3, Math.max(79, Math.min(111, y)), TEAL); y0 = Math.max(79, Math.min(111, y)); } P.txt(162, 94, '1/6', RED, 7, 'right'); } } },
    tale: i => i === 0 ? board() : i === 1 ? { ...board(), put: [0, 1], left: [2, 3] } : { put: [0, 1, 2, 3], left: [], st: 2, g: 2, lit: 1 }
  };

  /* ── 그림판: 240 × 140 을 크게 늘려 놓고 글자만 또렷하게 덧쓴다 ── */
  const K = 4;
  function paint(cv, id, s, t) {
    if (cv.width !== 240 * K) { cv.width = 240 * K; cv.height = 140 * K; } const low = cv.low ||= PX.cv(240, 140), P = PX.pen(PX.ctx(low)), q = cv.getContext('2d'), txt = []; P.txt = (x, y, str, c = INK, size = 9, al = 'left') => { txt.push([x, y, str, c, size, al]); return P; };
    T[id].draw(P, s, t); q.imageSmoothingEnabled = false; q.drawImage(low, 0, 0, 240 * K, 140 * K); for (const [x, y, str, c, size, al] of txt) { q.font = `${Math.round(size * K)}px Galmuri11, sans-serif`; q.textAlign = al; q.fillStyle = c; q.fillText(str, x * K, y * K); }
  }
  const still = (id, i) => { const c = document.createElement('canvas'); paint(c, id, T[id].tale(i), 1.2); return c; };
  window.TOYS = { ...T, paint, still, has: id => !!T[id] };
})();

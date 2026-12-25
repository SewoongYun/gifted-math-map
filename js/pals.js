/* 친구와 함께 걷기: 같은 수업 암호로 들어온 친구들의 캐릭터가 같은 섬, 같은 방에 함께 보인다
   data/world.js 의 pals.db 가 비어 있으면 단추도 보이지 않고 아무것도 보내지 않는다.
   들어가는 차례: 수업 암호 → 구글 시트(Code.gs)가 방 열쇠를 준다 → Firebase 실시간 데이터베이스의 그 방에 들어간다.
   보내는 것: 별명 · 직업 · 있는 섬 · 자리 · 몸짓. 이름, 학교, 쓴 글은 보내지 않는다. 창을 닫으면 저절로 지워진다. */
(() => {
  const W = window.WORLD, UI = window.UI, S = window.SYNC, A = UI.wall, C = W.pals || {}, K = UI.kit, { el, esc, $, snd } = K;
  const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-', GAP = 220, BEAT = 45000, OLD = 150000, MANY = 60, OFF = 'gifted-map:pals-off';
  const able = C.on !== false && !!(C.db?.apiKey && C.db?.databaseURL) && !!S?.linked, PLACE = new Set(['home', ...W.places.map(p => p.id)]), JOB = new Set(W.jobs.map(j => j.id));
  const list = new Map(), P = UI.pals = { able, on: false, list }; let F = null, db = null, me = '', room = '', node = null, live = false, full = true, sent = '', sentT = -1e9, busy = false, stops = [], timers = [], turn = 0, panel = null;
  document.body.classList.toggle('palson', able);
  const off = { get: () => { try { return localStorage.getItem(OFF) === '1'; } catch { return false; } }, set: v => { try { v ? localStorage.setItem(OFF, '1') : localStorage.removeItem(OFF); } catch { /* 이번 화면에서만 */ } } };

  /* 받은 것은 모양이 맞을 때만 쓴다 */
  const read = v => {
    const m = /^([a-z]{2,12}),([01]),(-?\d{1,5}),(-?\d{1,5}),([0-7]),([0-3])$/.exec(String(v?.s || '')); if (!m || !PLACE.has(m[1])) return null; const n = String(v.n || '').trim().slice(0, 12);
    return { n: !n || A.bad(n) ? '탐험가' : n, j: JOB.has(v.j) ? v.j : W.jobs[0].id, p: m[1], inn: m[2] === '1', x: +m[3], y: +m[4], d: +m[5], m: +m[6] };
  };
  const ring = () => { const b = $('#btnPal em'); if (b) { b.textContent = P.on ? list.size + 1 : ''; b.hidden = !P.on; } $('#btnPal')?.classList.toggle('live', P.on); panel?.(); };
  const got = (id, v) => { if (id === me) return; const r = read(v); if (!r) return gone(id); let a = list.get(id); if (!a) { if (list.size >= MANY) return; list.set(id, a = { id, jump: true }); } const far = a.p !== r.p || a.inn !== r.inn; Object.assign(a, r, { at: performance.now(), jump: a.jump || far }); if (far) ring(); };
  const gone = id => { if (list.delete(id)) ring(); };
  P.count = p => [...list.values()].filter(a => a.p === p).length;

  /* 내 자리: 바뀌었을 때만, 1초에 네다섯 번까지 */
  P.me = (p, inn, x, y, d, m) => {
    if (!P.on || !live) return; const t = performance.now(), s = [p, inn ? 1 : 0, Math.round(x), Math.round(y), d, m].join(','); if (t - sentT < GAP || (!full && s === sent && t - sentT < BEAT)) return;
    sent = s; sentT = t; const o = { s, t: F.serverTimestamp() }, first = full; full = false; (first ? F.set(node, { n: nick(), j: S.who?.jobId || P.job || W.jobs[0].id, ...o }) : F.update(node, o)).catch(() => { if (first) { P.leave(); UI.toast('함께 걷기에 들어가지 못했어요.'); } });
  };
  const nick = () => { const n = String(A.nickOf() || '').trim().slice(0, 12); return !n || A.bad(n) ? '탐험가' : n; };
  P.fresh = job => { P.job = job; full = true; };                                    /* 이름표나 직업을 바꿨을 때 */

  /* 임시 번호는 기기에 남겨 다시 쓴다(한 학교 인터넷에서 새 번호를 너무 많이 만들면 막힌다). 같은 기기에서 창을 둘 열면 둘째 창은 따로 받는다 */
  const alone = () => new Promise(r => { if (!navigator.locks) return r(false); navigator.locks.request('gifted-map:pals', { ifAvailable: true }, l => { r(!!l); return l ? new Promise(() => {}) : null; }).catch(() => r(false)); });
  const connect = async key => {
    const my = ++turn; if (!F) { const [a, u, d] = await Promise.all(['app', 'auth', 'database'].map(k => import(SDK + k + '.js'))), app = a.initializeApp(C.db), auth = u.initializeAuth(app, { persistence: await alone() ? u.browserLocalPersistence : u.browserSessionPersistence }); F = { ...d, auth, enter: () => u.signInAnonymously(auth) }; db = d.getDatabase(app); }
    const who = await F.enter(); if (my !== turn) return; F.goOnline(db); me = who.user.uid; room = key; node = F.ref(db, 'rooms/' + key + '/' + me); full = true; sent = ''; sentT = -1e9; const all = F.ref(db, 'rooms/' + key), lost = () => { if (my === turn) P.leave(); };
    stops = [F.onValue(F.ref(db, '.info/connected'), s => { live = s.val() === true; if (live) { F.onDisconnect(node).remove().catch(() => {}); full = true; } }), F.onChildAdded(all, s => got(s.key, s.val()), lost), F.onChildChanged(all, s => got(s.key, s.val()), lost), F.onChildRemoved(all, s => gone(s.key), lost)];
    timers = [setInterval(() => { const t = performance.now(); for (const [id, a] of list) if (t - a.at > OLD) gone(id); }, 10000), setInterval(again, 300000)]; P.on = true; ring();
  };
  /* 5분마다: 선생님이 암호를 바꾸면 예전 방에서 나온다 */
  const again = async () => { let r; try { r = await A.ask({ board: 'room' }, 1); } catch { return; } if (!P.on) return; if (r.why === 'code' || r.why === 'off') { P.leave(); UI.toast('수업 암호가 바뀌어 함께 걷기를 마쳤어요.'); } else if (r.ok && r.room && r.room !== room) { P.leave(); connect(r.room).catch(() => P.leave()); } };
  P.leave = () => { turn++; stops.forEach(f => f()); timers.forEach(clearInterval); stops = []; timers = []; if (node && F) { F.onDisconnect(node).cancel().catch(() => {}); F.remove(node).catch(() => {}); const d = db, mine = turn; setTimeout(() => { if (mine === turn) F.goOffline(d); }, 1500); } node = null; live = false; P.on = false; list.clear(); ring(); };

  /* 들어가기: 까닭을 돌려준다('' 이면 성공) */
  P.join = async code => {
    if (!able) return 'off'; if (P.on) return ''; if (busy) return 'busy'; busy = true;
    try { const r = await A.ask({ board: 'room', ...(code ? { code } : {}) }); if (!r.ok || !/^[0-9a-f]{40}$/.test(r.room || '')) return r.why || 'room'; if (code) A.code.set(code); await connect(r.room); off.set(false); return ''; } catch (e) { return /too-many/.test(e?.code || '') ? 'crowd' : 'net'; } finally { busy = false; }
  };
  P.auto = () => { if (able && !P.on && !busy && !off.get() && A.code.get() && A.nickOf()) P.join(); };

  /* 친구 단추를 누르면 */
  const WHY = { code: '암호가 달라요. 다시 적어 주세요.', off: '아직 닫혀 있어요. 선생님께 알려 주세요.', crowd: '한꺼번에 너무 많이 들어왔어요. 조금 뒤 다시 눌러 주세요.', net: '이어지지 않았어요. 잠시 뒤 다시 눌러 주세요.', room: '아직 준비 중이에요. 선생님께 알려 주세요.', busy: '들어가는 중이에요.' };
  UI.on.pals = () => {
    if (!able || UI.busy) return; const box = el('div', 'sheet palbox'), body = el('div'), close = K.modal(box, '', { stop: () => { panel = null; } }); box.append(K.xbtn(close), body); box.onkeydown = e => { if (e.key !== 'Escape') e.stopPropagation(); }; let was = '';
    const gate = msg => {
      const need = !A.code.get() || msg === WHY.code, f = el('form', '', `<p class="kicker">함께 걷기</p><h2>친구들과 같이 걸어요</h2><p>같은 섬에 있는 친구의 캐릭터가 보여요. 별명과 캐릭터만 보이고, 창을 닫으면 사라져요.</p><p class="why" role="alert"></p>${need ? '<label><span>수업 암호</span><input type="text" maxlength="30" autocomplete="off" autocapitalize="none" spellcheck="false"></label>' : ''}<button class="btn main big">함께 걷기</button>`), why = $('.why', f), i = $('input', f), go = $('button', f); why.textContent = msg || ''; why.hidden = !msg;
      f.onsubmit = async e => { e.preventDefault(); if (go.disabled) return; const c = i ? i.value.trim() : ''; if (i && !c) return i.focus(); go.disabled = true; go.textContent = '들어가는 중…'; const r = await P.join(c); if (!box.isConnected) return; if (!r) { snd('done'); was = ''; return show(); } snd('no'); gate(WHY[r] || WHY.net); };
      body.replaceChildren(f); i?.focus({ preventScroll: true });
    };
    const show = () => {
      if (!P.on) { if (was !== 'gate') { was = 'gate'; gate(); } return; } const all = [...list.values()].sort((a, b) => (a.p === b.p ? 0 : a.p < b.p ? -1 : 1) || a.n.localeCompare(b.n, 'ko')), key = all.map(a => a.id + a.p + a.n).join(); if (was === key + '!') return; was = key + '!';
      const v = el('div', '', `<p class="kicker">함께 걷기</p><h2>지금 함께 있는 친구 ${all.length}명</h2>${all.length ? '' : '<p>아직 혼자예요. 친구가 들어오면 여기에 보여요.</p>'}<ul></ul><div class="row"><button type="button" class="btn sm" data-a="out">함께 걷기 그만하기</button></div>`), ul = $('ul', v);
      for (const a of all) { const p = W.places.find(q => q.id === a.p), li = el('li', '', `<b>${esc(a.n)}</b><small>${esc(p ? p.tag + ' · ' + p.name : '하늘 나루')}</small>`); if (!p || UI.isOpen(p)) { const b = el('button', 'btn sm', '찾아가기'); b.type = 'button'; b.onclick = () => { close(); UI.on.travel?.(a.p); }; li.append(b); } ul.append(li); }
      $('[data-a=out]', v).onclick = () => { off.set(true); P.leave(); was = ''; show(); }; body.replaceChildren(v);
    };
    panel = show; show();
  };
})();

/* 화면 위 꾸밈: 첫 화면 · 직업 고르기 · 체험물 · 이야기 · 자물쇠 · 수첩 · 방 도감 · 기록 · 설정 */
(() => {
  const W = window.WORLD, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const snd = (k, p) => window.SND?.fx(k, p);

  /* ── 작은 도트 그림표 ── */
  const ICON = {
    book: ['.111111111.', '12222122221', '12332123321', '12222122221', '12332123321', '12222122221', '12222122221', '11111111111', '.1...1...1.'], pen: ['........11.', '.......1441', '......14441', '.....13441.', '....13331..', '...13331...', '..13331....', '.12331.....', '.1221......', '.11........'],
    note: ['....111111.', '....155551.', '....111111.', '....1....1.', '....1....1.', '....1....1.', '.1111.1111.', '15551.5551.', '15551.5551.', '.111...111.'], mute: ['....111111.', '4...155551.', '.4..111111.', '..4.1....1.', '...41....1.', '....4....1.', '.1111411111', '155511.4551', '15551.5.451', '.111...1114'],
    gear: ['....111....', '.11.161.11.', '.1661666161', '..1666661..', '1116111611.', '1661...1661', '1116111611.', '..1666661..', '.1661666161', '.11.161.11.', '....111....'], star: ['.....1.....', '....151....', '....151....', '11115551111', '15555555551', '.155555551.', '..1555551..', '..1551551..', '.155111551.', '.11.....11.'],
    lock: ['...1111....', '..1....1...', '..1....1...', '.11111111..', '.15555551..', '.15511551..', '.15511551..', '.15555551..', '.11111111..'], hand: ['...1.......', '..161......', '..161......', '..161111...', '..16161611.', '111616161 6', '1661666661.', '.166666661.', '..16666661.', '...166661..', '...111111..'], map: ['11111111111', '17761666161', '17661664661', '16661646661', '16461666771', '14661667771', '11111111111'], pals: ['..11...11..', '.1661.1661.', '.1661.1661.', '..11...11..', '.1441.1771.', '14444177771', '14444177771', '11111111111'], talk: ['.111111111.', '12222222221', '12121212121', '12222222221', '.111111111.', '..121......', '..11.......', '..1........'], check: ['.........11', '........171', '.......171.', '11....171..', '171..171...', '.17117 1...', '..17771....', '...171.....', '....1......'], door: ['.11111111..', '.13333331..', '.13333331..', '.13333331..', '.13333531..', '.13333331..', '.13333331..', '.13333331..', '1111111111.']
  }, IC = { 1: '#2f2b2a', 2: '#fbf3df', 3: '#c9a27a', 4: '#d65442', 5: '#e8b84a', 6: '#f0d2a8', 7: '#8cc3a9' };
  const icon = (k, z = 2) => { const g = ICON[k], w = Math.max(...g.map(r => r.length)), c = PX.cv(w, g.length), q = PX.ctx(c); g.forEach((r, y) => [...r].forEach((ch, x) => { if (IC[ch]) { q.fillStyle = IC[ch]; q.fillRect(x, y, 1, 1); } })); c.className = 'pix ic'; c.style.width = w * z + 'px'; c.style.height = g.length * z + 'px'; return c; };

  /* ── 사람 그림 ── */
  const crit = (spec, d = 1, f = 0, z = 3, h = 38) => { const s = CRIT.sprites(spec, h), src = s.cv[d][f], c = PX.cv(src.width, src.height); PX.ctx(c).drawImage(src, 0, 0); c.className = 'pix'; c.style.width = src.width * z + 'px'; return c; };
  const faceOf = (spec, px = 56) => { const c = CRIT.snapshot(spec, 112, 112, { face: true, yaw: .4 }), o = PX.cv(28, 28), q = o.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, 28, 28); o.className = 'pix face'; o.style.width = o.style.height = px + 'px'; return o; };

  const UI = window.UI = { stick: { x: 0, y: 0 }, busy: false, on: {}, store: null, icon, crit, faceOf };
  const modals = [];
  const refresh = () => { UI.busy = modals.length > 0 || !$('#title').hidden || !$('#jobs').hidden; document.body.classList.toggle('busy', UI.busy); };
  function modal(node, cls = '', o = {}) {
    const wrap = el('section', 'modal ' + cls); wrap.appendChild(node); document.body.appendChild(wrap); modals.push(wrap); refresh(); requestAnimationFrame(() => wrap.classList.add('in')); snd('open');
    const close = () => { const i = modals.indexOf(wrap); if (i < 0) return; modals.splice(i, 1); o.stop?.(); wrap.classList.remove('in'); setTimeout(() => wrap.remove(), 200); refresh(); snd('close'); UI.on.closed?.(); };
    wrap.addEventListener('pointerdown', e => { if (e.target === wrap && !o.firm) close(); }); wrap.close = close; return close;
  }
  UI.closeTop = () => { const m = modals[modals.length - 1]; if (!m) return false; m.close(); return true; };
  /* 글 속의 a/b 를 세로 분수로 */
  const frac = s => esc(s).replace(/(\d+)\/(\d+)/g, '<span class="fr"><i>$1</i><i>$2</i></span>');
  UI.kit = { $, $$, el, esc, snd, modal, xbtn: c => xbtn(c), icon };
  const xbtn = close => { const b = el('button', 'x', '<i></i>'); b.setAttribute('aria-label', '닫기'); b.onclick = close; return b; };
  const strip = pal => `<div class="strip">${pal.map(c => `<i style="background:${c}"></i>`).join('')}</div>`;

  /* ── 첫 화면 ── */
  const jobOf = id => W.jobs.find(j => j.id === id) || W.jobs[0];
  const emblem = () => { const c = PX.make(110, 46, P => { P.poly([[55, 0], [110, 26], [110, 46], [0, 46], [0, 26]], '#8cc3a9'); const h = (x, y, w, hh) => P.r(x, y, w, hh, '#fbf3df'); h(20, 30, 12, 16); P.poly([[18, 31], [26, 23], [35, 31]], '#fbf3df'); h(38, 26, 9, 20); P.poly([[37, 26], [42, 17], [48, 26]], '#fbf3df'); h(52, 14, 7, 32); P.poly([[51, 14], [55, 7], [60, 14]], '#fbf3df'); h(64, 28, 14, 18); P.ell(71, 28, 7, 6, '#fbf3df'); h(82, 33, 10, 13); P.poly([[80, 34], [87, 27], [94, 34]], '#fbf3df'); for (const [x, y] of [[24, 36], [41, 31], [41, 37], [54, 20], [54, 27], [54, 34], [68, 35], [73, 35], [86, 38]]) P.r(x, y, 2, 3, '#8cc3a9'); for (const x of [8, 100]) P.r(x, 38, 1, 8, '#fbf3df').ell(x, 36, 3, 4, '#fbf3df'); P.r(0, 45, 110, 1, '#fbf3df'); }); c.className = 'pix emblem'; return c; };
  UI.showTitle = saved => {
    const t = $('#title'), who = saved && (saved.me?.nick || jobOf(saved.look.job).name);
    t.innerHTML = `<div class="logo"><h1>${esc(W.title)}</h1><p class="sub">${esc(W.sub)}</p><i class="ln a"></i><i class="ln b"></i><i class="ln c"></i>
      <p class="lead">${esc(W.intro)}</p><div class="row">${saved ? `<button class="btn main big" data-go="resume">이어서 탐험 · ${esc(who)}</button><button class="btn" data-go="new">다시 꾸미기</button>` : '<button class="btn main big" data-go="new">탐험 시작</button>'}</div>
      <p class="keys"><span><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd> 걷기</span><span>땅을 누르면 그리로 걸어가요</span><span><kbd>Space</kbd> 말 걸기 · 만지기</span></p></div>`;
    t.firstElementChild.prepend(emblem()); t.hidden = false; refresh();
    t.onclick = e => { const g = e.target.closest('[data-go]'); if (!g) return; window.SND?.start(); snd('pop'); if (g.dataset.go === 'resume') { t.hidden = true; refresh(); UI.on.start?.(saved.look, saved.me); } else UI.pickJob(saved || {}); };
  };

  /* ── 직업 고르기 + 이름표: 한 화면 ── */
  const TILEC = { hero: ['#a6ba73', '#e8b84a'], warrior: ['#ece7dc', '#9fc0cc'], sword: ['#e9c9a0', '#d65442'], mage: ['#c9b9dd', '#8f7bb5'], archer: ['#bcb765', '#5f7d4c'], bard: ['#e8c0b0', '#dd8d4c'] };
  UI.pickJob = (cur = {}) => {
    const s = $('#jobs'); $('#title').hidden = true; let job = cur.look?.job || W.jobs[0].id, f = 0, tm = 0; const me = { team: (W.teams || [''])[0], nick: '', ...(cur.me || {}) }, teams = W.teams || [];
    s.innerHTML = `<div class="sheet join"><header><p class="kicker">탐험대 입단</p><h2>어떤 일을 맡을까요?</h2></header><div class="jobs"></div>
      <div class="joinrow">${teams.length ? `<label class="field"><span>모둠</span><select id="meTeam">${teams.map(t => `<option${t === me.team ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>` : ''}<label class="field"><span>이름표</span><input id="meNick" maxlength="12" value="${esc(me.nick)}" placeholder="번호나 별명" autocomplete="off"></label><button class="btn main big" data-a="go">출발!</button></div><p class="fine">이름 대신 선생님이 정해 준 번호나 별명을 쓰세요.</p></div>`;
    const grid = $('.jobs', s), cvs = [];
    W.jobs.forEach(j => { const b = el('button', 'job'), c = PX.cv(76, 74); c.className = 'pix'; b.dataset.id = j.id; const an = CRIT.animalName(j.id); b.append(c, el('b', '', `${esc(j.name)}<em>${esc(an)}</em>`), el('span', 'chip', esc(j.role)), el('small', '', esc(j.line))); grid.appendChild(b); cvs.push([c, j.id]); });
    const paint = () => cvs.forEach(([c, id]) => { const q = PX.ctx(c), I = ISO.pencil(q, 38, 36), sp = CRIT.sprites({ job: id }, 38), on = id === job, [a, b] = TILEC[id] || TILEC.hero; q.clearRect(0, 0, 76, 74); I.box(0, 0, -8, 34, 34, 4, b, { t: b }); I.box(0, 0, -4, 34, 34, 4, '#6b4a3a', { t: (x, y) => ISO.hash(x | 0, y | 0, 3) > .86 ? ISO.dk(a, .12) : a }); const d = on ? [1, 1, 1, 0, 0, 7, 7, 0][(f >> 3) % 8] : 1; q.drawImage(sp.cv[d][on ? 1 + (f >> 1) % 4 : 0], 38 - sp.ax, 53 - sp.ay); });
    const mark = () => { $$('.job', grid).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === job)); paint(); };
    grid.onclick = e => { const b = e.target.closest('.job'); if (b) { job = b.dataset.id; snd('pop'); mark(); } }; clearInterval(tm); tm = setInterval(() => { if (s.hidden) return clearInterval(tm); f++; paint(); }, 90);
    s.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && e.target.id === 'meNick') go(); };
    const go = () => { const n = $('#meNick', s); me.nick = n.value.trim(); me.team = $('#meTeam', s)?.value || ''; if (!me.nick && window.SYNC?.linked) { n.focus(); shake(n); UI.toast('이름표를 적어 주세요'); return; } clearInterval(tm); s.hidden = true; refresh(); snd('done'); UI.on.start?.({ job }, me); };
    $('[data-a="go"]', s).onclick = go; s.hidden = false; mark(); refresh();
  };
  const shake = n => { n.classList.remove('shake'); void n.offsetWidth; n.classList.add('shake'); };

  /* ── 위쪽 ── */
  UI.hud = (look, me) => { const j = jobOf(look.job), w = $('#who'); w.innerHTML = ''; w.append(faceOf({ job: look.job }, 42), el('div', '', `<b>${esc(me?.nick || j.name)}</b><small>${esc(me?.nick ? j.name + ' · ' + j.role : j.role)}</small>`)); document.body.classList.add('playing'); };
  let goalKey = '';
  /* 다음 목표: { small, big, steps: [{label, done, now}], ang: 화살표 각도(도), key } */
  UI.goal = g => { const b = $('#goal'); if (!g) { b.classList.remove('in'); goalKey = ''; return; } const k = JSON.stringify([g.small, g.big, g.steps, g.icon]); if (k !== goalKey) { goalKey = k; b.innerHTML = `<i class="arrow"></i><span class="tx"><small>${esc(g.small)}</small><b>${esc(g.big)}</b></span>${g.steps ? `<span class="steps">${g.steps.map(s => `<em class="${s.done ? 'done' : s.now ? 'now' : ''}">${esc(s.label)}</em>`).join('')}</span>` : ''}`; if (g.icon) $('.arrow', b).replaceWith(icon(g.icon, 2)); b.classList.add('in'); } const a = $('.arrow', b); if (a && g.ang != null) a.style.transform = `rotate(${g.ang.toFixed(0)}deg)`; };
  $('#goal').onclick = () => UI.on.goal?.();
  let pk = null;
  UI.prompt = p => { const box = $('#prompt'); if (!p) { if (pk !== null) { pk = null; box.classList.remove('in'); } return; } if (p.key === pk) return; pk = p.key; box.innerHTML = `<div class="tx"><small>${esc(p.kicker || '')}</small><b>${esc(p.title)}</b></div><button class="btn main sm">${esc(p.btn)}<kbd>Space</kbd></button>`; $('button', box).onclick = () => UI.on.act?.(); box.classList.add('in'); };

  /* ── 말풍선: 한 글자씩 ── */
  let sayT = 0, full = '';
  const type = (node, line) => { clearInterval(sayT); let i = 0; full = line; node.textContent = ''; sayT = setInterval(() => { i += 1; node.textContent = line.slice(0, i); if (i >= line.length) clearInterval(sayT); }, 26); };
  UI.say = (name, line, spec) => { const s = $('#say'); s.innerHTML = ''; if (spec) s.appendChild(faceOf(spec, 84)); const p = el('p'), tx = el('div', 'tx', `<b>${esc(name)}</b>`); tx.appendChild(p); s.append(tx, el('i', 'more')); type(p, line); window.SND?.talk(line, name); s.classList.add('in'); UI.saying = true; document.body.classList.add('saying'); };
  UI.sayClose = () => { if (!UI.saying) return false; const p = $('#say p'); if (p && p.textContent.length < full.length) { clearInterval(sayT); p.textContent = full; return true; } UI.saying = false; clearInterval(sayT); $('#say').classList.remove('in'); document.body.classList.remove('saying'); const f = UI.after; UI.after = null; f?.(); return true; };
  UI.toast = msg => { $('.toast')?.remove(); const t = el('div', 'toast', esc(msg)); document.body.appendChild(t); requestAnimationFrame(() => t.classList.add('in')); setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 300); }, 2400); };
  UI.banner = (big, small, lit, col) => { $('.banner')?.remove(); const b = el('div', 'banner' + (lit ? ' lit' : ''), `<small>${esc(small)}</small><b>${esc(big)}</b>`); if (lit) b.prepend(icon('star', 3)); if (col) { b.classList.add('zone'); b.style.setProperty('--zc', col); } document.body.appendChild(b); requestAnimationFrame(() => b.classList.add('in')); setTimeout(() => { b.classList.remove('in'); setTimeout(() => b.remove(), 500); }, lit ? 3600 : 2400); };
  UI.fade = on => new Promise(r => { $('#fade').classList.toggle('in', on); setTimeout(r, 340); });

  /* ── 한 회의 탐험: 체험물과 자물쇠를 마치면 불이 켜진다 ── */
  const bid = (p, b) => p.id + ':' + p.books.indexOf(b);
  UI.toyOf = p => p.books.find(b => b.open?.type === 'toy'); UI.locksOf = p => p.books.filter(b => b.state === 'ready' && b.kind === 'lock' && !b.extra);
  UI.toyDone = p => { const b = UI.toyOf(p); if (!b) return false; const d = UI.store?.get('toys', bid(p, b)) || []; return [0, 1, 2].every(i => d[i]); };
  UI.bookDone = (p, b) => { const g = k => UI.store?.get(k, bid(p, b)); if (b.state !== 'ready') return false; return b.open?.type === 'toy' ? UI.toyDone(p) : b.kind === 'lock' ? !!g('solved') : b.kind === 'note' ? (g('notes') || []).some(v => v && v.trim()) : !!g('seen'); };
  UI.placeLit = p => !!UI.toyOf(p) && UI.toyDone(p) && UI.locksOf(p).every(b => UI.bookDone(p, b));

  /* ── 자료 보기 ── */
  function viewer(title, src, isVideo) { const box = el('div', 'viewer'), url = encodeURI(src), bar = el('div', 'viewer-bar', `<b>${esc(title)}</b><a class="btn sm" href="${url}" target="_blank" rel="noopener">새 창으로</a>`), close = modal(box, 'wide'); bar.appendChild(xbtn(close)); box.append(bar, isVideo ? Object.assign(el('video'), { src: url, controls: true, playsInline: true }) : Object.assign(el('iframe'), { src: url, title })); }

  UI.book = (place, book) => {
    const o = book.open, id = bid(place, book); if (book.state !== 'ready' || !o) return memoCard(place, book);
    if (o.type === 'toy') return toy(place, book, id); if (o.type === 'story') return story(place, book, id); if (o.type === 'lock') return lock(place, book, id); if (o.type === 'note') return note(place, book, id);
    UI.store?.set('seen', id, 1); if (o.type === 'link') window.open(o.url, '_blank', 'noopener'); else viewer(book.title, o.src, o.type === 'video');
  };
  const memoCard = (p, b) => { const box = el('div', 'sheet card'), close = modal(box); box.append(xbtn(close), el('div', '', `<p class="kicker">${esc(p.no)} · 선생님 메모</p><h2>${esc(b.title)}</h2><p>${esc(b.text)}</p>${b.from ? `<p class="fine">${esc(b.from)}</p>` : ''}<p class="fine">아직 자료가 들어 있지 않아요. "${esc(p.dir)}" 폴더에 넣을 수 있어요.</p>`)); };
  const teacherMemo = b => document.body.classList.contains('teacher') && b.memo ? `<p class="memoline">구상 메모 · ${esc(b.memo)}</p>` : '';

  /* 이야기: 그림 한 장씩 */
  function story(p, b, id) {
    const box = el('div', 'sheet story'), close = modal(box, '', { firm: true }), t = b.open.tale; let i = 0; box.innerHTML = `<div class="pic"></div><div class="tale"><div class="fc"></div><div><b>${esc(p.keeper.name)}</b><p></p></div></div>${teacherMemo(b)}<footer><span class="pips">${t.map(() => '<i></i>').join('')}</span><button class="btn main">다음</button></footer>`; box.appendChild(xbtn(close)); $('.fc', box).append(faceOf({ name: p.keeper.name }, 64));
    const show = () => { const pic = $('.pic', box); pic.innerHTML = ''; pic.append(TOYS.still(p.id, Math.min(2, i))); type($('.tale p', box), t[i]); window.SND?.talk(t[i], p.keeper.name); $$('.pips i', box).forEach((d, k) => d.className = k <= i ? 'on' : ''); $('footer .btn', box).textContent = i < t.length - 1 ? '다음' : '알겠어요!'; };
    $('footer .btn', box).onclick = () => { const q = $('.tale p', box); if (q.textContent.length < t[i].length) { clearInterval(sayT); q.textContent = t[i]; return; } if (i < t.length - 1) { i++; snd('pop'); show(); } else { UI.store?.set('seen', id, 1); close(); } }; box.go = () => $('footer .btn', box).click(); UI.store?.set('seen', id, 1); show();
  }

  /* 만지는 체험물 */
  function toy(p, b, id) {
    const T = TOYS[p.id], s = T.init(); let had = [...(UI.store?.get('toys', id) || [])], raf = 0, alive = true, last = performance.now(), queue = '';
    const box = el('div', 'sheet toy'), close = modal(box, '', { firm: true, stop: () => { alive = false; cancelAnimationFrame(raf); clearInterval(sayT); } });
    box.innerHTML = `<header><p class="kicker">${esc(p.name)}</p><h2>${esc(T.name)}</h2></header><div class="cols"><div class="stage"><canvas></canvas></div><ol class="goals">${T.goals.map((g, i) => `<li data-i="${i}"><i></i><span>${esc(g)}</span></li>`).join('')}</ol><div class="tale"><div class="fc"></div><div><b>${esc(p.keeper.name)}</b><p></p></div></div><div class="btns"></div></div>`; box.appendChild(xbtn(close)); $('.fc', box).append(faceOf({ name: p.keeper.name }, 56));
    /* 원래 있던 활동(트러스 3D 실험실과 사용법 영상)은 그대로 이어서 연다 */
    const more = p.books.filter(k => k.state === 'ready' && !k.teacher && ['page', 'video'].includes(k.open?.type)); if (more.length) { const d = el('div', 'labs', `<b>${p.id === 'truss' ? '더 크게 지어 보기' : '더 깊이 해 보기'}</b>`); more.forEach(k => { const e = el('button', 'btn sm', esc(k.title)); e.onclick = () => UI.book(p, k); d.appendChild(e); }); $('.goals', box).appendChild(d); }
    const cv = $('canvas', box), bt = $('.btns', box), say = m => { queue = m; type($('.tale p', box), m); window.SND?.talk(m, p.keeper.name); };
    const goals = () => { const n = [0, 1, 2].findIndex(i => !had[i]); $$('.goals li', box).forEach((l, i) => l.className = had[i] ? 'done' : i === n ? 'now' : ''); };
    const api = { say, pop: () => snd('pop'), no: () => { snd('no'); shake($('.stage', box)); }, has: i => !!had[i], done(i) { if (had[i]) return; had[i] = 1; UI.store?.set('toys', id, [0, 1, 2].map(k => had[k] ? 1 : 0)); snd('done'); goals(); $(`.goals li[data-i="${i}"]`, box).classList.add('hit'); if ([0, 1, 2].every(k => had[k])) finish(); } };
    const btns = () => { bt.innerHTML = ''; for (const x of T.btns(s)) { if (x.br) bt.appendChild(el('i', 'br')); const e = el('button', 'btn sm' + (x.main ? ' main' : '') + (x.on ? ' on' : ''), esc(x.label)); e.disabled = !!x.off; e.onclick = () => { T.press(s, x.k, api); snd(x.main ? 'pop' : 'step', 1); btns(); }; bt.appendChild(e); } };
    const finish = () => setTimeout(() => { if (!alive || $('.fin', box)) return; const lk = UI.locksOf(p).find(l => !UI.bookDone(p, l)), f = el('div', 'fin', `<b>미션 완료!</b><span>${lk ? '이제 자물쇠를 열면 이 집에 불이 켜져요.' : '모두 해냈어요.'}</span>`), g = el('button', 'btn main', lk ? '자물쇠 열러 가기' : '돌아가기'); g.prepend(icon(lk ? 'lock' : 'star', 2)); g.onclick = () => { close(); if (lk) setTimeout(() => UI.book(p, lk), 220); }; f.appendChild(g); box.appendChild(f); f.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 900);
    cv.onpointerdown = e => { const r = cv.getBoundingClientRect(); T.tap?.(s, (e.clientX - r.left) / r.width * 240, (e.clientY - r.top) / r.height * 140, api); btns(); };
    const loop = now => { if (!alive) return; const dt = Math.min(.05, (now - last) / 1000); last = now; const ch = T.tick?.(s, dt, api); TOYS.paint(cv, p.id, s, now / 1000); if (loop.ch && !ch) btns(); loop.ch = ch; raf = requestAnimationFrame(loop); };
    goals(); btns(); say(T.intro); loop(last); UI.toy = { s, T, api, btns, box }; if ([0, 1, 2].every(k => had[k])) finish();
  }

  /* 자물쇠 */
  const norm = v => String(v).replace(/\s|개|번|명|쌍|㎡|m²|m2|%|약|점/gi, '').toLowerCase();
  const padlock = open => { const c = PX.make(40, 46, P => { const y = open ? -5 : 0; P.r(9, 8 + y, 4, 16, '#2f2b2a').r(27, 8 + y, 4, open ? 9 : 16, '#2f2b2a').r(12, 5 + y, 16, 4, '#2f2b2a').r(10, 9 + y, 2, 14, '#b8b09c').r(28, 9 + y, 2, open ? 7 : 14, '#8f8978').r(13, 6 + y, 14, 2, '#d5cfba'); P.r(4, 20, 32, 24, '#2f2b2a').r(5, 21, 30, 22, '#e8b84a').r(5, 21, 30, 2, '#ffe39a').r(5, 40, 30, 3, '#c98a2b').r(32, 23, 3, 17, '#d29a34').ell(20, 30, 4, 4, '#2f2b2a').r(19, 32, 3, 7, '#2f2b2a'); }); c.className = 'pix'; c.style.width = '100px'; return c; };
  function lock(p, b, id) {
    const o = b.open, box = el('div', 'sheet lock'), close = modal(box); let miss = 0; box.innerHTML = `<div class="pad"></div><div class="body"><p class="kicker">${esc(p.name)}의 자물쇠</p><h2>${esc(b.title)}</h2><p class="q">${frac(o.q)}</p><div class="answer"><input type="text" maxlength="12" aria-label="답" placeholder="${/\//.test(o.answer) ? '답 (3/5처럼 쓰기)' : '답'}" autocomplete="off"><button class="btn main">열쇠 돌리기</button></div><p class="hint" hidden></p><div class="why" hidden><b>열렸다!</b><p>${frac(o.why || '')}</p><button class="btn main">좋아요</button></div>${teacherMemo(b)}</div>`; box.appendChild(xbtn(close));
    const inp = $('input', box), hint = $('.hint', box), why = $('.why', box), pad = $('.pad', box), ok = () => { pad.replaceChildren(padlock(true)); why.hidden = false; hint.hidden = true; $('.answer', box).hidden = true; box.classList.add('solved'); }; pad.append(padlock(false)); $('.why .btn', box).onclick = close;
    const go = () => { if (!inp.value.trim()) { inp.focus(); return; } if (norm(inp.value) === norm(o.answer)) { UI.store?.set('solved', id, 1); snd('done'); ok(); } else { snd('no'); shake(box); hint.hidden = false; hint.innerHTML = ++miss < 2 ? '아직 안 열려요. 다시 생각해 볼까요?' : '힌트 · ' + frac(o.hint || ''); inp.select(); } };
    $('.answer .btn', box).onclick = go; inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go(); if (e.key === 'Escape') close(); }; if (UI.store?.get('solved', id)) ok(); else if (!document.body.classList.contains('touch')) setTimeout(() => inp.focus(), 240);
  }

  /* 수첩 */
  function note(p, b, id) { const box = el('div', 'sheet notebook'), close = modal(box), v = UI.store?.get('notes', id) || []; box.append(xbtn(close), el('div', '', `<p class="kicker">${esc(p.name)}</p><h2>${esc(b.title)}</h2>` + b.open.fields.map((f, i) => `<label><span>${esc(f)}</span><textarea rows="2" data-i="${i}">${esc(v[i] || '')}</textarea></label>`).join('') + `<p class="fine">${window.SYNC?.on ? '적은 글은 이 기기에 저장되고, 선생님 기록장으로도 보내집니다.' : '적은 글은 이 기기에만 남습니다.'} 이름이나 학교는 적지 마세요.</p>${teacherMemo(b)}`)); if (UI.boardOn?.(document.body.classList.contains('teacher')) && !p.sealed) { const s = el('button', 'btn sm', '나눔판에서 친구들과 나누기'); s.style.marginTop = '14px'; s.onclick = () => { close(); setTimeout(() => UI.board(p), 220); }; box.lastChild.append(s); } box.oninput = () => UI.store?.set('notes', id, $$('textarea', box).map(t => t.value)); box.onkeydown = e => { if (e.key !== 'Escape') e.stopPropagation(); }; }

  /* ── 숨은 비밀 ── */
  const copy = (src, w) => { const c = PX.cv(src.width, src.height); PX.ctx(c).drawImage(src, 0, 0); c.className = 'pix'; c.style.width = w + 'px'; return c; };
  UI.egg = (e, n, first) => { const box = el('div', 'sheet egg'), close = modal(box), all = EGGS.list.length; box.append(xbtn(close), copy(e.c, 96), el('div', '', `<p class="kicker">${first ? '비밀을 찾았어요!' : '숨은 비밀'} · ${n} / ${all}</p><h2>${esc(e.name)}</h2><p>${frac(e.text)}</p>${first && n === all ? '<p class="memoline">비밀을 모두 찾았어요! 하늘을 올려다보세요. 무지개가 떴어요.</p>' : ''}`)); };

  /* ── 차시 폴더 ── 한 차시 = 폴더 하나. 폴더를 열면 그 차시 것만 보인다 ── */
  const zoneCol = p => TILE.ZC[p.act].c, baseOf = p => W.acts.find(a => a.id === p.act)?.base || '';
  const island = (c, p, lit, shut) => setTimeout(() => { if (!c.isConnected) return; const s = TILE.shot(p.id, lit, shut), w = 300, h = 236, o = PX.cv(w, h); PX.ctx(o).drawImage(s, (s.width - w) / 2, 84, w, h, 0, 0, w, h); o.className = 'pix'; c.replaceChildren(o); }, 30 + W.places.indexOf(p) * 45);
  const KIND = { story: '이야기', lab: '실험', lock: '자물쇠', note: '수첩', guide: '선생님' };
  UI.atlas = ({ teacher, isOpen, here, eggs = {}, look, next, first = 'map' }) => {
    const box = el('div', 'sheet atlas'), close = modal(box, 'wide'), body = el('div'); box.append(xbtn(close), body); const go = p => { close(); UI.on.travel?.(p.id); };
    /* 전체 지도: 섬이 놓인 모양 그대로. 좁은 화면에서는 위에서 아래로 내려가는 지도로 바뀐다 */
    const chart = () => { const st = UI.progress(teacher), F = TILE.FARP, tall = matchMedia('(max-width: 680px)').matches, at = {}, m = el('div', 'chart' + (tall ? ' tall' : ''));
      for (const [id, [x, y]] of Object.entries(TILE.GRID)) { const a = (x - y) / F, b = (x + y) / 2 / F; at[id] = tall ? [(b + 1) / 4, (a + .44) / 7] : [(a + .5) / 7, (b + .87) / 4.1]; }
      const pct = v => (v * 100).toFixed(2), seen = new Set(), lines = []; for (const [a, ls] of Object.entries(TILE.LINKS)) for (const b of Object.values(ls)) { const k = [a, b].sort().join(); if (seen.has(k)) continue; seen.add(k); const no = a === 'gap' || b === 'gap', [x1, y1] = at[a], [x2, y2] = at[b], p = `x1="${pct(x1)}" y1="${pct(y1)}" x2="${pct(x2)}" y2="${pct(y2)}"`; lines.push(`<line class="edge" ${p}/><line class="${no ? 'cut' : 'plank'}" ${p}/>`); }
      m.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines.join('')}</svg>`; const spots = [];
      const spot = (id, p) => { const lit = p ? UI.placeLit(p) : true, ok = id === 'gap' ? false : !p || isOpen(p), b = el('button', 'isle' + (lit && p ? ' lit' : '') + (here === id ? ' here' : '') + (ok ? '' : ' shut') + (next === id && here !== id ? ' next' : '')), im = el('span', 'im'), nm = p ? p.name : id === 'home' ? '하늘 나루' : W.gap.name; b.style.left = pct(at[id][0]) + '%'; b.style.top = pct(at[id][1]) + '%'; b.style.setProperty('--zc', TILE.ZC[TILE.ZONE[id]].c); b.disabled = !ok || here === id;
        b.append(im, el('span', 'nm', `${p ? `<small>${esc(p.tag)}</small>` : ''}<b>${esc(nm)}</b>`)); if (lit && p) b.append(icon('star', 2)); if (here === id) { const me = crit(look || { job: W.jobs[0].id }, 1, 0, 1, 30); me.classList.add('me'); b.append(me); } b.append(el('em', 'pals')); b.title = here === id ? '지금 여기 있어요' : ok ? nm + '(으)로 가기' : id === 'gap' ? '다른 수업의 섬이에요' : '아직 갈 수 없어요'; b.onclick = () => { snd('open'); close(); UI.on.travel?.(id); }; m.append(b); spots.push([id, b]); setTimeout(() => { if (!im.isConnected) return; const s = TILE.shot(id, lit, !ok), o = PX.cv(444, 400); PX.ctx(o).drawImage(s, 0, 50, 444, 400, 0, 0, 444, 400); o.className = 'pix'; im.replaceChildren(o); }, 30 + spots.length * 40); };
      spot('home'); for (const p of W.places) if (at[p.id]) spot(p.id, p); spot('gap');
      const count = () => { if (!m.isConnected) return clearInterval(tm); for (const [id, b] of spots) { const n = UI.pals?.count(id) || 0, e = $('.pals', b); e.textContent = n ? '친구 ' + n : ''; e.hidden = !n; } }, tm = setInterval(count, 1500);
      const lg = el('p', 'legend', W.acts.filter(a => TILE.ZC[a.id]).map(a => `<span><i style="background:${TILE.ZC[a.id].c}"></i>${esc(a.isle)}</span>`).join(''));
      body.replaceChildren(el('header', '', `<p class="kicker">${esc(W.sub)}</p><h2>전체 지도</h2><p class="fine">섬을 누르면 바로 갈 수 있어요. 불 밝힌 차시 <b>${st.lit} / ${st.places}</b></p>`), tabs('map'), m, lg); count(); box.closest('.modal').scrollTop = 0; };
    const tabs = on => { const n = el('nav', 'mtabs'); for (const [k, ic, t, f] of [['map', 'map', '지도', chart], ['folders', 'book', '차시 폴더', shelf]]) { const b = el('button', k === on ? 'on' : ''); b.append(icon(ic, 2), el('span', '', t)); b.setAttribute('aria-pressed', k === on); b.onclick = () => { if (k !== on) { snd('pop'); f(); } }; n.append(b); } return n; };
    /* 폴더 목록 */
    const shelf = () => { const st = UI.progress(teacher), list = el('div', 'folders'); body.replaceChildren(el('header', '', `<p class="kicker">${esc(W.sub)}</p><h2>차시 폴더</h2><p class="fine">폴더 하나에 한 차시가 들어 있어요. 불 밝힌 차시 <b>${st.lit} / ${st.places}</b></p>`), tabs('folders'), list);
      for (const p of W.places) { const lit = UI.placeLit(p), ok = isOpen(p), b = el('button', 'folder' + (lit ? ' lit' : '') + (here === p.id ? ' here' : '') + (ok ? '' : ' shut')), im = el('span', 'im'); b.style.setProperty('--zc', zoneCol(p)); b.append(el('span', 'tab', esc(p.tag)), im, el('span', 'cap', `<b>${esc(p.name)}</b><small>${esc(p.no)} · ${esc(baseOf(p))}</small>`)); if (lit) b.append(icon('star', 2)); const pn = UI.pals?.count(p.id); if (pn) $('.cap', b).append(el('em', 'pals', `친구 ${pn}명`)); b.disabled = !ok; b.onclick = () => { snd('open'); folder(p); }; list.append(b); island(im, p, lit, !ok); }
      const eg = el('div', 'eggs', `<span>숨은 비밀 <b>${Object.keys(eggs).length} / ${EGGS.list.length}</b></span>`); EGGS.list.forEach(e => { const b = el('button', eggs[e.id] ? 'got' : ''); b.append(copy(e.c, 32)); b.disabled = !eggs[e.id]; b.title = eggs[e.id] ? e.name : '아직 못 찾았어요'; b.onclick = () => UI.egg(e, Object.keys(eggs).length); eg.appendChild(b); }); body.append(eg); box.closest('.modal').scrollTop = 0; };
    /* 폴더 하나 */
    const folder = p => { const lit = UI.placeLit(p), went = !!UI.store?.get('visited', p.id), all = W.places.filter(isOpen), i = all.indexOf(p), pg = el('div', 'inside'), im = el('div', 'im'), tx = el('div', 'tx'), nav = el('nav', 'foldnav'); pg.style.setProperty('--zc', zoneCol(p));
      const back = el('button', 'btn sm', '← 폴더 목록'); back.onclick = shelf; nav.append(back); for (const q of all) { const t = el('button', q === p ? 'on' : '', esc(q.tag)); t.style.setProperty('--zc', zoneCol(q)); t.onclick = () => { snd('pop'); folder(q); }; nav.append(t); }
      tx.innerHTML = `<p class="kicker">${esc(p.no)} · ${esc(p.date)}</p><h2>${esc(p.name)}</h2><p class="lesson">${esc(p.lesson)}</p><p class="math">${(p.math || []).map(m => `<span>${esc(m)}</span>`).join('')}</p><p class="riddle">${esc(p.riddle || '')}</p>`; const btn = el('button', 'btn main big', went ? '이 차시로 가기' : '이 차시 시작하기'); btn.onclick = () => go(p); tx.append(btn); if (UI.boardOn?.(teacher) && !p.sealed && (went || teacher)) { const bd = el('button', 'btn', '나눔판'); bd.prepend(icon('talk', 2)); bd.style.marginLeft = '14px'; bd.onclick = () => UI.board(p); tx.append(bd); }
      const ul = el('div', 'files'), sort = k => ({ story: 0, toy: 1, lock: 2, note: 3 }[k.open?.type] ?? 4); for (const k of p.books.filter(k => teacher || (k.state === 'ready' && !k.teacher)).sort((x, y) => sort(x) - sort(y))) { const toy = k.open?.type === 'toy', done = UI.bookDone(p, k), n = toy ? (UI.store?.get('toys', bid(p, k)) || []).filter(Boolean).length : 0, r = el('button', 'file' + (done ? ' done' : '') + (k.state === 'ready' ? '' : ' none'), `<span>${toy ? '체험' : KIND[k.kind] || '자료'}</span><b>${esc(k.title)}</b><small>${k.state !== 'ready' ? '자료 없음' : done ? '마침' : toy ? `미션 ${n}/3` : k.teacher ? '선생님만' : ''}</small>`); r.disabled = !(teacher || went); r.onclick = () => UI.book(p, k); ul.append(r); }
      pg.append(el('span', 'tab', esc(p.tag)), im, tx, el('div', 'has', '<p class="kicker">이 폴더에 든 것</p>')); pg.lastChild.append(ul); if (!went && !teacher) pg.lastChild.append(el('p', 'fine', '섬에 가서 집 안으로 들어가면 하나씩 열려요.')); if (teacher) pg.lastChild.append(el('p', 'fine', '파일이 있는 곳 · ' + esc(p.dir))); body.replaceChildren(nav, pg); island(im, p, lit, false); box.closest('.modal').scrollTop = 0; };
    first === 'folders' ? shelf() : chart();
  };

  /* ── 탐험 기록 ── */
  UI.progress = teacher => { const g = (k, id) => UI.store?.get(k, id), per = W.places.filter(p => !p.sealed).map(p => { const t = UI.toyOf(p), d = t ? (g('toys', bid(p, t)) || []) : []; const rd = p.books.filter(b => b.state === 'ready' && (teacher || !b.teacher)); return { p, visited: !!g('visited', p.id), lit: UI.placeLit(p), toys: d.filter(Boolean).length, seen: rd.filter(b => g('seen', bid(p, b))).length, locks: UI.locksOf(p).length, solved: rd.filter(b => b.kind === 'lock' && g('solved', bid(p, b))).length, notes: rd.filter(b => b.kind === 'note' && UI.bookDone(p, b)).length, memo: g('memo', p.id) || '' }; }), sum = k => per.reduce((a, x) => a + x[k], 0); return { per, visited: per.filter(x => x.visited).length, lit: per.filter(x => x.lit).length, places: per.length, seen: sum('seen'), toys: sum('toys'), solved: sum('solved'), wrote: sum('notes') + per.filter(x => x.memo.trim()).length }; };
  UI.record = ({ me, look, teacher }) => {
    const box = el('div', 'sheet record'), close = modal(box, 'wide'), st = UI.progress(teacher), j = jobOf(look.job), S = window.SYNC; box.appendChild(xbtn(close)); const head = el('header', 'rec-head'); head.append(crit({ job: look.job }, 1, 0, 2), el('div', '', `<p class="kicker">탐험 기록</p><h2>${esc(me?.nick || j.name)}</h2><p class="fine">${esc([me?.team, j.name + ' · ' + j.role].filter(Boolean).join(' · '))}</p>`), el('div', 'sums', `<span><b>${st.lit}</b>불 밝힌 집</span><span><b>${st.toys}</b>마친 미션</span><span><b>${st.solved}</b>연 자물쇠</span><span><b>${st.wrote}</b>쓴 글</span>`));
    const sync = el('div', 'sync'), paintSync = () => { if (!S?.on) { sync.innerHTML = '<i class="dot"></i><span>이 기기에만 저장하고 있어요.</span>'; return; } const n = S.pending(), t = S.last ? new Date(S.last).toTimeString().slice(0, 5) : ''; sync.innerHTML = `<i class="dot ${S.fail ? 'bad' : n ? 'wait' : 'ok'}"></i><span>${S.fail ? '선생님 기록장에 보내지 못했어요. 인터넷을 확인해 주세요.' : n ? `선생님 기록장으로 보내는 중 · ${n}건` : t ? `선생님 기록장에 보냈어요 · ${t}` : '선생님 기록장과 이어져 있어요.'}</span><button class="btn sm">지금 보내기</button>`; $('button', sync).onclick = () => S.now(); }; paintSync(); if (S) S.onchange = () => sync.isConnected && paintSync();
    const list = el('div', 'reclist'); for (const x of st.per) { const r = el('article', 'rec' + (x.lit ? ' lit' : x.visited ? '' : ' shut')); r.innerHTML = `<div class="top"><span class="no">${esc(x.p.tag)}</span><b>${esc(x.p.name)}</b><span class="chips"><em class="${x.toys === 3 ? 'done' : ''}">미션 ${x.toys}/3</em><em class="${x.solved ? 'done' : ''}">자물쇠</em><em class="${x.notes ? 'done' : ''}">수첩</em></span></div>${x.visited ? `<textarea rows="2" maxlength="600" placeholder="소감 — 알게 된 것, 궁금해진 것">${esc(x.memo)}</textarea>` : ''}`; const ta = $('textarea', r); if (ta) ta.oninput = () => UI.store?.set('memo', x.p.id, ta.value); r.style.setProperty('--zc', zoneCol(x.p)); list.appendChild(r); } list.onkeydown = e => { if (e.key !== 'Escape') e.stopPropagation(); }; box.append(head, sync, list);
  };

  /* ── 설정 ── */
  UI.settings = s => {
    const box = el('div', 'sheet settings'), close = modal(box), tog = (k, on, b, t) => `<label class="tog"><input type="checkbox" data-k="${k}" ${on ? 'checked' : ''}><i></i><span><b>${b}</b><small>${t}</small></span></label>`; box.append(xbtn(close), el('div', '', `<h2>설정</h2>${tog('sound', s.sound !== false, '소리', '배경음과 효과음을 켭니다.')}<div class="seg"><b>하늘</b><span>${[['auto', '시계 따라'], ['day', '낮'], ['dusk', '노을'], ['night', '밤']].map(([k, n]) => `<button data-sky="${k}" aria-pressed="${(s.sky || 'auto') === k}">${n}</button>`).join('')}</span></div>${tog('teacher', s.teacher, '선생님 보기', '발표자료와 구상 메모, 운영 안내가 함께 보입니다.')}${tog('lite', s.lite, '가볍게 보기', '꽃잎·연기·빛을 줄입니다. 기기가 느릴 때.')}<div class="row"><button class="btn sm" data-a="job">다시 꾸미기</button><button class="btn sm" data-a="home">섬 입구로</button><button class="btn sm" data-a="reset">기록 지우기</button></div><p class="fine">${window.SYNC?.on ? '기록은 이 기기에 저장되고, 선생님의 구글 시트로도 보내집니다.' : '기록은 이 기기에만 저장됩니다.'}</p>`));
    box.onchange = e => { const k = e.target.dataset.k; if (k) UI.on.setting?.(k, e.target.checked); }; box.onclick = e => { const k = e.target.dataset?.sky; if (k) { UI.on.setting?.('sky', k); $$('[data-sky]', box).forEach(b => b.setAttribute('aria-pressed', b.dataset.sky === k)); snd('pop'); return; } const a = e.target.dataset?.a; if (!a) return; if (a === 'reset' && !e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = '정말 지울까요?'; e.target.classList.add('main'); return; } close(); UI.on.setting?.(a, true); };
  };

  /* ── 단추와 터치 ── */
  for (const [id, k, name, ev] of [['btnMap', 'map', '지도', 'atlas'], ['btnTalk', 'talk', '나눔', 'board'], ['btnPal', 'pals', '친구', 'pals'], ['btnRec', 'pen', '기록', 'record'], ['btnSnd', 'note', '소리', 'sound'], ['btnSet', 'gear', '설정', 'settingsOpen']]) { const b = $('#' + id); b.append(icon(k, 2), el('span', '', name)); b.setAttribute('aria-label', name); b.addEventListener('click', e => { e.currentTarget.blur(); UI.on[ev]?.(); }); }
  { const n = el('em'); n.hidden = true; $('#btnPal').append(n); }
  UI.soundIcon = on => $('#btnSnd canvas').replaceWith(icon(on ? 'note' : 'mute', 2));
  const pad = $('#pad'), knob = $('#pad i'); let pid = null, cx = 0, cy = 0;
  const move = e => { const dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy), m = 38, k = d > m ? m / d : 1; knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`; UI.stick.x = d < 8 ? 0 : dx * k / m; UI.stick.y = d < 8 ? 0 : dy * k / m; };
  pad.addEventListener('pointerdown', e => { pid = e.pointerId; pad.setPointerCapture(pid); const r = pad.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; pad.classList.add('on'); move(e); e.preventDefault(); }); pad.addEventListener('pointermove', e => { if (e.pointerId === pid) move(e); });
  const up = e => { if (e.pointerId !== pid) return; pid = null; UI.stick.x = UI.stick.y = 0; knob.style.transform = ''; pad.classList.remove('on'); }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  $('#act').addEventListener('click', () => UI.on.act?.()); $('#say').addEventListener('click', () => UI.on.act?.());
  const touch = () => document.body.classList.toggle('touch', matchMedia('(pointer: coarse)').matches || innerWidth < 640); touch(); addEventListener('resize', touch);
})();

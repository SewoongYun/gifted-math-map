/* 화면 위 꾸밈: 책 모양 창, 단추, 첫 화면, 직업 고르기, 책 펼치기, 분류표 */
(() => {
  const W = window.WORLD, $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const STATE = { ready: '펼친 책', planned: '덮인 책', empty: '빈 받침' };

  /* ── 도트 틀: 작은 그림 한 장을 아홉 조각으로 늘려 쓴다 ── */
  const nine = (n, r, f) => {
    const S = 3, c = PX.cv(n * S, n * S), q = PX.ctx(c);
    const out = (x, y) => { if (x < 0 || y < 0 || x >= n || y >= n) return true; const dx = Math.min(x, n - 1 - x), dy = Math.min(y, n - 1 - y); return dx + dy < r; };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (out(x, y)) continue;
      const edge = out(x - 1, y) || out(x + 1, y) || out(x, y - 1) || out(x, y + 1), k = Math.min(x, y, n - 1 - x, n - 1 - y), tl = x < n / 2 && y < n / 2 || (y <= k && x < n - 1 - k) || (x <= k && y < n - 1 - k);
      const col = f({ x, y, n, k, edge, tl, top: y === k && x >= k && x <= n - 1 - k, bot: n - 1 - y === k && x >= k && x <= n - 1 - k, corner: Math.min(x, n - 1 - x) < 4 && Math.min(y, n - 1 - y) < 4 });
      if (col) { q.fillStyle = col; q.fillRect(x * S, y * S, S, S); }
    }
    return 'url(' + c.toDataURL() + ')';
  };
  /* 숲속 책 느낌: 초록 가죽 표지 · 크림색 종이 · 호박색 단추 · 나무 · 산호색 닫기, 모서리에 잎 덩굴과 책갈피 끈 */
  const INK = '#24180f', rs = document.documentElement.style;
  rs.setProperty('--f-tome', nine(13, 2, o => o.edge ? INK : o.k <= 2 ? (o.corner && o.k === 1 ? '#f0c257' : o.corner && o.k === 2 ? '#b8862c' : o.tl ? (o.k === 1 ? '#5b4a80' : '#46396a') : (o.k === 1 ? '#352a55' : '#271f40')) : o.k === 3 ? (o.tl ? '#e9b949' : '#b8862c') : o.k === 4 && o.top ? '#e6d3a3' : '#f4e7c5'));
  rs.setProperty('--f-plate', nine(9, 2, o => o.edge ? INK : o.k === 1 && o.top ? '#5e4d86' : o.y >= o.n - 3 ? '#1f1933' : '#2f2750'));
  rs.setProperty('--f-paper', nine(9, 2, o => o.edge ? '#a8875a' : o.k === 1 && o.top ? '#fffaf0' : o.y >= o.n - 3 ? '#dcc590' : '#f6e8c4'));
  rs.setProperty('--f-inset', nine(9, 1, o => o.edge ? '#b89a66' : o.k === 1 && o.top ? '#cdb680' : '#ecdcae'));
  rs.setProperty('--f-gold', nine(9, 2, o => o.edge ? INK : o.k === 1 && o.top ? '#ffd88a' : o.y >= o.n - 3 ? '#c9781f' : '#f2a33a'));
  rs.setProperty('--f-wine', nine(9, 2, o => o.edge ? INK : o.k === 1 && o.top ? '#b47a48' : o.y >= o.n - 3 ? '#5a341c' : '#87532d'));
  rs.setProperty('--f-teal', nine(9, 2, o => o.edge ? INK : o.k === 1 && o.top ? '#8fe3d8' : o.y >= o.n - 3 ? '#1d6560' : '#2f948b'));
  rs.setProperty('--f-coral', nine(9, 3, o => o.edge ? INK : o.k === 1 && o.top ? '#ffb39a' : o.y >= o.n - 3 ? '#b44a36' : '#e2674c'));
  /* 작은 도트 그림: 잎 덩굴과 책갈피 끈 */
  const dots = (rows, pal, flip) => { const S = 3, w = rows[0].length, c = PX.cv(w * S, rows.length * S), q = PX.ctx(c);
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (!pal[ch]) return; q.fillStyle = pal[ch]; q.fillRect((flip ? w - 1 - x : x) * S, y * S, S, S); })); return 'url(' + c.toDataURL() + ')'; };
  const VINE = ['..........LL....', '.........LGGL...', '...LL....LGGd...', '..LGGL..b.Ld....', '..LGGd.b........', '...Ld.b.....LL..', '....bb.....LGGL.', '..bb..bbbbbLGGd.', '.b...........Ld.', 'b...............'];
  const LEAF = { L: '#b5d64e', G: '#74a02c', d: '#4c7220', b: '#7a5530' };
  rs.setProperty('--vine', dots(VINE, LEAF)); rs.setProperty('--vine2', dots(VINE, LEAF, true));
  rs.setProperty('--ribbon', dots(['RRRRRRRRRRR', 'RhhhhhhhhR.', 'RRRRRRRRR..', 'RRRRRRRRR..', 'RRRRRRRRRR.', 'DDDDDDDDDDD'], { R: '#e2725e', h: '#f29a84', D: '#a9473a' }));

  const pic = (cv, k = 3, cls = 'pix') => { const c = PX.cv(cv.width, cv.height); PX.ctx(c).drawImage(cv, 0, 0); c.className = cls; c.style.width = cv.width * k + 'px'; c.style.height = cv.height * k + 'px'; return c; };
  const cover = (kind, k = 3) => { const cv = ART.A.cover(kind), c = pic(cv, k * (cv.k || 1), cv.smooth ? 'pix cover smooth' : 'pix cover'); return c; };
  const face = (sheet, k = 2) => { const [x, y, w, h] = SPR.FACE, c = PX.cv(w, h); PX.ctx(c).drawImage(sheet.d[0], x, y, w, h, 0, 0, w, h); const z = SPR.W / 50; return pic(c, (k - 1) / z, z > 1 ? 'pix face smooth' : 'pix face'); };

  const UI = window.UI = { stick: { x: 0, y: 0 }, busy: false, on: {}, store: null };
  const modals = [];
  const refresh = () => { UI.busy = modals.length > 0 || !$('#title').hidden || !$('#jobs').hidden; document.body.classList.toggle('busy', UI.busy); };
  function modal(node, cls = '') {
    const wrap = el('section', 'modal ' + cls); wrap.appendChild(node); document.body.appendChild(wrap); modals.push(wrap); refresh();
    requestAnimationFrame(() => wrap.classList.add('in'));
    const close = () => { const i = modals.indexOf(wrap); if (i < 0) return; modals.splice(i, 1); wrap.classList.remove('in'); setTimeout(() => wrap.remove(), 180); refresh(); UI.on.closed?.(); };
    wrap.addEventListener('pointerdown', e => { if (e.target === wrap) close(); });
    return close;
  }
  UI.closeTop = () => { const m = modals[modals.length - 1]; if (!m) return false; m.querySelector('[data-x]')?.click(); return true; };
  const xbtn = close => { const b = el('button', 'x', '<i></i>'); b.dataset.x = 1; b.setAttribute('aria-label', '닫기'); b.onclick = close; return b; };

  /* ── 첫 화면 ── */
  const jobOf = id => W.jobs.find(j => j.id === id) || W.jobs[0];
  UI.showTitle = saved => {
    const t = $('#title'), who = saved && (saved.me?.nick || jobOf(saved.look.job).name);
    t.innerHTML = `<div class="tome title-card">
      <p class="kicker">${esc(W.sub)}</p>
      <h1>${esc(W.title)}</h1>
      <p class="lead">${esc(W.intro)}</p>
      <div class="row">${saved ? `<button class="btn gold" data-go="resume">이어서 탐험 · ${esc(who)}</button><button class="btn wine" data-go="new">다시 꾸미기</button>` : '<button class="btn gold" data-go="new">탐험 시작</button>'}</div>
      <p class="keys"><span><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd> 걷기</span><span><kbd>Space</kbd> 말 걸기 · 들어가기</span><span><kbd>Q</kbd><kbd>E</kbd> 돌려 보기 · 끌어도 돼요</span><span><kbd>Z</kbd> 앉기 <kbd>X</kbd> 인사</span><span><kbd>M</kbd> 분류표</span></p>
    </div>`;
    t.hidden = false; refresh();
    t.onclick = e => { const g = e.target.closest('[data-go]'); if (!g) return; if (g.dataset.go === 'resume') { t.hidden = true; refresh(); UI.on.start?.(saved.look, saved.me); } else UI.pickJob(saved || {}); };
  };

  /* ── 직업 고르기 → 꾸미기 ── */
  let jobTimer = 0;
  const GROUPS = [['hair', '머리'], ['hairc', '머리색'], ['skin', '피부'], ['cloth', '옷'], ['color', '옷 색'], ['gear', '장비']];
  UI.pickJob = (cur = {}) => {
    const s = $('#jobs'); $('#title').hidden = true;
    let look = { job: W.jobs[0].id, ...(cur.look || {}) }; const me = { team: (W.teams || [''])[0], nick: '', ...(cur.me || {}) };
    let stopView = () => {};
    const done = () => { stopView(); clearInterval(jobTimer); s.hidden = true; refresh(); UI.on.start?.(look, me); };
    /* 1. 직업 */
    const step1 = () => {
      s.innerHTML = '<div class="tome jobs-card"><p class="kicker">탐험대 입단 · 1 / 2</p><h2>어떤 일을 맡을까요?</h2><p class="lead sm">직업은 모둠에서 맡는 일입니다. ' + (SPR.fixed ? '다음에서 이름표를 적어요.' : '겉모습은 다음에서 꾸며요.') + '</p><div class="jobs"></div><div class="row"><button class="btn gold" id="jobGo">' + (SPR.fixed ? '다음 · 이름표' : '다음 · 꾸미기') + '</button></div></div>';
      const grid = $('.jobs', s), cvs = [];
      W.jobs.forEach(j => { const b = el('button', 'job'), sheet = SPR.job(j.id), C3 = window.CRIT, c = C3 ? C3.snapshot({ job: j.id }, 260, 300) : pic(sheet.d[0], 2); c.style.width = c.style.height = ''; if (C3) c.className = 'pic3d'; cvs.push([c, sheet, !!C3]); b.dataset.id = j.id; b.append(c, el('b', '', esc(j.name) + (C3 ? ` <em>${esc(C3.animalName(j.id))}</em>` : '')), el('span', 'chip', esc(j.role)), el('small', '', esc(j.line))); grid.appendChild(b); });
      const mark = () => grid.querySelectorAll('.job').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === look.job));
      grid.onclick = e => { const b = e.target.closest('.job'); if (b && b.dataset.id !== look.job) { look = { job: b.dataset.id }; mark(); } };
      $('#jobGo', s).onclick = step2;
      clearInterval(jobTimer); let f = 0;
      jobTimer = setInterval(() => { f++; cvs.forEach(([c, sh, hi], i) => { if (hi) return; const on = W.jobs[i].id === look.job, q = PX.ctx(c); q.clearRect(0, 0, c.width, c.height); q.drawImage(on ? sh.d[f % 4] : (f % 17 === i ? sh.blink.d : sh.d[0]), 0, 0); }); }, 160);
      mark();
    };
    /* 2. 꾸미기 + 이름표 */
    const step2 = () => {
      const j = jobOf(look.job), base = SPR.JOBS[look.job], P = SPR.PARTS, teams = W.teams || [];
      s.innerHTML = `<div class="tome make-card">
        <div class="make-left"><p class="kicker">탐험대 입단 · 2 / 2</p><div class="stage"><canvas class="pix"></canvas></div><button class="btn paper sm" data-a="turn">돌려 보기</button>
          ${teams.length ? `<label class="field"><span>모둠</span><select id="meTeam">${teams.map(t => `<option${t === me.team ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>` : ''}
          <label class="field"><span>이름표</span><input id="meNick" maxlength="12" value="${esc(me.nick)}" placeholder="번호나 별명" autocomplete="off"></label>
          <p class="from">이름 대신 선생님이 정해 준 번호나 별명을 쓰세요.</p></div>
        <div class="make-right"><h2>${esc(j.name)} <span class="chip">${esc(j.role)}</span></h2><div class="opts"></div>
          <div class="row"><button class="btn paper sm" data-a="back">직업 다시</button><button class="btn paper sm" data-a="reset">기본 차림</button><button class="btn gold" data-a="go">출발</button></div></div></div>`;
      const opts = $('.opts', s), cv = $('.stage canvas', s); cv.width = SPR.W; cv.height = SPR.H;
      for (const [k, name] of GROUPS) { const row = el('div', 'opt', `<span>${name}</span>`), box = el('div', 'picks'); for (const [v, label] of P[k]) { const b = el('button', label[0] === '#' ? 'sw' : 'pick', label[0] === '#' ? '' : esc(label)); b.dataset.k = k; b.dataset.v = v; if (label[0] === '#') { b.style.setProperty('--c', label); b.setAttribute('aria-label', name); } box.appendChild(b); } row.appendChild(box); opts.appendChild(row); }
      if (SPR.fixed) { s.firstElementChild.classList.add('fixed'); const an = window.CRIT?.animalName(look.job); opts.innerHTML = (an ? `<p class="animal"><b>${esc(an)}</b> ${esc(j.name)}</p>` : '') + `<p class="jobline">${esc(j.line)}</p><p class="lead sm">직업마다 정해진 모습으로 탐험해요. 모둠과 이름표만 적고 출발하세요.</p><p class="lead sm tip">탐험 중에 <kbd>Z</kbd> 앉기 · <kbd>X</kbd> 인사를 할 수 있어요. 주민에게 인사하면 손을 흔들어 답해요.</p>`; $('[data-a="reset"]', s).hidden = true; }
      let sheet, dir = 0, f = 0, v3 = null; const DIRS = ['d', 'r', 'u', 'l'];
      if (SPR.fixed && window.CRIT) { const c3 = el('canvas', 'view3d'); cv.replaceWith(c3); $('.stage', s).classList.add('s3d'); $('[data-a="turn"]', s).textContent = '한 바퀴 돌려 보기'; $('.stage', s).appendChild(el('small', 'hint', '끌어서 돌려 봐요')); requestAnimationFrame(() => { v3 = window.CRIT.viewer(c3, look.job); stopView = () => { v3?.stop(); v3 = null; }; }); }
      const paint = () => { if (v3 || (SPR.fixed && window.CRIT)) return; const q = PX.ctx(cv); q.clearRect(0, 0, cv.width, cv.height); q.drawImage(sheet[DIRS[dir]][f % 4], 0, 0); };
      const apply = () => { sheet = SPR.look(look); opts.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', (look[b.dataset.k] ?? base[b.dataset.k]) === b.dataset.v)); paint(); };
      opts.onclick = e => { const b = e.target.closest('button'); if (!b) return; look[b.dataset.k] = b.dataset.v; apply(); };
      s.firstElementChild.onclick = e => {
        const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
        if (a === 'turn') { if (v3) v3.turn(); dir = (dir + 1) % 4; paint(); } else if (a === 'reset') { look = { job: look.job }; apply(); } else if (a === 'back') { stopView(); step1(); }
        else if (a === 'go') { const n = $('#meNick', s); me.nick = n.value.trim(); me.team = $('#meTeam', s)?.value || ''; if (!me.nick && window.SYNC?.on) { n.focus(); n.classList.remove('shake'); void n.offsetWidth; n.classList.add('shake'); UI.toast('이름표를 적어 주세요'); return; } done(); }
      };
      s.firstElementChild.onkeydown = e => e.stopPropagation();
      clearInterval(jobTimer); jobTimer = setInterval(() => { f++; paint(); }, 170); apply();
    };
    (cur.look ? step2 : step1)(); s.hidden = false; refresh();
  };

  /* ── 위쪽 상태 ── */
  UI.hud = (look, me, sheet) => { const j = jobOf(look.job), w = $('#who'); w.innerHTML = ''; let fc; if (window.CRIT) { fc = window.CRIT.snapshot({ job: look.job || 'hero' }, 128, 128, { face: true, yaw: .45 }); fc.className = 'face3d'; } else fc = face(sheet); w.append(fc, el('div', '', `<b>${esc(me?.nick || j.name)}</b><small>${esc(me?.nick ? j.name + ' · ' + j.role : j.role)}</small>`)); document.body.classList.add('playing'); };
  let whereKey = '';
  UI.where = (small, big) => { const k = small + '|' + big; if (k === whereKey) return; whereKey = k; $('#where').innerHTML = `<small>${esc(small)}</small><b>${esc(big)}</b>`; };

  /* ── 다가가면 뜨는 안내 ── */
  let promptKey = null;
  UI.prompt = p => {
    const box = $('#prompt'); if (!p) { if (promptKey !== null) { promptKey = null; box.classList.remove('in'); } return; }
    if (p.key === promptKey) return; promptKey = p.key;
    box.innerHTML = `${p.icon ? '<span class="ic"></span>' : ''}<div class="tx"><small>${esc(p.kicker || '')}</small><b>${esc(p.title)}</b>${p.text ? `<p>${esc(p.text)}</p>` : ''}</div><button class="btn ${p.off ? 'wine' : 'gold'} sm" ${p.off ? 'disabled' : ''}>${esc(p.btn)}${p.off ? '' : '<kbd>Space</kbd>'}</button>`;
    if (p.icon) $('.ic', box).appendChild(p.icon);
    $('button', box).onclick = () => UI.on.act?.(); box.classList.add('in');
  };

  /* ── 주민의 말 ── */
  let sayOpen = false;
  UI.say = (name, line, sheet) => { const s = $('#say'); s.innerHTML = ''; if (sheet) s.appendChild(face(sheet, 3)); s.appendChild(el('div', 'tx', `<b>${esc(name)}</b><p>${esc(line)}</p>`)); s.appendChild(el('i', 'more')); s.classList.add('in'); sayOpen = true; UI.saying = true; };
  UI.sayClose = () => { if (!sayOpen) return false; sayOpen = false; UI.saying = false; $('#say').classList.remove('in'); return true; };

  UI.toast = msg => { const t = el('div', 'toast', esc(msg)); document.body.appendChild(t); requestAnimationFrame(() => t.classList.add('in')); setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 300); }, 2200); };
  UI.banner = (big, small) => { document.querySelector('.banner')?.remove(); const b = el('div', 'banner', `<small>${esc(small)}</small><b>${esc(big)}</b>`); document.body.appendChild(b); requestAnimationFrame(() => b.classList.add('in')); setTimeout(() => { b.classList.remove('in'); setTimeout(() => b.remove(), 500); }, 2600); };
  UI.fade = on => new Promise(r => { $('#fade').classList.toggle('in', on); setTimeout(r, 320); });

  /* ── 자료 보기(화면 안에 띄움) ── */
  function viewer(title, src, isVideo) {
    const box = el('div', 'viewer'), url = encodeURI(src);
    const bar = el('div', 'viewer-bar', `<b>${esc(title)}</b><a class="btn paper sm" href="${url}" target="_blank" rel="noopener">새 창으로</a>`);
    const close = modal(box, 'wide'); bar.appendChild(xbtn(close)); box.appendChild(bar);
    box.appendChild(isVideo ? Object.assign(el('video'), { src: url, controls: true, playsInline: true }) : Object.assign(el('iframe'), { src: url, title }));
  }

  UI.view = viewer;

  /* ── 한 회의 탐험: 책 하나를 마쳤나, 건물에 불이 켜졌나 ── */
  UI.stepDone = (p, i) => {
    const b = p.books[i], id = p.id + ':' + i, g = k => UI.store?.get(k, id); if (b.state !== 'ready') return false;
    return b.kind === 'lock' ? !!g('solved') : b.kind === 'note' ? (g('notes') || []).some(v => v && v.trim()) : !!g('seen');
  };
  UI.tasks = p => p.books.map((b, i) => i).filter(i => p.books[i].state === 'ready' && p.books[i].kind !== 'guide');
  UI.placeLit = p => { const t = UI.tasks(p); return t.length > 0 && t.every(i => UI.stepDone(p, i)); };
  const VERB = { story: '이야기 듣기', lab: '실험하기', lock: '자물쇠 풀기', note: '수첩 쓰기', guide: '선생님 안내' };
  /* 방 안 오른쪽의 '오늘의 탐험': 수수께끼와 차례. 누르면 그 책이 열린다 */
  UI.quest = q => {
    const box = $('#quest'); if (!q) { box.classList.remove('in'); return; }
    const done = q.items.filter(x => x.state === 'done').length, all = q.items.filter(x => x.state !== 'planned').length;
    const now = q.items.find(x => x.state === 'now');
    box.innerHTML = `<header><small class="kicker">오늘의 탐험</small><button class="fold" aria-label="목록 펼치기·접기"></button></header><p class="riddle"><small>${esc(q.keeper || '')}의 수수께끼</small>${esc(q.riddle)}</p>` +
      (q.items.length ? `<div class="dots">${q.items.map((x, i) => `<i class="s-${x.state}" data-i="${i}">${x.state === 'done' ? '' : x.n}</i>`).join('')}</div>${now ? `<p class="cur">지금 · ${esc(VERB[now.kind])}<b>${esc(now.title)}</b></p>` : ''}` : '') +
      (q.items.length ? `<ol>${q.items.map((x, i) => `<li class="s-${x.state}" data-i="${i}"><i>${x.state === 'done' ? '' : x.n}</i><span><small>${esc(VERB[x.kind])}${x.state === 'planned' ? ' · 준비 중' : ''}</small>${esc(x.title)}</span></li>`).join('')}</ol>` : '') +
      (all ? `<p class="goal${q.lit ? ' lit' : ''}">${q.lit ? '★ 건물에 불이 켜졌어요' : `다 마치면 건물에 불이 켜져요 <b>${done} / ${all}</b>`}</p>` : `<p class="goal">이번 수업 자료는 준비 중이에요.<br>${esc(q.date || '')} 수업에서 열려요.</p>`);
    box.querySelectorAll('li, .dots i').forEach(li => li.onclick = () => UI.on.step?.(+li.dataset.i));
    $('.fold', box).onclick = () => box.classList.toggle('open');
    box.classList.toggle('empty', !q.items.length);
    box.classList.add('in');
  };

  /* ── 책 펼치기 ── */
  UI.book = (place, book) => {
    const k = W.kinds[book.kind], id = place.id + ':' + place.books.indexOf(book), box = el('div', 'tome book'), L = el('div', 'page left'), R = el('div', 'page right'); box.appendChild(el('div', 'ribbons', '<i></i><i></i><i></i>'));
    const close = modal(box); box.append(xbtn(close), L, R); if (book.state === 'ready') UI.store?.set('seen', id, 1);
    L.append(cover(book.kind, 4)); L.appendChild(el('div', '', `<span class="chip k-${book.kind}">${esc(k.name)}</span><h2>${esc(book.title)}</h2><p>${esc(book.text)}</p>${book.from ? `<p class="from">${esc(book.from)}</p>` : ''}<p class="where-in">${esc(place.no)} · ${esc(place.name)}</p>`));
    const o = book.open;
    if (book.state !== 'ready' || !o) {
      R.classList.add('rest');
      R.innerHTML = book.state === 'planned' ? `<i class="seal"></i><h3>아직 덮여 있는 책</h3><p>구상과 메모는 있어요.<br>자료가 들어오면 펼쳐집니다.</p>` : `<i class="seal none"></i><h3>빈 받침</h3><p>여기에 놓일 자료를 기다리고 있어요.</p>`;
      R.appendChild(el('p', 'how', `<b>${esc(k.name)}</b> ${esc(k.what)}.<br>${esc(k.ex)}`));
    } else if (o.type === 'page' || o.type === 'video' || o.type === 'link') {
      R.classList.add('rest');
      R.innerHTML = `<i class="seal open"></i><h3>${o.type === 'video' ? '영상이 들어 있어요' : o.type === 'link' ? '바깥 자료로 이어져요' : '자료가 들어 있어요'}</h3><p>${esc(k.what)}.</p>`;
      const b = el('button', 'btn gold', o.type === 'video' ? '영상 보기' : '펼치기');
      b.onclick = () => { UI.store?.set('seen', id, 1); if (o.type === 'link') window.open(o.url, '_blank', 'noopener'); else viewer(book.title, o.src, o.type === 'video'); };
      R.appendChild(b);
    } else if (o.type === 'lock') {
      const solved = UI.store?.get('solved', id);
      R.innerHTML = `<h3>자물쇠</h3><p class="q">${esc(o.q)}</p><div class="answer"><input type="text" inputmode="text" maxlength="12" aria-label="답" placeholder="답"><button class="btn gold sm">열쇠 넣기</button></div><p class="hint" hidden>${esc(o.hint || '')}</p><div class="why" hidden><b>열렸다!</b><p>${esc(o.why || '')}</p></div>`;
      const inp = $('input', R), why = $('.why', R), hint = $('.hint', R), norm = s => String(s).replace(/\s|개|번|명/g, '').toLowerCase();
      const ok = () => { why.hidden = false; hint.hidden = true; R.classList.add('solved'); inp.value = o.answer; inp.disabled = true; $('.answer button', R).disabled = true; };
      const tryIt = () => { if (norm(inp.value) === norm(o.answer)) { UI.store?.set('solved', id, 1); ok(); } else { hint.hidden = false; R.classList.remove('shake'); void R.offsetWidth; R.classList.add('shake'); } };
      $('.answer button', R).onclick = tryIt; inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') tryIt(); };
      if (solved) ok();
    } else if (o.type === 'note') {
      const saved = UI.store?.get('notes', id) || [];
      R.innerHTML = `<h3>수첩</h3>` + o.fields.map((f, i) => `<label><span>${esc(f)}</span><textarea rows="2" data-i="${i}">${esc(saved[i] || '')}</textarea></label>`).join('') + `<p class="from">${window.SYNC?.on ? '적은 글은 이 기기에 저장되고, 선생님 기록장으로도 보내집니다.' : '적은 글은 이 기기에만 남습니다.'} 이름이나 학교는 적지 마세요.</p>`;
      R.oninput = () => UI.store?.set('notes', id, [...R.querySelectorAll('textarea')].map(t => t.value));
      R.onkeydown = e => e.stopPropagation();
    }
  };

  /* ── 분류표 ── */
  UI.atlas = ({ teacher, isOpen, here }) => {
    const box = el('div', 'tome atlas'), close = modal(box, 'wide'); box.appendChild(el('div', 'ribbons', '<i></i><i></i>')); box.appendChild(xbtn(close));
    const books = W.places.flatMap(p => p.books.filter(b => teacher || b.kind !== 'guide')), cnt = s => books.filter(b => b.state === s).length;
    const head = el('header', '', `<p class="kicker">${esc(W.sub)}</p><h2>${esc(W.title)} 분류표</h2>
      <div class="sum"><span><b>${W.places.length}</b>건물</span><span><b>${books.length}</b>책</span><span class="s-ready"><b>${cnt('ready')}</b>펼친 책</span><span class="s-planned"><b>${cnt('planned')}</b>덮인 책</span><span class="s-empty"><b>${cnt('empty')}</b>빈 받침</span></div>`);
    const legend = el('div', 'legend');
    for (const [id, k] of Object.entries(W.kinds)) { if (k.teacher && !teacher) continue; const d = el('div', 'lg'); d.append(cover(id, 2), el('div', '', `<b>${esc(k.name)}</b><small>${esc(k.what)}</small>`)); legend.appendChild(d); }
    const jobs = el('div', 'legend jobs-lg'); W.jobs.forEach(j => { const d = el('div', 'lg'); d.append(face(SPR.job(j.id), 2), el('div', '', `<b>${esc(j.name)} · ${esc(j.role)}</b><small>${esc(j.line)}</small>`)); jobs.appendChild(d); });
    const body = el('div', 'acts'); body.append(el('h3', 'sec', '책의 갈래'), legend, el('h3', 'sec', '직업 = 모둠에서 맡는 일'), jobs);
    for (const a of W.acts) {
      const ps = W.places.filter(p => p.act === a.id); if (!ps.length) continue;
      body.appendChild(el('h3', 'sec isle', `${esc(a.isle)}<span class="chip">${esc(a.name)}</span><small>${esc(a.line)}</small>`));
      for (const p of ps) {
        const open = isOpen(p), card = el('article', 'place' + (open ? '' : ' shut') + (here === p.id ? ' here' : ''));
        card.innerHTML = `<div class="top"><span class="no">${esc(p.no)}</span><span class="date">${esc(p.date)}</span>${p.sealed ? '<span class="chip dim">닫힌 곳</span>' : open ? '' : '<span class="chip dim">안개</span>'}</div><h4>${esc(p.name)}</h4><p class="lesson">${esc(p.lesson)}</p><p class="riddle">${esc(p.riddle)}</p><div class="math">${p.math.map(m => `<span class="chip">${esc(m)}</span>`).join('')}</div><div class="shelf"></div>`;
        const shelf = $('.shelf', card);
        p.books.forEach(b => { if (b.kind === 'guide' && !teacher) return; const btn = el('button', 'bk s-' + b.state); btn.title = `${W.kinds[b.kind].name} · ${b.title} · ${STATE[b.state]}`; btn.append(cover(b.kind, 2), el('span', '', esc(b.title))); btn.onclick = () => UI.book(p, b); shelf.appendChild(btn); });
        if (!p.sealed) { const go = el('button', 'btn teal sm go', '가 보기'); go.onclick = () => { close(); UI.on.travel?.(p.id); }; card.appendChild(go); }
        body.appendChild(card);
      }
      if (a.id === 'two') body.appendChild(el('article', 'place gap', `<div class="top"><span class="no">${esc(W.gap.no)}</span><span class="chip dim">과학 수업</span></div><h4>${esc(W.gap.name)}</h4><p class="lesson">${esc(W.gap.text)}</p>`));
    }
    box.append(head, body);
  };

  /* ── 탐험 기록: 성취와 소감 ── */
  UI.progress = teacher => {
    const g = (k, id) => UI.store?.get(k, id), per = W.places.filter(p => !p.sealed).map(p => {
      const ready = p.books.map((b, i) => [b, p.id + ':' + i]).filter(([b]) => b.state === 'ready' && (teacher || b.kind !== 'guide'));
      const wrote = id => (g('notes', id) || []).some(v => v && v.trim());
      return { p, visited: !!g('visited', p.id), lit: UI.placeLit(p), ready: ready.length, seen: ready.filter(([, id]) => g('seen', id)).length, locks: ready.filter(([b]) => b.kind === 'lock').length, solved: ready.filter(([b, id]) => b.kind === 'lock' && g('solved', id)).length, notes: ready.filter(([b, id]) => b.kind === 'note' && wrote(id)).length, memo: g('memo', p.id) || '' };
    });
    const sum = k => per.reduce((a, x) => a + x[k], 0);
    return { per, visited: per.filter(x => x.visited).length, lit: per.filter(x => x.lit).length, places: per.length, seen: sum('seen'), solved: sum('solved'), wrote: sum('notes') + per.filter(x => x.memo.trim()).length };
  };
  UI.record = ({ me, look, sheet, teacher }) => {
    const box = el('div', 'tome atlas record'), close = modal(box, 'wide'); box.appendChild(el('div', 'ribbons', '<i></i><i></i>')); box.appendChild(xbtn(close));
    const st = UI.progress(teacher), j = jobOf(look.job), S = window.SYNC;
    const head = el('header', 'rec-head'); head.append(face(sheet, 3), el('div', '', `<p class="kicker">탐험 기록</p><h2>${esc(me?.nick || j.name)}</h2><div class="sum"><span>${esc([me?.team, j.name + ' · ' + j.role].filter(Boolean).join(' · '))}</span></div>
      <div class="sum"><span class="s-ready"><b>${st.lit}</b>/ ${st.places} 불 밝힌 건물</span><span><b>${st.seen}</b>펼친 책</span><span><b>${st.solved}</b>푼 자물쇠</span><span><b>${st.wrote}</b>쓴 글</span></div>`));
    const sync = el('div', 'sync'), body = el('div', 'acts');
    const paintSync = () => { if (!S?.on) { sync.innerHTML = '<i class="dot off"></i><span>이 기기에만 저장하고 있어요.</span>'; return; } const n = S.pending(), t = S.last ? new Date(S.last).toTimeString().slice(0, 5) : ''; sync.innerHTML = `<i class="dot ${S.fail ? 'bad' : n ? 'wait' : 'ok'}"></i><span>${S.fail ? '선생님 기록장에 보내지 못했어요. 인터넷을 확인해 주세요.' : n ? `선생님 기록장으로 보내는 중 · ${n}건` : t ? `선생님 기록장에 보냈어요 · ${t}` : '선생님 기록장과 이어져 있어요.'}</span><button class="btn paper sm">지금 보내기</button>`; sync.querySelector('button').onclick = () => S.now(); };
    paintSync(); if (S) S.onchange = () => sync.isConnected && paintSync();
    for (const a of W.acts) {
      const rows = st.per.filter(x => x.p.act === a.id); if (!rows.length) continue;
      body.appendChild(el('h3', 'sec isle', `${esc(a.isle)}<span class="chip">${esc(a.name)}</span>`));
      for (const x of rows) {
        const card = el('article', 'place' + (x.visited ? ' here' : ' shut'));
        card.innerHTML = `<div class="top"><span class="no">${esc(x.p.no)}</span><span class="stamp">${x.lit ? '★ 불 밝힘' : x.visited ? '다녀옴' : '아직'}</span></div><h4>${esc(x.p.name)}</h4><div class="math"><span class="chip">책 ${x.seen} / ${x.ready}</span>${x.locks ? `<span class="chip">자물쇠 ${x.solved} / ${x.locks}</span>` : ''}${x.notes ? '<span class="chip">수첩 씀</span>' : ''}</div>` + (x.visited ? `<label class="memo"><span>소감 — 알게 된 것, 궁금해진 것</span><textarea rows="2" maxlength="600">${esc(x.memo)}</textarea></label>` : '<p class="riddle">다녀오면 소감을 적을 수 있어요.</p>');
        const ta = card.querySelector('textarea'); if (ta) ta.oninput = () => UI.store?.set('memo', x.p.id, ta.value);
        body.appendChild(card);
      }
    }
    body.onkeydown = e => e.stopPropagation();
    box.append(head, sync, body);
  };

  /* ── 설정 ── */
  UI.settings = (s) => {
    const box = el('div', 'tome settings'), close = modal(box); box.appendChild(xbtn(close));
    box.appendChild(el('div', '', `<h2>설정</h2>
      <label class="tog"><input type="checkbox" data-k="teacher" ${s.teacher ? 'checked' : ''}><i></i><span><b>선생님 보기</b><small>길잡이의 책(운영 안내 · 참고 메모)이 함께 보입니다.</small></span></label>
      <label class="tog"><input type="checkbox" data-k="lite" ${s.lite ? 'checked' : ''}><i></i><span><b>가볍게 보기</b><small>흐림과 연기 효과를 끕니다. 기기가 느릴 때.</small></span></label>
      <div class="row"><button class="btn wine sm" data-a="job">다시 꾸미기</button><button class="btn paper sm" data-a="home">섬 입구로</button><button class="btn paper sm" data-a="reset">기록 지우기</button></div>
      <p class="from">${window.SYNC?.on ? '기록(방문 · 푼 자물쇠 · 수첩 · 소감)은 이 기기에 저장되고, 선생님의 구글 시트로도 보내집니다.' : '기록(방문 · 푼 자물쇠 · 수첩 · 소감)은 이 기기에만 저장됩니다.'}</p>`));
    box.onchange = e => { const k = e.target.dataset.k; if (k) UI.on.setting?.(k, e.target.checked); };
    box.onclick = e => { const a = e.target.dataset?.a; if (!a) return; close(); UI.on.setting?.(a, true); };
  };

  /* ── 터치 조작 ── */
  const pad = $('#pad'), knob = $('#pad i'); let pid = null, cx = 0, cy = 0;
  const move = e => { const dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy), m = 40, k = d > m ? m / d : 1; knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`; UI.stick.x = d < 8 ? 0 : dx * k / m; UI.stick.y = d < 8 ? 0 : dy * k / m; };
  pad.addEventListener('pointerdown', e => { pid = e.pointerId; pad.setPointerCapture(pid); const r = pad.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; pad.classList.add('on'); move(e); e.preventDefault(); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === pid) move(e); });
  const up = e => { if (e.pointerId !== pid) return; pid = null; UI.stick.x = UI.stick.y = 0; knob.style.transform = ''; pad.classList.remove('on'); };
  pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  $('#act').addEventListener('click', () => UI.on.act?.());
  $('#btnMap').addEventListener('click', () => UI.on.atlas?.()); $('#btnSit').addEventListener('click', e => { UI.on.sit?.(); e.currentTarget.blur(); }); $('#btnWave').addEventListener('click', e => { UI.on.wave?.(); e.currentTarget.blur(); }); $('#btnRec').addEventListener('click', () => UI.on.record?.()); $('#btnSet').addEventListener('click', () => UI.on.settingsOpen?.());
  $('#say').addEventListener('click', () => UI.on.act?.());
  const touch = () => document.body.classList.toggle('touch', matchMedia('(pointer: coarse)').matches || innerWidth < 720);
  touch(); addEventListener('resize', touch);
})();

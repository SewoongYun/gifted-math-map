/* 나눔판: 차시마다 세로 칸이 하나씩 나란히 놓인 함께 쓰는 게시판 (글 · 사진 · 파일 · 링크 · 댓글 · 공감)
   PC 와 태블릿에서는 칸이 옆으로 늘어서고, 휴대폰에서는 고른 칸 하나만 보인다.
   카드는 끌어서 위아래로, 다른 칸으로 옮긴다(학생은 자기 카드만, 선생님은 모두). 선생님은 칸(차시)을 만들고, 고치고, 끌어서 차례를 바꾸고, 치운다.
   카드 차례: ord 가 작을수록 위. 옮긴 적 없는 카드는 올린 시각으로 정한다(선생님 글 먼저, 새 글 먼저).
   data/world.js 의 board.on 이 "auto" 면 구글 시트 주소(sheet.url)가 적혀 있을 때만 학생에게 보인다. 선생님 보기에서는 늘 미리 볼 수 있다.
   시트가 이어져 있으면: 글은 시트의 '나눔판' 에, 사진과 파일은 선생님 드라이브에 담기고, 암호를 아는 사람에게만 보인다.
   이어져 있지 않으면: 쓴 글과 작은 사진이 이 기기에만 남는다(미리 보기용).
   PDF 와 한글 파일은 카드에 첫 쪽이 보이고, 누르면 모든 쪽을 볼 수 있다(js/peek.js). 파일과 사진은 카드에서 바로 내려받는다.
   이름·학교·연락처는 받지 않는다. 사진은 올리기 전에 줄이고, 찍은 곳 같은 속 정보를 뺀다. */
(() => {
  const W = window.WORLD, UI = window.UI, S = window.SYNC, C = W.board || {}, K = UI.kit, { el, esc, $, $$ } = K;
  const CATS = C.cats || ['궁금해요', '알아냈어요', '내 풀이', '제안해요'], COL = ['#d65442', '#4f7a5a', '#4e7f86', '#c98a2b'], MAX = C.max || 500, MB = 1048576;
  const MK = 'gifted-map:board', CK = 'gifted-map:board-code', NK = 'gifted-map:board-nick', linked = !!S?.linked, on = linked;
  const PLAZA = { id: 'home', tag: '광장', name: '모두의 광장', ask: '탐험하면서 떠오른 것을 무엇이든 나눠 보세요.' };
  /* 받는 파일. 사진은 모두 jpg 로 바꿔 올린다 */
  const DOC = { pdf: 'application/pdf', hwp: 'application/x-hwp', hwpx: 'application/hwp+zip', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', jpg: 'image/jpeg', png: 'image/png' };
  const extOf = n => (String(n).match(/\.([a-z0-9]{2,5})$/i) || ['', ''])[1].toLowerCase();

  let mine = {}; try { mine = JSON.parse(localStorage.getItem(MK)) || {}; } catch { mine = {}; }
  const keep = () => { try { localStorage.setItem(MK, JSON.stringify(mine)); return true; } catch { return false; } };
  const mem = {}, ses = k => ({ get: () => { try { return sessionStorage.getItem(k) || ''; } catch { return mem[k] || ''; } }, set: v => { mem[k] = v; try { sessionStorage.setItem(k, v); } catch { /* 이번 화면에서만 */ } } }), code = ses(CK), nickBox = ses(NK);
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7), nap = ms => new Promise(r => setTimeout(r, ms)), nickOf = () => S?.who?.nick || nickBox.get();
  const post = body => fetch(W.sheet.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ key: W.sheet.key || '', who: { ...(S.who || {}), id: S.dev, nick: nickOf() }, code: code.get(), ...body }) }).then(r => r.json());
  /* 여럿이 한꺼번에 들어와 구글이 잠깐 밀어내면 조금 쉬었다 다시 */
  const ask = async (body, tries = 3) => { for (let i = 1; ; i++) { try { return await post(body); } catch (e) { if (i >= tries) throw e; await nap(700 * i + Math.random() * 900); } } };

  /* 올리기 전에 거르기 */
  const bad = t => /01\d[\s.-]?\d{3,4}[\s.-]?\d{4}|\d{2,3}[.-]\d{3,4}[.-]\d{4}/.test(t) ? '전화번호는 적지 않아요.' : /[\w.+-]+@[\w-]+\.\w+/.test(t) ? '이메일은 적지 않아요.' : /https?:\/\/|www\./i.test(t) ? '주소는 링크 칸에 넣어 주세요.' : /[가-힣]{2,}(중학교|초등학교|고등학교)|[가-힣]{2,}중\s*\d학년/.test(t) ? '학교 이름은 적지 않아요.' : '';
  const WHY = { many: '조금 쉬었다가 올려 주세요.', who: '별명을 먼저 적어 주세요.', bad: '연락처나 이메일은 올릴 수 없어요.', link: 'https:// 로 시작하는 주소만 넣을 수 있어요.', type: '이 파일은 올릴 수 없어요. 사진, PDF, 한글, 워드, 파워포인트, 엑셀만 돼요.', big: '파일이 너무 커요.', full: '올릴 수 있는 만큼 다 올렸어요. 선생님께 알려 주세요.' };

  /* 사진 줄이기: 긴 쪽 1600, 목록에는 480. 다시 그리면서 찍은 곳·기기 정보가 빠진다 */
  const shrink = async f => { const u = URL.createObjectURL(f); try { const im = new Image(); im.src = u; await im.decode(); const mk = (m, q) => { const k = Math.min(1, m / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q).split(',')[1]; }; let thumb = mk(480, .7); if (thumb.length > 90000) thumb = mk(320, .55); return { data: mk(1600, .82), thumb }; } finally { URL.revokeObjectURL(u); } };
  const read64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = no; r.readAsDataURL(f); });
  const blobOf = (b64, name) => { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: DOC[extOf(name)] || 'application/octet-stream' }); };

  /* 작은 그림: 여섯 장씩 받아 이번 화면 동안 담아 둔다 */
  const PIC = new Map(), wait = new Set(); let pulling = false;
  /* 사진 칸을 사진 모양에 맞춘다(세로로 긴 풀이 사진이 잘리지 않게). 너무 길거나 납작하면 멈춘다 */
  document.addEventListener('load', e => { const i = e.target; if (i.dataset?.pic && i.naturalWidth) i.parentNode.style.aspectRatio = Math.min(1.9, Math.max(.7, i.naturalWidth / i.naturalHeight)); }, true);
  const show = id => $$(`img[data-pic="${id}"]`).forEach(i => { i.src = 'data:image/jpeg;base64,' + PIC.get(id); i.parentNode.classList.add('got'); });
  const pull = async () => { if (pulling) return; pulling = true; while (wait.size) { const ids = [...wait].slice(0, 6); ids.forEach(i => wait.delete(i)); try { const r = await ask({ board: 'thumbs', ids }); for (const [i, d] of Object.entries(r.pics || {})) { PIC.set(i, d); show(i); } } catch { break; } } pulling = false; };

  /* 받은 파일: 보고 나서 내려받을 때 다시 받지 않게 최근 몇 개를 담아 둔다 */
  const FILE = new Map(), tried = new Set(), NOPE = new Set();                       /* NOPE: 미리 볼 수 없는 문서 */
  const noPeek = id => { NOPE.add(id); $$(`[data-peek="${id}"]`).forEach(n => n.remove()); };
  const fetchFile = q => { let p = FILE.get(q.id); if (!p) { p = ask({ board: 'file', id: q.id }).then(r => { if (!r.ok) throw r.why; return { name: r.name, blob: blobOf(r.data, r.name) }; }); FILE.set(q.id, p); p.catch(() => FILE.delete(q.id)); if (FILE.size > 4) FILE.delete(FILE.keys().next().value); } return p; };
  const saveFile = f => { const u = URL.createObjectURL(f.blob), a = el('a'); a.href = u; a.download = f.name; a.hidden = true; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  const bytesOf = async b => new Uint8Array(await b.arrayBuffer());

  /* 올리는 중인 글: 화면에는 바로 보이고 보내는 일은 뒤에서 차례대로 한다. 창을 닫아도 이어서 보낸다
     card 는 화면에 보일 글, post 는 보낼 글, state 는 go(보내는 중) · fail(못 보냄) · ok(보냄, 목록에 나타나면 뺀다) */
  const OUT = []; let sending = false, redraw = null;
  const flushOut = async () => {
    if (sending) return; sending = true;
    for (let e; (e = OUT.find(x => x.state === 'go'));) {
      let r = null; if (e.ready) await Promise.race([e.ready, nap(12000)]); try { for (let i = 0; i < 4; i++) { r = await ask({ board: 'add', place: e.at, post: e.post }, e.post.file ? 2 : 3); if (r.why !== 'many') break; await nap(2500); } } catch { r = null; }
      if (r?.ok) { mine.own ||= {}; mine.own[e.card.id] = 1; if (r.wait) { (mine[e.at] ||= []).push({ ...e.card, peek: false, pic: false }); UI.toast('올렸어요. 선생님이 살펴본 뒤 모두에게 보여요.'); } keep(); e.post = null; e.state = 'ok'; e.card.t = new Date().toISOString(); if (r.wait) OUT.splice(OUT.indexOf(e), 1); }
      else { e.state = 'fail'; e.why = r?.why; K.snd('no'); UI.toast(WHY[r?.why] || '올리지 못했어요. 카드의 다시 올리기를 눌러 주세요.'); }
      redraw?.(r?.ok ? '' : r?.why || 'net');
    }
    sending = false;
  };
  addEventListener('beforeunload', e => { if (OUT.some(x => x.state === 'go')) e.preventDefault(); });                    /* 보내는 중에 창을 닫으려 하면 한 번 묻는다 */

  const rank = q => q.ord ?? (q.by === 't' ? -1e13 : 0) - Date.parse(q.t);
  UI.wall = { ask, bad, code, nickOf };                                             /* 함께 걷기(js/pals.js)도 같은 암호를 쓴다 */
  let draft = '';                                                                  /* 올리다 만 글은 창을 닫아도 남는다 */
  const ago = t => { const d = new Date(t), m = Math.floor((Date.now() - d) / 60000); return !(m >= 1) ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.floor(m / 60) + '시간 전' : `${d.getMonth() + 1}월 ${d.getDate()}일`; };
  const LANE = ['#e8b84a', '#d65442', '#4f7a5a', '#4e7f86', '#c98a2b', '#7d6aa6', '#b8607a'];

  UI.boardReset = () => { mine = {}; draft = ''; OUT.length = 0; PIC.clear(); FILE.clear(); try { localStorage.removeItem(MK); sessionStorage.removeItem(CK); sessionStorage.removeItem(NK); } catch { /* 괜찮음 */ } };
  UI.boardOn = teacher => !!(C.on === true || (C.on === 'auto' && linked) || teacher);
  UI.plaza = PLAZA; document.body.classList.toggle('boardon', UI.boardOn(false));

  UI.board = focus => {
    const box = el('div', 'sheet board padlet'), base = [PLAZA, ...W.places.filter(q => !q.sealed)].map((q, i) => ({ id: q.id, tag: q.tag, name: q.name, ask: q.ask || PLAZA.ask, color: LANE[i % LANE.length], ord: i, off: q !== PLAZA && !!UI.isOpen && !UI.isOpen(q) })), small = matchMedia('(max-width: 700px)');
    let cur = focus?.id || 'home', cat = 0, list = [], sig = '', role = '', busy = false, tm = 0, seq = 0, att = null, to = cur, shutForm = null, ver = 0, held = null, moving = 0, chain = Promise.resolve(); let seedT = 0; const openKids = new Set(), lanes = [];
    const close = K.modal(box, 'wide full', { firm: true, stop: () => { clearInterval(tm); redraw = null; hand.stop(); document.removeEventListener('paste', onPaste); document.body.classList.remove('boarding'); } }); document.body.classList.add('boarding'); mine.like ||= {}; mine.own ||= {}; mine.lanes ||= [];
    const boss = () => !on || (role === 'teacher' && ver >= 2), canMove = q => !on || (ver >= 2 && !q.wait && !q.send && (role === 'teacher' || !!mine.own[q.id]));
    const quiet = e => { if (e.key !== 'Escape') e.stopPropagation(); }, nope = t => { K.snd('no'); UI.toast(t); }; box.onkeydown = quiet;

    /* 위쪽: 제목 · 상태 · 차시 고르기 */
    const top = el('header', 'bhead', '<h2>나눔판</h2><p class="fine state" role="status"></p>'), state = $('.state', top), say = t => { state.textContent = t; };
    if (/^https:\/\//.test(C.files || '')) { const a = el('a', 'btn sm', '패들렛 열기'); a.href = C.files; a.target = '_blank'; a.rel = 'noopener'; top.append(a); }
    const tabs = el('nav', 'isles'); tabs.setAttribute('aria-label', '차시 고르기'); tabs.onclick = e => { const b = e.target.closest('button'); if (!b) return; K.snd('pop'); b.dataset.p ? pick(b.dataset.p) : laneForm(); };

    /* 칸 목록: 처음 있던 칸에 선생님이 고친 것(mine.lanes)을 덧씌우고, 새로 만든 칸을 더한다 */
    const defs = () => { const o = new Map(mine.lanes.map(l => [l.id, l])), ids = new Set(base.map(q => q.id)), as = (q, l = {}) => ({ ...q, tag: l.tag || q.tag, name: l.name || q.name, ask: l.ask || q.ask, color: /^#[0-9a-f]{6}$/.test(l.color) ? l.color : q.color, ord: l.ord ?? q.ord, gone: !!l.gone }); return [...base.filter(q => !q.off).map(q => as(q, o.get(q.id))), ...mine.lanes.filter(l => !ids.has(l.id) && l.name).map((l, i) => as({ id: l.id, tag: '', name: '', ask: '', color: LANE[(base.length + i) % LANE.length], ord: 999, made: true }, l))].sort((a, b) => a.ord - b.ord); };
    const shelf = el('div', 'shelf'), laneOf = id => lanes.find(l => l.id === id), hasFile = e => [...(e.dataTransfer?.types || [])].includes('Files');
    const adder = el('button', 'newlane', '<b>＋</b><span>차시 만들기</span>'); adder.type = 'button'; adder.onclick = () => { K.snd('pop'); laneForm(); };
    const makeLane = q => {
      const n = el('section', 'lane', `<header><b class="no"></b><h3></h3><small></small><button type="button" class="edit" aria-label="칸 고치기" title="칸 고치기"><i></i></button></header><p class="ask"></p><button type="button" class="plus">＋</button><div class="stack"><p class="none">글을 받는 중…</p></div>`); n.dataset.p = q.id; $('.plus', n).onclick = () => { K.snd('pop'); compose(q.id); }; $('.edit', n).onclick = () => { K.snd('pop'); laneForm(laneOf(q.id).q); };
      n.addEventListener('dragover', e => { if (hasFile(e)) { e.preventDefault(); lanes.forEach(l => l.n.classList.toggle('over', l.n === n)); } }); n.addEventListener('dragleave', e => { if (!n.contains(e.relatedTarget)) n.classList.remove('over'); });
      n.addEventListener('drop', e => { n.classList.remove('over'); if (e.dataTransfer?.files?.length) { e.preventDefault(); e.stopPropagation(); attach(e.dataTransfer.files[0], q.id); } });
      return { id: q.id, q, n, stack: $('.stack', n), sig: null, tops: [] };
    };
    let laneSig = '';
    const syncLanes = () => {
      const live = defs().filter(q => !q.gone), s = JSON.stringify([live, boss()]); if (s === laneSig) return; laneSig = s; box.classList.toggle('boss', boss()); const had = lanes.map(l => l.n);
      UI.flip(had, () => {
        for (const l of [...lanes]) if (!live.some(q => q.id === l.id)) { l.n.remove(); lanes.splice(lanes.indexOf(l), 1); }
        live.forEach((q, i) => { let l = laneOf(q.id); if (!l) lanes.push(l = makeLane(q)); l.q = q; mine[q.id] ||= []; l.n.style.setProperty('--lc', q.color); $('.no', l.n).textContent = q.tag; $('h3', l.n).textContent = q.name; $('.ask', l.n).textContent = q.ask; $('.plus', l.n).setAttribute('aria-label', `${q.tag || q.name} 칸에 올리기`); if (shelf.children[i] !== l.n) shelf.insertBefore(l.n, shelf.children[i] || null); });
        lanes.sort((a, b) => a.q.ord - b.q.ord); if (boss()) shelf.append(adder); else adder.remove();
      });
      tabs.innerHTML = live.map(q => `<button type="button" data-p="${q.id}" title="${esc(q.name)}">${esc(q.tag || q.name)}<i></i></button>`).join('') + (boss() ? '<button type="button" class="add" aria-label="차시 만들기" title="차시 만들기">＋</button>' : '');
      if (!laneOf(cur)) cur = lanes[0].id; mark2();
    };
    box.addEventListener('dragover', e => { if (hasFile(e)) e.preventDefault(); }); box.addEventListener('drop', e => { if (e.dataTransfer?.files?.length) e.preventDefault(); });
    const fab = el('button', 'btn main big fab', '＋ 올리기'); fab.type = 'button'; fab.onclick = () => { K.snd('pop'); compose(cur); };
    box.append(K.xbtn(close), top, tabs, shelf, fab);
    const mark2 = () => { $$('[data-p]', tabs).forEach(b => b.dataset.p === cur ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); lanes.forEach(l => l.n.classList.toggle('on', l.id === cur)); };
    const pick = (id, calm) => { if (!laneOf(id)) return; cur = id; mark2(); clearTimeout(seedT); seedT = setTimeout(seed, 400); if (small.matches) shelf.scrollTop = 0; else { const l = laneOf(id).n; shelf.scrollTo({ left: l.offsetLeft - shelf.offsetLeft - 16, behavior: calm ? 'auto' : 'smooth' }); } };

    /* 올리는 창 */
    const form = el('form', 'write', `<div class="cats" role="group" aria-label="글의 갈래">${CATS.map((c, i) => `<button type="button" data-c="${i}" style="--cc:${COL[i % 4]}">${esc(c)}</button>`).join('')}</div>
      <textarea rows="5" maxlength="${MAX}" aria-label="나눌 글" placeholder="생각, 풀이, 궁금한 점을 자유롭게 적어 주세요."></textarea>
      <div class="att" hidden></div>
      <label class="linkbox" hidden><span>링크</span><input type="url" maxlength="500" inputmode="url" placeholder="https://" autocomplete="off"></label>
      <div class="row"><span class="adds"><label class="btn sm">사진<input type="file" accept="image/*" data-f="pic"></label><label class="btn sm">파일<input type="file" accept=".pdf,.hwp,.hwpx,.docx,.pptx,.xlsx,.jpg,.jpeg,.png" data-f="doc"></label><button type="button" class="btn sm" data-a="link">링크</button></span><span class="send"><span class="fine cnt"></span><button class="btn main">올리기</button></span></div>
      <p class="fine">별명이나 번호로 보입니다. 이름, 학교, 연락처는 적지 않아요. 사진에 얼굴, 이름표, 교복이 나오지 않게 해 주세요.</p>`), ta = $('textarea', form), lk = $('.linkbox', form), chip = $('.att', form);
    const mark = () => $$('[data-c]', form).forEach((b, i) => b.setAttribute('aria-pressed', i === cat)), count = () => { draft = ta.value; $('.cnt', form).textContent = `${ta.value.length} / ${MAX}`; }; ta.value = draft; ta.oninput = count; mark(); count();
    const compose = id => {
      if (box.classList.contains('locked') || !laneOf(id)) return; to = id; const q = laneOf(id).q, where = [q.tag, q.name].filter(Boolean).join(' · '); if (shutForm) { $('.where', form.parentNode).textContent = where; return; }
      const v = el('div', 'sheet board compose', `<p class="kicker where">${esc(where)}</p><h2>올리기</h2>`), shut = K.modal(v, '', { stop: () => { shutForm = null; } }); shutForm = shut; v.onkeydown = quiet; v.prepend(K.xbtn(shut)); v.append(form); setTimeout(() => ta.focus({ preventScroll: true }), 60);
    };
    form.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.c) { cat = +b.dataset.c; K.snd('pop'); mark(); } if (b.dataset.a === 'link') { lk.hidden = !lk.hidden; if (!lk.hidden) $('input', lk).focus(); else $('input', lk).value = ''; } };

    /* 붙이기: 단추 · 칸에 끌어다 놓기 · 붙여넣기 */
    const drop = () => { att = null; chip.hidden = true; chip.replaceChildren(); };
    const attach = async (f, id = to) => {
      if (!f || busy || box.classList.contains('locked')) return; const ext = extOf(f.name), pic = /^image\//.test(f.type) || /^(jpe?g|png|webp|gif|heic|heif|bmp)$/.test(ext); say('파일을 준비하는 중…');
      try {
        if (pic) { const r = await shrink(f); att = { name: '사진.jpg', ...r }; }
        else { if (!DOC[ext]) return nope(WHY.type); const max = role === 'teacher' ? 20 : 8; if (f.size > max * MB) return nope(`파일이 너무 커요. ${max}MB까지 올릴 수 있어요.`); if (!on) return nope('문서는 구글 드라이브를 이은 뒤에 올릴 수 있어요.'); const a = att = { name: f.name, data: await read64(f), doc: true }; if (UI.peek.can(ext)) a.ready = bytesOf(f).then(b => UI.peek.thumb(b, ext)).then(t => { a.thumb = t; const i = $('.ext', chip); if (t && att === a && i) { const m = el('img'); m.alt = '첫 쪽'; m.src = 'data:image/jpeg;base64,' + t; i.replaceWith(m); } }).catch(() => { /* 그리지 못해도 올릴 수는 있다 */ }); }
      } catch { return nope(pic ? '이 사진은 열 수 없어요. 화면을 찍어서 올려 보세요.' : '파일을 읽지 못했어요.'); } finally { status(); }
      const base = att.name.slice(0, -(extOf(att.name).length + 1)); chip.hidden = false; chip.innerHTML = `${att.thumb ? `<img alt="올릴 사진" src="data:image/jpeg;base64,${att.thumb}">` : `<i class="ext">${esc(extOf(att.name))}</i>`}<label ${att.doc ? '' : 'hidden'}><span>파일 이름</span><input type="text" maxlength="40" value="${esc(base)}"></label><button type="button" class="btn sm">빼기</button>`; $('button', chip).onclick = drop; if (box.isConnected) compose(id); K.snd('pop');
    };
    $$('input[type=file]', form).forEach(i => i.onchange = () => { attach(i.files[0]); i.value = ''; });
    function onPaste(e) { const f = [...(e.clipboardData?.files || [])][0]; if (f && !box.classList.contains('locked')) { e.preventDefault(); attach(f, shutForm ? to : cur); } } document.addEventListener('paste', onPaste);

    /* 보내기: 글과 댓글이 함께 쓴다. 화면에 먼저 보이고 시트에는 뒤에서 담는다(위쪽 OUT) */
    const send = (q, at, ready) => {
      if (!on) { const o = { ...q, nick: nickOf() || '나', t: new Date().toISOString() }; if (q.file) { o.pic = true; o.thumb = q.file.thumb; o.file = q.file.name; } mine[at].push(o); mine[at] = mine[at].slice(-30); if (!keep()) { mine[at].pop(); nope('이 기기에 더 담을 자리가 없어요.'); return false; } return true; }
      const sir = role === 'teacher', pic = !!q.file && /\.(jpg|png)$/i.test(q.file.name), e = { at, post: q, state: 'go', card: { id: q.id, to: q.to, cat: q.cat, text: q.text, link: q.link, file: q.file?.name || '', pic, peek: false, place: at, nick: sir ? '선생님' : nickOf(), by: sir ? 't' : '', t: new Date().toISOString(), like: 0 } };
      if (q.file?.thumb) PIC.set(q.id, q.file.thumb); if (ready) e.ready = ready.then(t => { if (!t) return noPeek(q.id); if (e.post) e.post.file.thumb = t; PIC.set(q.id, t); show(q.id); });
      OUT.push(e); flushOut(); status(); return true;
    };
    redraw = why => { if (!box.isConnected) return; status(); if (why === 'code') return gate('암호가 바뀌었어요. 다시 적어 주세요.'); paint(); if (!why) load(); };
    form.onsubmit = async e => {
      e.preventDefault(); if (busy) return; const at = to, t = ta.value.trim(), link = $('input', lk).value.trim(); if (t.length < 2 && !att && !link) { ta.focus(); return; }
      const a0 = att; let file = null, ready = null; if (att) { const n = $('input', chip).value.trim().replace(/[\\/:*?"<>|]/g, ' ') || '파일'; file = { name: n + '.' + extOf(att.name), data: att.data }; if (att.thumb) file.thumb = att.thumb; else if (att.ready) ready = att.ready.then(() => a0.thumb); }
      const no = bad(t + ' ' + (file ? file.name : '')); if (no) return nope(no); if (link && !/^https:\/\/[^\s"'<>\\]{4,}$/.test(link)) return nope(WHY.link);
      if (!send({ id: newId(), to: '', cat: CATS[cat], text: t, link, file }, at, ready)) return;
      ta.value = ''; $('input', lk).value = ''; lk.hidden = true; count(); drop(); shutForm?.(); K.snd('done'); if (small.matches) pick(at); status(); paint(at); if (laneOf(at)) laneOf(at).stack.scrollTop = 0;
    };

    /* 글 한 장 */
    const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return '링크'; } };
    const redo = (q, id) => q.send === 'fail' ? `<button type="button" data-a="again" data-k="${esc(id)}">다시 올리기</button><button type="button" data-a="drop" data-k="${esc(id)}">빼기</button>` : '';
    const card = (q, kids, at) => {
      const i = Math.max(0, CATS.indexOf(q.cat)), off = q.send === 'go' || q.send === 'fail', a = el('article', 'post' + (q.wait || q.hide ? ' wait' : '') + (off ? ' ' + q.send : '') + (q.by === 't' ? ' teach' : '') + (canMove(q) ? ' mv' : '')), own = mine.own[q.id] || !on; a.dataset.id = q.id; a.style.setProperty('--cc', COL[i % 4]); const doc = q.file && !q.pic, peek = doc && UI.peek.can(extOf(q.file)) && !NOPE.has(q.id) && (!q.wait || PIC.has(q.id)), get = on && q.file && !q.wait && !off, fold = kids.length > 4 && !openKids.has(q.id), seen = fold ? kids.slice(-3) : kids;
      a.innerHTML = `<p class="top"><b>${esc(q.nick)}</b><em>${q.by === 't' ? '자료' : esc(q.cat)}</em><small>${off ? (q.send === 'go' ? '저장하는 중…' : '올리지 못했어요') : q.hide ? '가려 둔 글' : q.wait ? (on ? '선생님이 살펴보는 중' : '나만 보여요') : esc(ago(q.t))}</small>${canMove(q) ? '<button type="button" class="grip" data-a="grip" aria-label="카드 옮기기" title="끌어서 옮기기 · 누르면 옮길 곳 고르기"><i></i></button>' : ''}</p>${q.pic ? `<button type="button" class="pic" data-a="file" aria-label="사진 크게 보기"><img data-pic="${esc(q.id)}" alt="${esc(q.nick)}의 사진"></button>` : ''}${q.text ? `<p class="body">${esc(q.text)}</p>` : ''}${peek ? `<button type="button" class="pic page" data-peek="${esc(q.id)}" data-a="file" aria-label="${esc(q.file)} 크게 보기"><img data-pic="${esc(q.id)}" alt=""><i>미리 보기를 만드는 중…</i></button>` : ''}${doc ? `<div class="docrow"><button type="button" class="doc" data-a="file"><i class="ext">${esc(extOf(q.file))}</i><span>${esc(q.file)}</span></button>${get ? `<button type="button" class="down" data-a="down" aria-label="${esc(q.file)} 내려받기">내려받기</button>` : ''}</div>` : ''}${q.link ? `<a class="doc" target="_blank" rel="noopener noreferrer nofollow"><i class="ext">링크</i><span>${esc(host(q.link))}</span></a>` : ''}<div class="acts">${off ? redo(q, q.id) : `<button type="button" data-a="like" aria-pressed="${!!mine.like[q.id]}">나도 그래요 ${q.like || 0}</button>${get && q.pic ? '<button type="button" data-a="down">내려받기</button>' : ''}${own ? '<button type="button" data-a="del">지우기</button>' : ''}${role === 'teacher' && !own ? `<button type="button" data-a="show">${q.hide ? '다시 보이기' : '가리기'}</button>` : ''}`}</div>${q.teacher ? `<p class="reply teacher"><b>선생님</b>${esc(q.teacher)}</p>` : ''}${fold ? `<button type="button" class="more" data-a="kids">댓글 ${kids.length}개 모두 보기</button>` : ''}${seen.map(k => `<p class="reply${k.by === 't' ? ' teacher' : ''}${k.wait || k.hide || (k.send && k.send !== 'ok') ? ' wait' : ''}"><b>${esc(k.nick)}</b>${esc(k.text)}${k.send && k.send !== 'ok' ? redo(k, k.id) : mine.own[k.id] || !on ? `<button type="button" data-a="del" data-k="${esc(k.id)}">지우기</button>` : role === 'teacher' ? `<button type="button" data-a="show" data-k="${esc(k.id)}">${k.hide ? '다시 보이기' : '가리기'}</button>` : ''}</p>`).join('')}${off ? '' : `<form class="rebox"><input type="text" maxlength="200" placeholder="댓글 달기" aria-label="댓글" autocomplete="off"><button class="btn sm main">달기</button></form>`}`;
      if (q.link && /^https:\/\//.test(q.link)) $('a.doc', a).href = q.link;
      if (q.pic || peek) { if (q.thumb) PIC.set(q.id, q.thumb); if (PIC.has(q.id)) { $('.pic img', a).src = 'data:image/jpeg;base64,' + PIC.get(q.id); $('.pic', a).classList.add('got'); } else if (q.pic || q.peek) wait.add(q.id); }
      const re = $('.rebox', a), ri = re && $('input', re); if (re) ri.oninput = () => re.classList.toggle('has', !!ri.value.trim());
      if (re) re.onsubmit = e => { e.preventDefault(); const t = ri.value.trim(), no = bad(t); if (t.length < 2 || busy) return ri.focus(); if (no) return nope(no); if (send({ id: newId(), to: q.id, cat: q.cat, text: t, link: '', file: null }, at)) { ri.value = ''; ri.blur(); re.classList.remove('has'); K.snd('done'); status(); paint(at); } };
      a.onclick = async e => {
        const b = e.target.closest('[data-a]'); if (!b) return; const k = b.dataset.a, id = b.dataset.k || q.id;
        if (k === 'grip') return moveForm(q); if (k === 'file') return off ? undefined : openFile(q);
        if (k === 'down') { if (b.disabled) return; b.disabled = true; b.textContent = '받는 중…'; try { saveFile(await fetchFile(q)); K.snd('done'); } catch { nope('파일을 받아 오지 못했어요. 잠시 뒤 다시 눌러 주세요.'); } b.disabled = false; b.textContent = '내려받기'; return; } if (k === 'kids') { openKids.add(q.id); return paint(at); }
        if (k === 'again' || k === 'drop') { const e = OUT.find(x => x.card.id === id); if (!e) return; K.snd('pop'); if (k === 'drop') OUT.splice(OUT.indexOf(e), 1); else { e.state = 'go'; flushOut(); } status(); return paint(at); }
        if (k === 'like') { if (mine.like[q.id]) return; mine.like[q.id] = 1; keep(); q.like = (q.like || 0) + 1; K.snd('pop'); b.setAttribute('aria-pressed', 'true'); b.textContent = `나도 그래요 ${q.like}`; if (on && !q.wait) ask({ board: 'like', place: at, id: q.id }).catch(() => {}); return; }
        if (k === 'del') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '정말 지울까요?'; return; } const hit = x => x.id === id || x.to === id, gone = list.filter(hit), had = mine[at].filter(hit), i = OUT.findIndex(x => x.card.id === id); if (i >= 0) OUT.splice(i, 1); list = list.filter(x => !hit(x)); mine[at] = mine[at].filter(x => !hit(x)); keep(); K.snd('pop'); if (on) later(() => ask({ board: 'del', place: at, id }).then(r => { if (r.ok) { delete mine.own[id]; keep(); } return r; }), () => { list.push(...gone); mine[at].push(...had); keep(); }); status(); return paint(at); }
        if (k === 'show') { const t = id === q.id ? q : kids.find(x => x.id === id); const was = !!t.hide; t.hide = !was; K.snd('pop'); later(() => ask({ board: 'show', place: at, id, on: was }), () => { t.hide = was; }); return paint(at); }
      };
      return a;
    };

    /* 크게 보기 · 내려받기: PDF 와 한글은 모든 쪽을 펼쳐 보인다. 워드·파워포인트·엑셀은 내려받기만 된다 */
    const openFile = async q => {
      const v = el('div', 'viewer look'), bar = el('div', 'viewer-bar', `<b>${esc(q.file || '사진')}</b>`), body = el('div', 'body', PIC.has(q.id) ? `<img alt="" src="data:image/jpeg;base64,${PIC.get(q.id)}">${q.pic ? '' : '<p>받는 중…</p>'}` : '<p>받는 중…</p>'); let url = '', off = null, over = false;
      const shut = K.modal(v, 'wide', { stop: () => { over = true; off?.(); if (url) setTimeout(() => URL.revokeObjectURL(url), 60000); } }); bar.append(K.xbtn(shut)); v.append(bar, body); v.onkeydown = quiet; if (!on) return; const tell = t => { body.innerHTML = `<p>${t}</p>`; };
      let f; try { f = await fetchFile(q); } catch { if (!q.pic || !$('img', body)) tell('파일을 받아 오지 못했어요. 잠시 뒤 다시 눌러 주세요.'); return; } if (over) return;
      const ext = extOf(f.name), a = el('button', 'btn sm', '내려받기'); a.type = 'button'; a.onclick = () => saveFile(f); bar.insertBefore(a, bar.lastChild);
      if (q.pic) { url = URL.createObjectURL(f.blob); $('img', body) ? $('img', body).src = url : body.innerHTML = `<img alt="" src="${url}">`; return; }
      if (!UI.peek.can(ext)) return tell(`${esc(f.name)}<br>이 파일은 화면에서 볼 수 없어요. 위쪽 <b>내려받기</b>를 눌러 여세요.`);
      $('p', body).innerHTML = ext === 'pdf' ? '펼치는 중…' : '한글 파일을 펼치는 중… 처음 한 번은 조금 걸려요.';
      try { off = await UI.peek.view(body, await bytesOf(f.blob), ext, bar, () => over); if (over) off(); } catch (e) { if (!over) tell((e?.name === 'PasswordException' ? '암호가 걸린 파일이라 미리 볼 수 없어요.' : '이 파일은 미리 볼 수 없어요.') + '<br>위쪽 <b>내려받기</b>를 눌러 여세요.'); }
    };
    /* 첫 쪽 그림이 아직 없는 문서는 이 기기에서 바로 만들어 보인다. 화면에 보이는 카드부터 하나씩 한다.
       선생님은 만든 그림을 시트에 담아 둔다. 그다음부터는 모두에게 그림이 곧바로 뜬다 */
    let seeding = false;
    const seen = id => { const r = $(`[data-peek="${id}"]`, shelf)?.getBoundingClientRect(); return !!r && r.width > 0 && r.bottom > -200 && r.top < innerHeight + 400 && r.right > -100 && r.left < innerWidth + 200; };
    const seed = async () => {
      if (seeding || !on) return; seeding = true; const store = () => role === 'teacher' && ver >= 3;
      const next = () => { const all = list.filter(x => x.file && !x.pic && !x.peek && !tried.has(x.id) && UI.peek.can(extOf(x.file))); return all.find(x => seen(x.id)) || (store() ? all[0] : null); };
      for (let q; box.isConnected && (q = next());) {
        tried.add(q.id); try {
          let t = PIC.get(q.id); if (!t) { const f = await fetchFile(q); t = await UI.peek.thumb(await bytesOf(f.blob), extOf(f.name)); if (!t) throw 0; PIC.set(q.id, t); show(q.id); }
          if (store() && (await ask({ board: 'peek', place: q.place, id: q.id, thumb: t })).ok) { const now = list.find(x => x.id === q.id); if (now) now.peek = true; }
        } catch { if (!PIC.has(q.id)) noPeek(q.id); }
      }
      seeding = false;
    };
    box.addEventListener('scroll', () => { clearTimeout(seedT); seedT = setTimeout(seed, 250); }, true);

    /* ── 옮기기 ── to 칸의 idx 번째(0 이 맨 위)에 놓는다. 화면을 먼저 바꾸고 차례대로 보낸다. 실패하면 되돌린다 */
    const later = (job, undo) => { moving++; seq++; chain = chain.then(job).then(r => { if (!r.ok) throw r.why; }).catch(w => { undo?.(); sig = ''; nope(w === 'mine' ? '내가 올린 카드만 옮길 수 있어요.' : '바꾸지 못해서 되돌렸어요. 잠시 뒤 다시 해 주세요.'); if (box.isConnected) { syncLanes(); paint('*'); } }).then(() => { if (!--moving && box.isConnected) load(); }); };
    const relocate = (q, to, idx) => {
      const from = q.place, arr = laneOf(to).tops.filter(x => x.id !== q.id), a = arr[idx - 1], b = arr[idx], ord = a && b ? (rank(a) + rank(b)) / 2 : b ? rank(b) - 60000 : a ? rank(a) + 60000 : rank(q); let moves = [{ id: q.id, ord }];
      /* 사이가 너무 좁아졌으면 칸 전체에 자리를 새로 매긴다 */
      if (a && b && rank(b) - rank(a) < .02 && boss()) { arr.splice(idx, 0, q); moves = arr.filter(x => !on || !x.wait).map((x, i) => ({ id: x.id, ord: i * 1000 - Date.now() })); }
      const all = on ? list : Object.values(mine).filter(Array.isArray).flat(), was = [], ordOf = new Map(moves.map(m => [m.id, m.ord]));
      if (!on && from !== to) { const go = mine[from].filter(x => x.id === q.id || x.to === q.id); mine[from] = mine[from].filter(x => !go.includes(x)); mine[to].push(...go); }
      for (const x of all) { const mv = x.id === q.id || x.to === q.id; if (!mv && !ordOf.has(x.id)) continue; was.push([x, x.place, x.ord]); if (mv && on) x.place = to; if (ordOf.has(x.id)) x.ord = ordOf.get(x.id); }
      if (!on) keep(); paint([from, to]); if (on) later(() => ask({ board: 'move', place: to, moves }), () => was.forEach(([x, p, o]) => { x.place = p; if (o === undefined) delete x.ord; else x.ord = o; }));
    };
    /* 끌지 않고 옮기기: 손잡이를 누르면 나오는 창(휴대폰과 키보드에서도 쓴다) */
    const moveForm = q => {
      const l = laneOf(q.place), rest = l.tops, i = rest.findIndex(x => x.id === q.id), v = el('div', 'sheet board compose', '<p class="kicker"></p><h2>어디로 옮길까요?</h2><div class="steps4"></div><p class="kicker">다른 차시로</p><div class="goto"></div>'), shut = K.modal(v); v.onkeydown = quiet; v.prepend(K.xbtn(shut)); $('.kicker', v).textContent = [l.q.tag, l.q.name].filter(Boolean).join(' · ');
      const go = (to, k) => { shut(); K.snd('done'); const c = laneOf(to) && (list.find(x => x.id === q.id) || q); if (c) { relocate({ ...c, place: q.place }, to, k); if (to !== q.place) pick(to); } };
      for (const [t, k, off] of [['맨 위로', 0, i < 1], ['한 칸 위로', i - 1, i < 1], ['한 칸 아래로', i + 1, i >= rest.length - 1], ['맨 아래로', rest.length - 1, i >= rest.length - 1]]) { const b = el('button', 'btn sm', t); b.type = 'button'; b.disabled = off; b.onclick = () => go(q.place, k); $('.steps4', v).append(b); }
      for (const t of lanes) if (t !== l) { const b = el('button', '', `<b>${esc(t.q.tag)}</b><span>${esc(t.q.name)}</span>`); b.type = 'button'; b.style.setProperty('--lc', t.q.color); b.onclick = () => go(t.id, 0); $('.goto', v).append(b); }
    };

    /* ── 칸(차시) 만들기 · 고치기 · 치우기 ── 치운 칸의 글은 지워지지 않고, 되살리면 그대로 돌아온다 */
    const laneDo = (act, o) => {
      const old = JSON.stringify(mine.lanes), row = id => { let l = mine.lanes.find(x => x.id === id); if (!l) mine.lanes.push(l = { id, tag: '', name: '', ask: '', color: '' }); return l; };
      if (act === 'save') { const top = Math.max(...defs().map(q => q.ord < 999 ? q.ord : 0)), l = row(o.lane.id); Object.assign(l, o.lane); if (l.ord === undefined && !base.some(q => q.id === l.id)) l.ord = top + 1; } if (act === 'order') o.ids.forEach((id, i) => { row(id).ord = i; }); if (act === 'gone') row(o.id).gone = o.on;
      keep(); syncLanes(); paint(); if (on) later(() => ask({ board: 'lane', act, ...o }), () => { mine.lanes = JSON.parse(old); keep(); });
    };
    const nudge = (id, d) => { const ids = lanes.map(l => l.id), i = ids.indexOf(id), j = i + d; if (j < 0 || j >= ids.length) return; ids.splice(j, 0, ids.splice(i, 1)[0]); laneDo('order', { ids }); };
    const laneForm = q => {
      const v = el('form', 'sheet board compose laneform', `<h2>${q ? '칸 고치기' : '차시 만들기'}</h2><div class="two"><label><span>차시</span><input type="text" maxlength="8" data-k="tag" autocomplete="off"></label><label><span>이름</span><input type="text" maxlength="24" data-k="name" autocomplete="off" placeholder="예: 확률 게임 만들기"></label></div><label><span>질문이나 안내 (없어도 돼요)</span><input type="text" maxlength="120" data-k="ask" autocomplete="off"></label><div class="sw" role="group" aria-label="칸 색">${LANE.map(c => `<button type="button" data-c="${c}" style="background:${c}" aria-label="색 ${LANE.indexOf(c) + 1}"></button>`).join('')}</div><div class="row"><button class="btn main">${q ? '저장' : '만들기'}</button></div>`), shut = K.modal(v), f = k => $(`[data-k=${k}]`, v), b0 = q && base.find(x => x.id === q.id); v.onkeydown = quiet; v.prepend(K.xbtn(shut));
      const no = Math.max(0, ...defs().map(x => +(x.tag.match(/^(\d+)차$/) || [])[1] || 0)) + 1; let color = q ? q.color : LANE[lanes.length % LANE.length]; f('tag').value = q ? q.tag : no + '차'; f('name').value = q ? q.name : ''; f('ask').value = q ? q.ask : '';
      const sw = () => $$('[data-c]', v).forEach(b => b.setAttribute('aria-pressed', b.dataset.c === color)); sw(); $('.sw', v).onclick = e => { const c = e.target.dataset.c; if (c) { color = c; K.snd('pop'); sw(); } };
      if (q) {
        const r = $('.row', v), at = () => lanes.findIndex(l => l.id === q.id), mk = (t, fn) => { const b = el('button', 'btn sm', t); b.type = 'button'; b.onclick = fn; r.append(b); return b; }, L = mk('← 왼쪽으로', () => { nudge(q.id, -1); lim(); }), R = mk('오른쪽으로 →', () => { nudge(q.id, 1); lim(); }), lim = () => { L.disabled = at() < 1; R.disabled = at() >= lanes.length - 1; pick(q.id); }; lim();
        const out = mk('판에서 치우기', () => { const n = laneOf(q.id).tops.length; if (!out.dataset.sure) { out.dataset.sure = 1; out.textContent = n ? `카드 ${n}장도 함께 숨길까요?` : '정말 치울까요?'; out.classList.add('main'); return; } shut(); laneDo('gone', { id: q.id, on: true }); UI.toast('치웠어요. 차시 만들기 창에서 되살릴 수 있어요.'); }); out.disabled = lanes.length < 2;
      } else { const g = defs().filter(x => x.gone); if (g.length) { const d = el('div', 'goto', '<p class="kicker">치워 둔 칸 되살리기</p>'); for (const x of g) { const b = el('button', '', `<b>${esc(x.tag)}</b><span>${esc(x.name)}</span>`); b.type = 'button'; b.style.setProperty('--lc', x.color); b.onclick = () => { shut(); laneDo('gone', { id: x.id, on: false }); pick(x.id); K.snd('done'); }; d.append(b); } v.append(d); } }
      v.onsubmit = e => { e.preventDefault(); const val = k => f(k).value.trim(), name = val('name'); if (!name) return f('name').focus(); const l = { id: q ? q.id : 'c' + newId(), tag: val('tag'), name, ask: val('ask'), color }; if (b0) for (const k of ['tag', 'ask', 'color']) if (l[k] === b0[k]) l[k] = ''; shut(); laneDo('save', { lane: l }); pick(l.id); K.snd('done'); };
      setTimeout(() => f('name').focus({ preventScroll: true }), 60);
    };

    /* ── 끌기 ── 카드는 떠서 따라오고, 원래 카드는 놓일 자리를 보여 준다. 칸은 머리를 잡고 옆으로 끈다 */
    const cardsIn = l => [...l.stack.children].filter(n => n.classList.contains('post')), slotTo = (l, before, n) => { if (n.parentNode === l.stack && n.nextElementSibling === before) return; const near = new Set([...n.parentNode.children, ...l.stack.children]); near.delete(n); UI.flip([...near], () => l.stack.insertBefore(n, before)); held.lane = l; K.snd('step', 1); };
    const hand = UI.grab(box, {
      pick: e => { if (held || box.classList.contains('locked')) return null; const t = e.target, c = t.closest('.post.mv'); if (c) return t.closest('.rebox') ? null : { kind: 'card', node: c, now: !!t.closest('.grip') }; const h = t.closest('.lane > header'); return h && boss() && !small.matches && !t.closest('.edit') ? { kind: 'lane', node: h.parentNode } : null; },
      lift: (w, x, y) => {
        const n = w.node, r = n.getBoundingClientRect(); held = w; w.dx = x - r.left; w.next = n.nextElementSibling; w.lane = w.home = laneOf(n.closest('.lane').dataset.p); box.classList.add('dragging'); K.snd('pop'); if (w.kind === 'lane') { n.classList.add('lift'); return; }
        w.dy = Math.min(y - r.top, 200); const g = w.ghost = n.cloneNode(true); g.classList.add('ghost'); g.style.width = r.width + 'px'; document.body.append(g); n.classList.add('slot');
      },
      move: (w, x, y) => {
        const s = shelf.getBoundingClientRect(), n = w.node; if (!small.matches && y > s.top - 20) shelf.scrollLeft += UI.edge(x, s.left, s.right);
        if (w.kind === 'lane') {
          const lay = () => s.left + n.offsetLeft - shelf.offsetLeft - shelf.scrollLeft, mid = x - w.dx + n.offsetWidth / 2, rest = lanes.map(l => l.n).filter(k => k !== n).sort((a, b) => a.offsetLeft - b.offsetLeft), before = rest.find(k => s.left + k.offsetLeft - shelf.offsetLeft - shelf.scrollLeft + k.offsetWidth / 2 > mid) || adder;
          if (n.nextElementSibling !== before) { UI.flip(rest, () => shelf.insertBefore(n, before)); K.snd('step', 1); } n.style.transform = `translateX(${x - w.dx - lay()}px)`; return;
        }
        w.ghost.style.transform = `translate(${x - w.dx}px, ${y - w.dy}px) rotate(1.5deg)`;
        /* 위쪽 차시 단추에 올리면 그 칸이 열린다. 단추 위에서 놓으면 그 칸 맨 위에 놓인다 */
        const tb = $$('[data-p]', tabs).find(b => { const r = b.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }), id = tb?.dataset.p || ''; if (id !== w.tab) { $('.drop', tabs)?.classList.remove('drop'); tb?.classList.add('drop'); w.tab = id; w.since = performance.now(); } if (id) { if (id !== cur && performance.now() - w.since > 340) pick(id); return; }
        const l = small.matches ? laneOf(cur) : lanes.find(k => { const r = k.n.getBoundingClientRect(); return x >= r.left - 7 && x < r.right + 7; }); if (!l) return; const v = small.matches ? shelf : l.stack, vr = v.getBoundingClientRect(); v.scrollTop += UI.edge(y, vr.top, vr.bottom, 60);
        const top = l.stack.getBoundingClientRect().top - (small.matches ? 0 : l.stack.scrollTop), before = cardsIn(l).filter(k => k !== n).find(k => top + k.offsetTop + k.offsetHeight / 2 > y) || null; lanes.forEach(k => k.n.classList.toggle('over', k === l)); slotTo(l, before, n);
      },
      drop: async (w, ok) => {
        const n = w.node; box.classList.remove('dragging'); lanes.forEach(k => k.n.classList.remove('over')); $('.drop', tabs)?.classList.remove('drop');
        if (w.kind === 'lane') { if (!ok) shelf.insertBefore(n, w.next); const t = UI.glide(n, 'none'); n.style.transform = ''; await t; n.classList.remove('lift'); held = null; const ids = [...shelf.children].map(k => k.dataset.p).filter(Boolean); if (ids.join() !== lanes.map(l => l.id).join()) { laneDo('order', { ids }); K.snd('done'); } else paint(); return; }
        if (!ok) w.home.stack.insertBefore(n, w.next); else if (w.tab && laneOf(w.tab)) { pick(w.tab); slotTo(laneOf(w.tab), cardsIn(laneOf(w.tab)).filter(k => k !== n)[0] || null, n); }
        const l = ok ? w.lane : w.home, r = n.getBoundingClientRect(); await UI.glide(w.ghost, `translate(${r.left}px, ${r.top}px)`); w.ghost.remove(); n.classList.remove('slot'); held = null; if (!box.isConnected) return;
        const same = l === w.home && n.nextElementSibling === w.next, q = lanes.flatMap(k => k.tops).find(x => x.id === n.dataset.id); if (!ok || same || !q || !laneOf(l.id)) return paint('*'); K.snd('done'); relocate(q, l.id, cardsIn(l).indexOf(n));
      }
    });

    /* 칸 채우기: 바뀐 칸만 다시 그린다. 댓글을 쓰는 중인 칸은 다 쓸 때까지 그대로 둔다. force 는 방금 내가 고친 칸 */
    const paint = force => {
      if (held) return; const ids = new Set(list.map(q => q.id)), must = id => force === '*' || force === id || (Array.isArray(force) && force.includes(id));
      for (const l of lanes) {
        const all = [...list.filter(q => q.place === l.id), ...mine[l.id].filter(q => !ids.has(q.id)).map(q => ({ ...q, wait: true, place: l.id, like: mine.like[q.id] ? 1 : 0 })), ...OUT.filter(e => !ids.has(e.card.id) && (list.find(x => x.id === e.card.to)?.place || e.at) === l.id).map(e => ({ ...e.card, send: e.state, peek: !e.card.pic && PIC.has(e.card.id) }))], tops = all.filter(q => !q.to).sort((a, b) => rank(a) - rank(b)), s = JSON.stringify([all, role, ver]); l.tops = tops;
        $('small', l.n.firstChild).textContent = tops.length || ''; $(`[data-p="${l.id}"] i`, tabs).textContent = tops.length || '';
        if (!must(l.id)) { if (s === l.sig) continue; if ($$('.rebox input', l.stack).some(i => i.value.trim() || i === document.activeElement)) continue; }
        /* 다시 그려도 쓰던 댓글은 남긴다 */
        const said = $$('.rebox input', l.stack).filter(i => i.value).map(i => [i.closest('.post').dataset.id, i.value]);
        l.sig = s; const y = l.stack.scrollTop; l.stack.replaceChildren(...(tops.length ? tops.map(q => card(q, all.filter(k => k.to === q.id).sort((a, b) => a.t < b.t ? -1 : 1), l.id)) : [el('p', 'none', '아직 글이 없어요. 첫 글을 남겨 보세요.')])); l.stack.scrollTop = y; for (const [id, v] of said) { const i = $(`.post[data-id="${id}"] .rebox input`, l.stack); if (i) { i.value = v; i.oninput(); } }
      }
      if (on) pull();
    };
    const status = () => say((OUT.some(e => e.state === 'go') ? '저장하는 중… · ' : '') + (!on ? (C.on === true ? '지금은 이 기기에만 남아요.' : '선생님 미리 보기 · 아직 학생에게는 보이지 않아요.') : `${role === 'teacher' ? '선생님으로 들어옴 · ' : ''}글 ${list.filter(q => !q.to).length}개${role === 'teacher' && ver < 2 ? ' · 카드 옮기기와 차시 만들기는 구글 시트 코드를 새것으로 바꾸면 켜져요(나눔판 켜기.md)' : role === 'teacher' && ver < 3 ? ' · 파일 미리 보기는 구글 시트 코드를 새것으로 바꾸면 더 빨리 떠요(나눔판 켜기.md)' : role === 'teacher' ? ' · 카드와 칸을 끌어서 옮겨 보세요' : ver >= 2 ? ' · 내 카드는 끌어서 옮길 수 있어요' : ''}`));

    /* 암호: 맞는지 확인이 끝난 뒤에만 판이 열린다 */
    const gate = msg => {
      clearInterval(tm); seq++; $('.gate', box)?.remove(); box.classList.add('locked'); say(''); const needNick = !nickOf(), g = el('form', 'gate', `<p role="alert"></p><label><span>수업 암호</span><input type="text" maxlength="30" autocomplete="off" autocapitalize="none" spellcheck="false" data-g="code"></label>${needNick ? '<label><span>별명이나 번호</span><input type="text" maxlength="12" autocomplete="off" data-g="nick"></label>' : ''}<button class="btn main big">들어가기</button>`), p = $('p', g), ci = $('[data-g=code]', g), go = $('button', g); p.textContent = msg || '선생님이 알려 준 수업 암호를 적어 주세요.';
      g.onsubmit = async e => {
        e.preventDefault(); if (go.disabled) return; const c = ci.value.trim(), k = $('[data-g=nick]', g); if (!c) return ci.focus(); if (k) { const v = k.value.trim(); if (!v) return k.focus(); const no = bad(v); if (no) return nope(no); nickBox.set(v); }
        go.disabled = true; go.textContent = '확인하는 중…'; let r = null; try { r = await ask({ board: 'list', place: 'all', code: c }); } catch { /* 아래에서 알린다 */ } if (!box.isConnected) return; go.disabled = false; go.textContent = '들어가기';
        if (r?.ok) { code.set(c); UI.pals?.auto(); g.remove(); box.classList.remove('locked'); K.snd('done'); sig = ''; take(r); pick(cur, true); for (const e of OUT) if (e.state === 'fail' && e.why === 'code') e.state = 'go'; flushOut(); return tick(); }
        K.snd('no'); p.textContent = !r ? '이어지지 않았어요. 잠시 뒤 다시 눌러 주세요.' : r.why === 'code' ? '암호가 달라요. 다시 적어 주세요.' : r.why === 'off' ? '나눔판이 아직 닫혀 있어요.' : '들어가지 못했어요. 잠시 뒤 다시 눌러 주세요.'; ci.select(); ci.focus();
      };
      box.append(g); ci.focus({ preventScroll: true });
    };
    const take = (r, force) => { role = r.role; ver = r.ver || 0; $('.cats', form).hidden = role === 'teacher'; if (!r.same) { list = r.posts || []; sig = r.sig || ''; mine.lanes = Array.isArray(r.lanes) ? r.lanes : []; keep(); } for (const e of [...OUT]) if (e.state === 'ok' && (list.some(q => q.id === e.card.id) || Date.now() - Date.parse(e.card.t) > 60000)) OUT.splice(OUT.indexOf(e), 1); if (!held) syncLanes(); if (!r.same) { const have = new Set(list.map(q => q.id)); let cut = false; for (const l of lanes) { const n = mine[l.id].length; mine[l.id] = mine[l.id].filter(q => !have.has(q.id)); cut ||= mine[l.id].length !== n; } if (cut) keep(); } status(); paint(force); seed(); };
    async function load(force) {
      if (!on) { status(); return paint(force); } if (moving) return; const me = ++seq;
      try {
        const r = await ask({ board: 'list', place: 'all', sig }); if (!box.isConnected || me !== seq) return;
        if (!r.ok) { if (r.why === 'code' || r.why === 'off') return gate(r.why === 'off' ? '나눔판이 아직 닫혀 있어요.' : '암호가 바뀌었어요. 다시 적어 주세요.'); throw 0; }
        take(r, force);
      } catch { if (me === seq) say('글을 받아 오지 못했어요. 잠시 뒤 다시 해 볼게요.'); }
    }
    const tick = () => { clearInterval(tm); if (on) tm = setInterval(() => { if (!document.hidden && !busy && !held && !moving) load(); }, 15000); };
    syncLanes(); pick(cur, true); requestAnimationFrame(() => pick(cur, true)); if (on && (!code.get() || !nickOf())) gate(); else { if (on) say('글을 받는 중…'); load(); tick(); }
  };
})();

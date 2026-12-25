/* 나눔판: 차시마다 세로 칸이 하나씩 나란히 놓인 함께 쓰는 게시판 (글 · 사진 · 파일 · 링크 · 댓글 · 공감)
   PC 와 태블릿에서는 칸이 옆으로 늘어서고, 휴대폰에서는 고른 칸 하나만 보인다.
   data/world.js 의 board.on 이 "auto" 면 구글 시트 주소(sheet.url)가 적혀 있을 때만 학생에게 보인다. 선생님 보기에서는 늘 미리 볼 수 있다.
   시트가 이어져 있으면: 글은 시트의 '나눔판' 에, 사진과 파일은 선생님 드라이브에 담기고, 암호를 아는 사람에게만 보인다.
   이어져 있지 않으면: 쓴 글과 작은 사진이 이 기기에만 남는다(미리 보기용).
   이름·학교·연락처는 받지 않는다. 사진은 올리기 전에 줄이고, 찍은 곳 같은 속 정보를 뺀다. */
(() => {
  const W = window.WORLD, UI = window.UI, S = window.SYNC, C = W.board || {}, K = UI.kit, { el, esc, $, $$ } = K;
  const CATS = C.cats || ['궁금해요', '알아냈어요', '내 풀이', '제안해요'], COL = ['#d65442', '#4f7a5a', '#4e7f86', '#c98a2b'], MAX = C.max || 500, MB = 1048576;
  const MK = 'gifted-map:board', CK = 'gifted-map:board-code', NK = 'gifted-map:board-nick', linked = !!S?.linked, on = linked;
  const PLAZA = { id: 'home', tag: '모두', name: '모두의 광장', ask: '탐험하면서 떠오른 것을 무엇이든 나눠 보세요.' };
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

  UI.wall = { ask, bad, code, nickOf };                                             /* 함께 걷기(js/pals.js)도 같은 암호를 쓴다 */
  let draft = '';                                                                  /* 올리다 만 글은 창을 닫아도 남는다 */
  const ago = t => { const d = new Date(t), m = Math.floor((Date.now() - d) / 60000); return !(m >= 1) ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.floor(m / 60) + '시간 전' : `${d.getMonth() + 1}월 ${d.getDate()}일`; };
  const LANE = ['#e8b84a', '#d65442', '#4f7a5a', '#4e7f86', '#c98a2b', '#7d6aa6', '#b8607a'];

  UI.boardReset = () => { mine = {}; draft = ''; PIC.clear(); try { localStorage.removeItem(MK); sessionStorage.removeItem(CK); sessionStorage.removeItem(NK); } catch { /* 괜찮음 */ } };
  UI.boardOn = teacher => !!(C.on === true || (C.on === 'auto' && linked) || teacher);
  UI.plaza = PLAZA; document.body.classList.toggle('boardon', UI.boardOn(false));

  UI.board = focus => {
    const box = el('div', 'sheet board padlet'), isles = [PLAZA, ...W.places.filter(q => !q.sealed && (!UI.isOpen || UI.isOpen(q)))], small = matchMedia('(max-width: 700px)');
    let cur = isles.some(q => q.id === focus?.id) ? focus.id : 'home', cat = 0, list = [], sig = '', role = '', busy = false, tm = 0, seq = 0, att = null, to = cur, shutForm = null; const openKids = new Set();
    const close = K.modal(box, 'wide full', { firm: true, stop: () => { clearInterval(tm); document.removeEventListener('paste', onPaste); document.body.classList.remove('boarding'); } }); document.body.classList.add('boarding'); isles.forEach(q => mine[q.id] ||= []); mine.like ||= {}; mine.own ||= {};
    const quiet = e => { if (e.key !== 'Escape') e.stopPropagation(); }, nope = t => { K.snd('no'); UI.toast(t); }; box.onkeydown = quiet;

    /* 위쪽: 제목 · 상태 · 차시 고르기 */
    const top = el('header', 'bhead', '<h2>나눔판</h2><p class="fine state" role="status"></p>'), state = $('.state', top), say = t => { state.textContent = t; };
    if (/^https:\/\//.test(C.files || '')) { const a = el('a', 'btn sm', '패들렛 열기'); a.href = C.files; a.target = '_blank'; a.rel = 'noopener'; top.append(a); }
    const tagOf = q => q.id === 'home' ? '광장' : q.tag, tabs = el('nav', 'isles', isles.map(q => `<button type="button" data-p="${q.id}" title="${esc(q.name)}">${esc(tagOf(q))}<i></i></button>`).join('')); tabs.setAttribute('aria-label', '차시 고르기'); tabs.onclick = e => { const b = e.target.closest('[data-p]'); if (b) { K.snd('pop'); pick(b.dataset.p); } };

    /* 차시마다 세로 칸 하나 */
    const shelf = el('div', 'shelf'), lanes = isles.map((q, i) => {
      const n = el('section', 'lane', `<header><b class="no">${esc(tagOf(q))}</b><h3>${esc(q.name)}</h3><small></small></header><p class="ask"></p><button type="button" class="plus" aria-label="${esc(tagOf(q))} 칸에 올리기">＋</button><div class="stack"><p class="none">글을 받는 중…</p></div>`); n.dataset.p = q.id; n.style.setProperty('--lc', LANE[i % LANE.length]); $('.ask', n).textContent = q.ask || PLAZA.ask; $('.plus', n).onclick = () => { K.snd('pop'); compose(q.id); };
      n.addEventListener('dragover', e => { if (hasFile(e)) { e.preventDefault(); lanes.forEach(l => l.n.classList.toggle('over', l.n === n)); } }); n.addEventListener('dragleave', e => { if (!n.contains(e.relatedTarget)) n.classList.remove('over'); });
      n.addEventListener('drop', e => { n.classList.remove('over'); if (e.dataTransfer?.files?.length) { e.preventDefault(); e.stopPropagation(); attach(e.dataTransfer.files[0], q.id); } });
      shelf.append(n); return { id: q.id, q, n, stack: $('.stack', n), sig: null };
    }), laneOf = id => lanes.find(l => l.id === id), hasFile = e => [...(e.dataTransfer?.types || [])].includes('Files');
    box.addEventListener('dragover', e => { if (hasFile(e)) e.preventDefault(); }); box.addEventListener('drop', e => { if (e.dataTransfer?.files?.length) e.preventDefault(); });
    const fab = el('button', 'btn main big fab', '＋ 올리기'); fab.type = 'button'; fab.onclick = () => { K.snd('pop'); compose(cur); };
    box.append(K.xbtn(close), top, tabs, shelf, fab);
    const pick = (id, calm) => { cur = id; $$('[data-p]', tabs).forEach(b => b.dataset.p === id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); lanes.forEach(l => l.n.classList.toggle('on', l.id === id)); if (small.matches) shelf.scrollTop = 0; else { const l = laneOf(id).n; shelf.scrollTo({ left: l.offsetLeft - shelf.offsetLeft - 16, behavior: calm ? 'auto' : 'smooth' }); } };

    /* 올리는 창 */
    const form = el('form', 'write', `<div class="cats" role="group" aria-label="글의 갈래">${CATS.map((c, i) => `<button type="button" data-c="${i}" style="--cc:${COL[i % 4]}">${esc(c)}</button>`).join('')}</div>
      <textarea rows="5" maxlength="${MAX}" aria-label="나눌 글" placeholder="생각, 풀이, 궁금한 점을 자유롭게 적어 주세요."></textarea>
      <div class="att" hidden></div>
      <label class="linkbox" hidden><span>링크</span><input type="url" maxlength="500" inputmode="url" placeholder="https://" autocomplete="off"></label>
      <div class="row"><span class="adds"><label class="btn sm">사진<input type="file" accept="image/*" data-f="pic"></label><label class="btn sm">파일<input type="file" accept=".pdf,.hwp,.hwpx,.docx,.pptx,.xlsx,.jpg,.jpeg,.png" data-f="doc"></label><button type="button" class="btn sm" data-a="link">링크</button></span><span class="send"><span class="fine cnt"></span><button class="btn main">올리기</button></span></div>
      <p class="fine">별명이나 번호로 보입니다. 이름, 학교, 연락처는 적지 않아요. 사진에 얼굴, 이름표, 교복이 나오지 않게 해 주세요.</p>`), ta = $('textarea', form), lk = $('.linkbox', form), chip = $('.att', form);
    const mark = () => $$('[data-c]', form).forEach((b, i) => b.setAttribute('aria-pressed', i === cat)), count = () => { draft = ta.value; $('.cnt', form).textContent = `${ta.value.length} / ${MAX}`; }; ta.value = draft; ta.oninput = count; mark(); count();
    const compose = id => {
      if (box.classList.contains('locked')) return; to = id; const q = laneOf(id).q; if (shutForm) { $('.where', form.parentNode).textContent = `${tagOf(q)} · ${q.name}`; return; }
      const v = el('div', 'sheet board compose', `<p class="kicker where">${esc(tagOf(q))} · ${esc(q.name)}</p><h2>올리기</h2>`), shut = K.modal(v, '', { stop: () => { shutForm = null; } }); shutForm = shut; v.onkeydown = quiet; v.prepend(K.xbtn(shut)); v.append(form); setTimeout(() => ta.focus({ preventScroll: true }), 60);
    };
    form.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.c) { cat = +b.dataset.c; K.snd('pop'); mark(); } if (b.dataset.a === 'link') { lk.hidden = !lk.hidden; if (!lk.hidden) $('input', lk).focus(); else $('input', lk).value = ''; } };

    /* 붙이기: 단추 · 칸에 끌어다 놓기 · 붙여넣기 */
    const drop = () => { att = null; chip.hidden = true; chip.replaceChildren(); };
    const attach = async (f, id = to) => {
      if (!f || busy || box.classList.contains('locked')) return; const ext = extOf(f.name), pic = /^image\//.test(f.type) || /^(jpe?g|png|webp|gif|heic|heif|bmp)$/.test(ext); say('파일을 준비하는 중…');
      try {
        if (pic) { const r = await shrink(f); att = { name: '사진.jpg', ...r }; }
        else { if (!DOC[ext]) return nope(WHY.type); const max = role === 'teacher' ? 20 : 8; if (f.size > max * MB) return nope(`파일이 너무 커요. ${max}MB까지 올릴 수 있어요.`); if (!on) return nope('문서는 구글 드라이브를 이은 뒤에 올릴 수 있어요.'); att = { name: f.name, data: await read64(f) }; }
      } catch { return nope(pic ? '이 사진은 열 수 없어요. 화면을 찍어서 올려 보세요.' : '파일을 읽지 못했어요.'); } finally { status(); }
      const base = att.name.slice(0, -(extOf(att.name).length + 1)); chip.hidden = false; chip.innerHTML = `${att.thumb ? `<img alt="올릴 사진" src="data:image/jpeg;base64,${att.thumb}">` : `<i class="ext">${esc(extOf(att.name))}</i>`}<label ${att.thumb ? 'hidden' : ''}><span>파일 이름</span><input type="text" maxlength="40" value="${esc(base)}"></label><button type="button" class="btn sm">빼기</button>`; $('button', chip).onclick = drop; if (box.isConnected) compose(id); K.snd('pop');
    };
    $$('input[type=file]', form).forEach(i => i.onchange = () => { attach(i.files[0]); i.value = ''; });
    function onPaste(e) { const f = [...(e.clipboardData?.files || [])][0]; if (f && !box.classList.contains('locked')) { e.preventDefault(); attach(f, shutForm ? to : cur); } } document.addEventListener('paste', onPaste);

    /* 보내기: 글과 댓글이 함께 쓴다 */
    const send = async (q, at) => {
      if (!on) { const o = { ...q, nick: nickOf() || '나', t: new Date().toISOString() }; if (q.file) { o.pic = true; o.thumb = q.file.thumb; o.file = q.file.name; } mine[at].push(o); mine[at] = mine[at].slice(-30); if (!keep()) { mine[at].pop(); nope('이 기기에 더 담을 자리가 없어요.'); return false; } return true; }
      let r; try { r = await ask({ board: 'add', place: at, post: q }, q.file ? 2 : 3); } catch { nope('올리지 못했어요. 쓴 것은 그대로 있어요.'); return false; }
      if (!r.ok) { if (r.why === 'code') { shutForm?.(); gate('암호가 바뀌었어요. 다시 적어 주세요.'); return false; } nope(WHY[r.why] || '올리지 못했어요. 쓴 것은 그대로 있어요.'); return false; }
      mine.own[q.id] = 1; if (r.wait) mine[at].push({ ...q, file: q.file?.name || '', pic: false, nick: nickOf(), t: new Date().toISOString() }); if (q.file?.thumb) PIC.set(q.id, q.file.thumb); keep(); UI.toast(r.wait ? '올렸어요. 선생님이 살펴본 뒤 모두에게 보여요.' : '올렸어요!'); return true;
    };
    form.onsubmit = async e => {
      e.preventDefault(); if (busy) return; const at = to, t = ta.value.trim(), link = $('input', lk).value.trim(); if (t.length < 2 && !att && !link) { ta.focus(); return; }
      let file = null; if (att) { const n = $('input', chip).value.trim().replace(/[\\/:*?"<>|]/g, ' ') || '파일'; file = { ...att, name: n + '.' + extOf(att.name) }; }
      const no = bad(t + ' ' + (file ? file.name : '')); if (no) return nope(no); if (link && !/^https:\/\/[^\s"'<>\\]{4,}$/.test(link)) return nope(WHY.link);
      const go = $('.btn.main', form); busy = true; go.disabled = true; go.textContent = '올리는 중…'; const ok = await send({ id: newId(), to: '', cat: CATS[cat], text: t, link, file }, at); busy = false; go.disabled = false; go.textContent = '올리기';
      if (ok) { ta.value = ''; $('input', lk).value = ''; lk.hidden = true; count(); drop(); shutForm?.(); K.snd('done'); if (small.matches) pick(at); laneOf(at).stack.scrollTop = 0; load(at); }
    };

    /* 글 한 장 */
    const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return '링크'; } };
    const card = (q, kids, at) => {
      const i = Math.max(0, CATS.indexOf(q.cat)), a = el('article', 'post' + (q.wait || q.hide ? ' wait' : '') + (q.by === 't' ? ' teach' : '')), own = mine.own[q.id] || !on; a.dataset.id = q.id; a.style.setProperty('--cc', COL[i % 4]); const doc = q.file && !q.pic, fold = kids.length > 4 && !openKids.has(q.id), seen = fold ? kids.slice(-3) : kids;
      a.innerHTML = `<p class="top"><b>${esc(q.nick)}</b><em>${q.by === 't' ? '자료' : esc(q.cat)}</em><small>${q.hide ? '가려 둔 글' : q.wait ? (on ? '선생님이 살펴보는 중' : '나만 보여요') : esc(ago(q.t))}</small></p>${q.pic ? `<button type="button" class="pic" data-a="file" aria-label="사진 크게 보기"><img data-pic="${esc(q.id)}" alt="${esc(q.nick)}의 사진"></button>` : ''}${q.text ? `<p class="body">${esc(q.text)}</p>` : ''}${doc ? `<button type="button" class="doc" data-a="file"><i class="ext">${esc(extOf(q.file))}</i><span>${esc(q.file)}</span></button>` : ''}${q.link ? `<a class="doc" target="_blank" rel="noopener noreferrer nofollow"><i class="ext">링크</i><span>${esc(host(q.link))}</span></a>` : ''}<div class="acts"><button type="button" data-a="like" aria-pressed="${!!mine.like[q.id]}">나도 그래요 ${q.like || 0}</button>${own ? '<button type="button" data-a="del">지우기</button>' : ''}${role === 'teacher' && !own ? `<button type="button" data-a="show">${q.hide ? '다시 보이기' : '가리기'}</button>` : ''}</div>${q.teacher ? `<p class="reply teacher"><b>선생님</b>${esc(q.teacher)}</p>` : ''}${fold ? `<button type="button" class="more" data-a="kids">댓글 ${kids.length}개 모두 보기</button>` : ''}${seen.map(k => `<p class="reply${k.by === 't' ? ' teacher' : ''}${k.wait || k.hide ? ' wait' : ''}"><b>${esc(k.nick)}</b>${esc(k.text)}${mine.own[k.id] || !on ? `<button type="button" data-a="del" data-k="${esc(k.id)}">지우기</button>` : role === 'teacher' ? `<button type="button" data-a="show" data-k="${esc(k.id)}">${k.hide ? '다시 보이기' : '가리기'}</button>` : ''}</p>`).join('')}<form class="rebox"><input type="text" maxlength="200" placeholder="댓글 달기" aria-label="댓글" autocomplete="off"><button class="btn sm main">달기</button></form>`;
      if (q.link && /^https:\/\//.test(q.link)) $('a.doc', a).href = q.link;
      if (q.pic) { if (q.thumb) PIC.set(q.id, q.thumb); if (PIC.has(q.id)) { $('.pic img', a).src = 'data:image/jpeg;base64,' + PIC.get(q.id); $('.pic', a).classList.add('got'); } else wait.add(q.id); }
      const re = $('.rebox', a), ri = $('input', re); ri.oninput = () => re.classList.toggle('has', !!ri.value.trim());
      re.onsubmit = async e => { e.preventDefault(); const t = ri.value.trim(), no = bad(t); if (t.length < 2 || busy) return ri.focus(); if (no) return nope(no); const b = $('button', re); busy = true; b.disabled = true; const ok = await send({ id: newId(), to: q.id, cat: q.cat, text: t, link: '', file: null }, at); busy = false; b.disabled = false; if (ok) { ri.value = ''; ri.blur(); re.classList.remove('has'); K.snd('done'); load(at); } };
      a.onclick = async e => {
        const b = e.target.closest('[data-a]'); if (!b) return; const k = b.dataset.a, id = b.dataset.k || q.id;
        if (k === 'file') return openFile(q); if (k === 'kids') { openKids.add(q.id); return paint(at); }
        if (k === 'like') { if (mine.like[q.id]) return; mine.like[q.id] = 1; keep(); q.like = (q.like || 0) + 1; K.snd('pop'); b.setAttribute('aria-pressed', 'true'); b.textContent = `나도 그래요 ${q.like}`; if (on && !q.wait) ask({ board: 'like', place: at, id: q.id }).catch(() => {}); return; }
        if (k === 'del') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '정말 지울까요?'; return; } b.disabled = true; if (on) { try { const r = await ask({ board: 'del', place: at, id }); if (!r.ok) throw 0; } catch { b.disabled = false; return nope('지우지 못했어요.'); } } mine[at] = mine[at].filter(x => x.id !== id && x.to !== id); delete mine.own[id]; keep(); K.snd('pop'); return load(at); }
        if (k === 'show') { const t = id === q.id ? q : kids.find(x => x.id === id); b.disabled = true; try { await ask({ board: 'show', place: at, id, on: !!t.hide }); } catch { nope('바꾸지 못했어요.'); } load(at); }
      };
      return a;
    };

    /* 크게 보기 · 내려받기 */
    const openFile = async q => {
      const v = el('div', 'viewer look'), bar = el('div', 'viewer-bar', `<b>${esc(q.file || '사진')}</b>`), body = el('div', 'body', q.pic && PIC.has(q.id) ? `<img alt="" src="data:image/jpeg;base64,${PIC.get(q.id)}">` : '<p>받는 중…</p>'); let url = ''; const shut = K.modal(v, 'wide', { stop: () => { if (url) setTimeout(() => URL.revokeObjectURL(url), 60000); } }); bar.append(K.xbtn(shut)); v.append(bar, body); if (!on) return;
      try { const r = await ask({ board: 'file', id: q.id }); if (!r.ok) throw 0; url = URL.createObjectURL(blobOf(r.data, r.name)); const ext = extOf(r.name), a = el('a', 'btn sm', '내려받기'); a.href = url; a.download = r.name; bar.insertBefore(a, bar.lastChild);
        if (q.pic) $('img', body) ? $('img', body).src = url : body.innerHTML = `<img alt="" src="${url}">`; else if (ext === 'pdf') { body.innerHTML = ''; const f = el('iframe'); f.src = url; f.title = r.name; body.append(f); } else body.innerHTML = `<p>${esc(r.name)}<br>위쪽 <b>내려받기</b>를 눌러 여세요.</p>`; } catch { if (!$('img', body)) body.innerHTML = '<p>파일을 받아 오지 못했어요. 잠시 뒤 다시 눌러 주세요.</p>'; }
    };

    /* 칸 채우기: 바뀐 칸만 다시 그린다. 댓글을 쓰는 중인 칸은 다 쓸 때까지 그대로 둔다. force 는 방금 내가 고친 칸 */
    const paint = force => {
      const ids = new Set(list.map(q => q.id));
      for (const l of lanes) {
        const all = [...list.filter(q => q.place === l.id), ...mine[l.id].filter(q => !ids.has(q.id)).map(q => ({ ...q, wait: true, like: mine.like[q.id] ? 1 : 0 }))], tops = all.filter(q => !q.to).sort((a, b) => (b.by === 't') - (a.by === 't') || (a.t < b.t ? 1 : -1)), s = JSON.stringify([all, role]);
        $('small', l.n.firstChild).textContent = tops.length || ''; $(`[data-p="${l.id}"] i`, tabs).textContent = tops.length || '';
        if (force !== l.id) { if (s === l.sig) continue; if ($$('.rebox input', l.stack).some(i => i.value.trim() || i === document.activeElement)) continue; }
        l.sig = s; const y = l.stack.scrollTop; l.stack.replaceChildren(...(tops.length ? tops.map(q => card(q, all.filter(k => k.to === q.id).sort((a, b) => a.t < b.t ? -1 : 1), l.id)) : [el('p', 'none', '아직 글이 없어요. 첫 글을 남겨 보세요.')])); l.stack.scrollTop = y;
      }
      if (on) pull();
    };
    const status = () => say(!on ? (C.on === true ? '지금은 이 기기에만 남아요.' : '선생님 미리 보기 · 아직 학생에게는 보이지 않아요.') : `${role === 'teacher' ? '선생님으로 들어옴 · ' : ''}글 ${list.filter(q => !q.to).length}개`);

    /* 암호: 맞는지 확인이 끝난 뒤에만 판이 열린다 */
    const gate = msg => {
      clearInterval(tm); seq++; $('.gate', box)?.remove(); box.classList.add('locked'); say(''); const needNick = !nickOf(), g = el('form', 'gate', `<p role="alert"></p><label><span>수업 암호</span><input type="text" maxlength="30" autocomplete="off" autocapitalize="none" spellcheck="false" data-g="code"></label>${needNick ? '<label><span>별명이나 번호</span><input type="text" maxlength="12" autocomplete="off" data-g="nick"></label>' : ''}<button class="btn main big">들어가기</button>`), p = $('p', g), ci = $('[data-g=code]', g), go = $('button', g); p.textContent = msg || '선생님이 알려 준 수업 암호를 적어 주세요.';
      g.onsubmit = async e => {
        e.preventDefault(); if (go.disabled) return; const c = ci.value.trim(), k = $('[data-g=nick]', g); if (!c) return ci.focus(); if (k) { const v = k.value.trim(); if (!v) return k.focus(); const no = bad(v); if (no) return nope(no); nickBox.set(v); }
        go.disabled = true; go.textContent = '확인하는 중…'; let r = null; try { r = await ask({ board: 'list', place: 'all', code: c }); } catch { /* 아래에서 알린다 */ } if (!box.isConnected) return; go.disabled = false; go.textContent = '들어가기';
        if (r?.ok) { code.set(c); UI.pals?.auto(); g.remove(); box.classList.remove('locked'); K.snd('done'); sig = ''; take(r); pick(cur, true); return tick(); }
        K.snd('no'); p.textContent = !r ? '이어지지 않았어요. 잠시 뒤 다시 눌러 주세요.' : r.why === 'code' ? '암호가 달라요. 다시 적어 주세요.' : r.why === 'off' ? '나눔판이 아직 닫혀 있어요.' : '들어가지 못했어요. 잠시 뒤 다시 눌러 주세요.'; ci.select(); ci.focus();
      };
      box.append(g); ci.focus({ preventScroll: true });
    };
    const take = (r, force) => { role = r.role; $('.cats', form).hidden = role === 'teacher'; if (!r.same) { list = r.posts || []; sig = r.sig || ''; const have = new Set(list.map(q => q.id)); let cut = false; for (const l of lanes) { const n = mine[l.id].length; mine[l.id] = mine[l.id].filter(q => !have.has(q.id)); cut ||= mine[l.id].length !== n; } if (cut) keep(); } status(); paint(force); };
    async function load(force) {
      if (!on) { status(); return paint(force); } const me = ++seq;
      try {
        const r = await ask({ board: 'list', place: 'all', sig }); if (!box.isConnected || me !== seq) return;
        if (!r.ok) { if (r.why === 'code' || r.why === 'off') return gate(r.why === 'off' ? '나눔판이 아직 닫혀 있어요.' : '암호가 바뀌었어요. 다시 적어 주세요.'); throw 0; }
        take(r, force);
      } catch { if (me === seq) say('글을 받아 오지 못했어요. 잠시 뒤 다시 해 볼게요.'); }
    }
    const tick = () => { clearInterval(tm); if (on) tm = setInterval(() => { if (!document.hidden && !busy) load(); }, 15000); };
    pick(cur, true); requestAnimationFrame(() => pick(cur, true)); if (on && (!code.get() || !nickOf())) gate(); else { if (on) say('글을 받는 중…'); load(); tick(); }
  };
})();

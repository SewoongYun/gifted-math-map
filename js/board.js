/* 나눔판: 섬마다 하나씩 있는 의견 게시판
   data/world.js 의 board 가 꺼져 있으면(on: false) 학생에게는 보이지 않고, 선생님 보기에서만 미리 볼 수 있다.
   구글 시트(sheet.url)가 이어져 있으면: 글을 시트의 '나눔판' 에 보내고, 선생님이 '보이기' 에 표시한 글만 받아 온다.
   이어져 있지 않으면: 쓴 글이 이 기기에만 남는다(연습용).
   이름·학교·연락처는 받지 않는다. 사진과 파일은 올리지 않는다. */
(() => {
  const W = window.WORLD, UI = window.UI, S = window.SYNC, C = W.board || {}, K = UI.kit, { el, esc, $, $$ } = K;
  const CATS = C.cats || ['궁금해요', '알아냈어요', '내 풀이', '제안해요'], COL = ['#d65442', '#4f7a5a', '#4e7f86', '#c98a2b'], MAX = C.max || 200, MK = 'gifted-map:board', CK = 'gifted-map:board-code';
  let mine = {}; try { mine = JSON.parse(localStorage.getItem(MK)) || {}; } catch { mine = {}; }
  const keep = () => { try { localStorage.setItem(MK, JSON.stringify(mine)); } catch { /* 저장 못 해도 계속 */ } };
  const code = { get: () => { try { return sessionStorage.getItem(CK) || ''; } catch { return code.v || ''; } }, set: v => { code.v = v; try { sessionStorage.setItem(CK, v); } catch { /* 이번 화면에서만 */ } } };
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const ask = body => fetch(W.sheet.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ key: W.sheet.key || '', who: S.who, code: code.get(), ...body }) }).then(r => r.json());

  /* 올리기 전에 거르기: 연락처·주소가 될 만한 글 */
  const bad = t => /01\d[\s.-]?\d{3,4}[\s.-]?\d{4}|\d{2,3}[.-]\d{3,4}[.-]\d{4}/.test(t) ? '전화번호는 적지 않아요.' : /[\w.+-]+@[\w-]+\.\w+/.test(t) ? '이메일은 적지 않아요.' : /https?:\/\/|www\./i.test(t) ? '링크는 올릴 수 없어요.' : /[가-힣]{2,}(중학교|초등학교|고등학교)|[가-힣]{2,}중\s*\d학년/.test(t) ? '학교 이름은 적지 않아요.' : '';

  UI.boardReset = () => { mine = {}; try { localStorage.removeItem(MK); sessionStorage.removeItem(CK); } catch { /* 괜찮음 */ } };
  UI.boardOn = teacher => !!(C.on || teacher);
  UI.board = p => {
    const on = !!S?.on, box = el('div', 'sheet board'); let cat = 0, reply = null, list = [], busy = false, tm = 0;
    const close = K.modal(box, 'wide', { stop: () => clearInterval(tm) }); my();
    function my() { mine[p.id] ||= []; mine.like ||= {}; }
    box.append(K.xbtn(close), el('header', '', `<p class="kicker">${esc(p.tag)} · ${esc(p.name)}</p><h2>나눔판</h2>${p.ask ? `<p class="ask"></p>` : ''}<p class="fine state"></p>`)); if (p.ask) $('.ask', box).textContent = p.ask;
    const form = el('form', 'write', `<div class="cats" role="group" aria-label="글의 갈래">${CATS.map((c, i) => `<button type="button" data-c="${i}" style="--cc:${COL[i % 4]}">${esc(c)}</button>`).join('')}</div><p class="to" hidden></p><textarea rows="3" maxlength="${MAX}" aria-label="나눌 글" placeholder="한 가지만 짧게. 왜 그렇게 생각했는지도 적어 주세요."></textarea><div class="row"><span class="fine cnt"></span><button class="btn main">올리기</button></div><p class="fine">별명이나 번호로 보입니다. 이름, 학교, 연락처는 적지 않아요.</p>`), wall = el('div', 'wall'), state = $('.state', box), ta = $('textarea', form);
    if (/^https:\/\//.test(C.files || '')) { const a = el('a', 'btn sm', '사진과 파일은 패들렛에'); a.href = C.files; a.target = '_blank'; a.rel = 'noopener'; $('.row', form).prepend(a); }
    box.append(form, wall); form.onkeydown = e => { if (e.key !== 'Escape') e.stopPropagation(); };
    const mark = () => $$('[data-c]', form).forEach((b, i) => b.setAttribute('aria-pressed', i === cat)), count = () => $('.cnt', form).textContent = `${ta.value.length} / ${MAX}`;
    $('.cats', form).onclick = e => { const b = e.target.closest('[data-c]'); if (b) { cat = +b.dataset.c; K.snd('pop'); mark(); } }; ta.oninput = count; mark(); count();
    const setReply = q => { reply = q; const t = $('.to', form); t.hidden = !q; t.innerHTML = q ? `<b>${esc(q.nick)}</b>의 글에 답하기 <button type="button">그만두기</button>` : ''; if (q) { $('button', t).onclick = () => setReply(null); form.scrollIntoView({ block: 'nearest' }); ta.focus(); } };

    form.onsubmit = async e => { e.preventDefault(); const t = ta.value.trim(); if (busy) return; if (t.length < 2) { ta.focus(); return; } const no = bad(t); if (no) { K.snd('no'); UI.toast(no); return; }
      const q = { id: newId(), to: reply?.id || '', cat: CATS[cat], text: t, nick: S?.who?.nick || '나', t: new Date().toISOString() };
      if (on) { busy = true; let ok = false, why = ''; try { const r = await ask({ board: 'add', place: p.id, placeName: p.name, post: q }); ok = r.ok; why = r.why; } catch { /* 아래에서 알림 */ } busy = false; if (!ok) { K.snd('no'); if (why === 'code') return gate('수업 암호가 달라요.'); UI.toast(why === 'many' ? '조금 쉬었다가 올려 주세요.' : why === 'who' ? '이름표가 비어 있어요. 설정의 다시 꾸미기에서 적어 주세요.' : why === 'bad' ? '연락처나 링크는 올릴 수 없어요.' : '올리지 못했어요. 글은 그대로 있어요.'); return; } }
      mine[p.id].push(q); mine[p.id] = mine[p.id].slice(-40); keep(); ta.value = ''; count(); setReply(null); K.snd('done'); UI.toast(on ? '올렸어요. 선생님이 살펴본 뒤 모두에게 보여요.' : '이 기기에 적어 두었어요.'); load(); };

    const card = (q, kids) => { const i = Math.max(0, CATS.indexOf(q.cat)), a = el('article', 'post' + (q.wait ? ' wait' : '')); a.style.setProperty('--cc', COL[i % 4]); a.innerHTML = `<p class="top"><em>${esc(q.cat)}</em><b>${esc(q.nick)}</b>${q.wait ? `<small>${on ? '선생님이 살펴보는 중' : '나만 보여요'}</small>` : ''}</p><p class="body">${esc(q.text)}</p>${q.teacher ? `<p class="reply teacher"><b>선생님</b>${esc(q.teacher)}</p>` : ''}${kids.map(k => `<p class="reply${k.wait ? ' wait' : ''}"><b>${esc(k.nick)}</b>${esc(k.text)}</p>`).join('')}<div class="acts"><button type="button" data-a="like" aria-pressed="${!!mine.like[q.id]}">나도 그래요 ${q.like || 0}</button><button type="button" data-a="re">답하기</button>${q.wait && !on ? '<button type="button" data-a="del">지우기</button>' : ''}</div>`;
      a.onclick = async e => { const k = e.target.dataset?.a; if (k === 're') setReply(q); if (k === 'del') { mine[p.id] = mine[p.id].filter(x => x.id !== q.id && x.to !== q.id); keep(); load(); } if (k === 'like' && !mine.like[q.id]) { mine.like[q.id] = 1; keep(); q.like = (q.like || 0) + 1; K.snd('pop'); paint(); if (on && !q.wait) ask({ board: 'like', place: p.id, id: q.id }).catch(() => {}); } }; return a; };
    const paint = () => { const ids = new Set(list.map(q => q.id)), all = [...list, ...mine[p.id].filter(q => !ids.has(q.id)).map(q => ({ ...q, wait: true, like: mine.like[q.id] ? 1 : 0 }))].sort((a, b) => a.t < b.t ? 1 : -1), top = all.filter(q => !q.to || !all.some(x => x.id === q.to)); wall.replaceChildren(...top.map(q => card(q, all.filter(k => k.to === q.id).reverse()))); if (!top.length) wall.append(el('p', 'none', '아직 글이 없어요. 첫 글을 남겨 보세요.')); };
    const say = t => { state.textContent = t; };
    const gate = msg => { clearInterval(tm); form.hidden = true; const g = el('form', 'gate', `<label><span>${esc(msg || '선생님이 알려 준 수업 암호를 적어 주세요.')}</span><input type="text" maxlength="20" autocomplete="off" aria-label="수업 암호"></label><button class="btn main">들어가기</button>`); g.onkeydown = e => e.stopPropagation(); g.onsubmit = e => { e.preventDefault(); code.set($('input', g).value.trim()); form.hidden = false; wall.replaceChildren(); begin(); }; wall.replaceChildren(g); say(''); $('input', g).focus(); };
    async function load() { if (!on) { list = []; say(C.on ? '지금은 이 기기에만 남아요. 선생님이 기록장을 이으면 함께 볼 수 있어요.' : '선생님 미리 보기 · 아직 학생에게는 보이지 않아요. 켜는 법은 "나눔판 켜기.md" 에 있어요.'); paint(); return; }
      try { const r = await ask({ board: 'list', place: p.id }); if (!box.isConnected) return; if (!r.ok) { if (r.why === 'code') return gate(code.get() ? '수업 암호가 달라요.' : ''); if (r.why === 'off') { say('나눔판이 아직 닫혀 있어요.'); return paint(); } throw 0; } list = r.posts || []; const have = new Set(list.map(q => q.id)), n = mine[p.id].length; mine[p.id] = mine[p.id].filter(q => !have.has(q.id)); if (mine[p.id].length !== n) keep(); say(`글 ${list.length}개 · ${new Date().toTimeString().slice(0, 5)}에 새로 받음`); paint(); } catch { say('글을 받아 오지 못했어요. 잠시 뒤 다시 해 볼게요.'); if (!wall.children.length) paint(); } }
    const begin = () => { load(); clearInterval(tm); if (on) tm = setInterval(() => { if (!document.hidden) load(); }, 30000); }; begin();
  };
})();

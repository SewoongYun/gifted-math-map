/* 우연의 군도 — 무대
   바깥은 출렁다리로 이어진 하늘섬(tiles.js), 안은 잘라 놓은 상자 같은 방(rooms.js).
   작은 도트 화면에 그린 뒤 크게 늘려 보여 준다. 자리는 바닥 (x, y), 화면은 (x − y, (x + y)/2 − z). */
import './critters.js';

const W = window.WORLD, UI = window.UI, SND = window.SND, { TS, PITCH, PA, GRID, ROUTE, LINKS, RISE, org, ZONE, ZC } = TILE;
const $ = s => document.querySelector(s), body = document.body, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (dt, k) => 1 - Math.exp(-dt * k), hash = PX.hash;

/* ── 기록: 이 기기에만(시트가 이어져 있으면 그쪽으로도) ── */
const KEY = 'gifted-map:v1'; let save = {}; try { save = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { save = {}; }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 저장 못 해도 계속 */ } };
const SYNC = window.SYNC, placeOf = id => W.places.find(p => p.id === id), isleName = p => W.acts.find(a => a.id === p.act)?.isle || '';
function track(g, id, v, old) {
  if (!SYNC?.on) return;
  if (g === 'visited' || g === 'memo') { const p = placeOf(id); if (!p) return; const o = { place: p.id, placeName: p.name, isle: isleName(p) }; if (g === 'visited') { if (!old) SYNC.log('방문', o); } else SYNC.text('소감', { ...o, book: '', field: '소감', text: v }); return; }
  const [pid, bi] = id.split(':'), p = placeOf(pid), b = p?.books[+bi]; if (!b) return; const o = { place: p.id, placeName: p.name, isle: isleName(p), book: bi, bookTitle: b.title };
  if (g === 'seen') { if (!old) SYNC.log('펼침', o); } else if (g === 'solved') { if (!old) SYNC.log('자물쇠', { ...o, text: '풀었음' }); }
  else if (g === 'toys') { const n = v.filter(Boolean).length; if (n > (old || []).filter(Boolean).length) SYNC.log('체험', { ...o, text: `미션 ${n}/3` }); }
  else if (g === 'notes') (v || []).forEach((t, i) => { if (t !== (old || [])[i]) SYNC.text('수첩', { ...o, field: b.open?.fields?.[i] || String(i + 1), text: t }); });
}
UI.store = { get: (g, id) => save[g]?.[id], set(g, id, v) { const old = save[g]?.[id]; (save[g] ||= {})[id] = v; persist(); track(g, id, v, old); } };
if (SYNC) { SYNC.who = save.me ? { id: SYNC.dev, ...save.me, job: W.jobs.find(j => j.id === save.look?.job)?.name || '' } : null; SYNC.stats = () => { const s = UI.progress(false); return { visited: s.visited, seen: s.seen, solved: s.solved, wrote: s.wrote }; }; }
const openQ = new URLSearchParams(location.search).get('open'), openList = openQ ? openQ.split(',') : W.open, isOpen = p => !p.sealed && (openList === 'all' || openList.includes(p.id));

/* ── 화면 ── */
const cv = $('#cv'), vq = cv.getContext('2d'), low = PX.cv(8, 8), g = PX.ctx(low), mid = PX.cv(8, 8), mq = mid.getContext('2d');
let LW = 8, LH = 8, Z = 2, dpr = 1, wheel = 0; const INK = '#2f2b2a', PAGE = '#efe7d6';
let mode = 'map', room = null, playing = false, lock = false, now = 0, target = null, auto = null;
const cam = { x: 0, y: 0 };
function size() {
  dpr = Math.min(3, devicePixelRatio || 1); const w = innerWidth, h = innerHeight; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px';
  const want = mode === 'room' ? Math.max(Math.min(w / (ROOM.S * 2 + 22), (h - (body.classList.contains('touch') ? 230 : 110)) / (ROOM.S + 158)), w < 640 ? 1.2 : 1.9) : playing ? clamp(Math.min(w / 400, h / 330), 1.1, 3) * 1.12 ** wheel : clamp(w / 1150, .6, 1.5);
  Z = Math.max(1, Math.round(want * dpr * 2) / 2); LW = Math.ceil(cv.width / Z) + 3; LH = Math.ceil(cv.height / Z) + 3; low.width = LW; low.height = LH;
}
addEventListener('resize', size);
const css = () => Z / dpr;   /* 도트 한 점이 화면에서 몇 px 인가 */

/* ── 사람 ── */
const DIR = (dx, dy) => (Math.round(Math.atan2(dx - dy, dx + dy) / (Math.PI / 4)) + 8) % 8;
const person = (spec, x, y, h) => ({ spec, x, y, h, dir: 1, f: 0, walk: 0, moving: false, pose: 0, poseT: 0, home: 1 });
const sprOf = a => CRIT.sprites(a.spec, a.h);
const frameOf = a => a.moving ? 1 + (Math.floor(a.walk) % 4) : a.pose === 'sit' ? 5 : a.pose === 'wave' ? 6 + (now * 5 | 0) % 2 : 0;
let player = null;

/* ══ 바깥 ══ */
/* 차시 하나 = 섬 하나. cur 에 있는 섬만 그리고, 그 섬만 걷는다 */
let cur = GRID[save.at] && save.at !== 'gap' && save.at !== 'cave' ? save.at : 'home', ALLFOLK = null;
const chOf = id => id === 'home' ? '입구' : placeOf(id)?.tag || '', order = id => TILE.ROUTE.indexOf(id);
const map = { tiles: [], objs: [], folk: [], doors: [], links: [], ready: false };
const lampAt = [];
function buildMap() {
  map.tiles = []; map.objs = []; map.doors = []; map.links = []; map.gates = []; lampAt.length = 0;
  for (const id of [cur]) {
    const p = placeOf(id), lit = p ? !p.sealed && UI.placeLit(p) : id === 'home', shut = !!p && !p.sealed && !isOpen(p), t = TILE.build(id, lit, shut), [ox, oy] = org(id); const up = RISE[id]; map.tiles.push({ id, t, ox, oy, up, sx: ox - oy, sy: (ox + oy) / 2 - up });
    for (const o of t.objs) { const b = [o.box[0] + ox, o.box[1] + oy, o.box[2] + ox, o.box[3] + oy]; const m = { c: o.c, sx: ox - oy + (o.dx || 0), sy: (ox + oy) / 2 - up + (o.dy || 0), box: b, solid: o.solid, d: (b[0] + b[1] + b[2] + b[3]) / 2, main: o.main, id, tree: o.tree }; map.objs.push(m); if (o.main) map[id] = m; }
    if (id !== 'gap' && id !== 'cave') lampAt.push([ox + 131, oy + 131, 25 + up, id]);
    if (p || id === 'home' || id === 'gap') { const dx = id === 'cave' ? 70 : id === 'gap' ? 60 : t.dr, dy = id === 'cave' ? 112 : id === 'gap' ? 114 : t.fy + 8; map.doors.push({ id, p, x: ox + dx, y: oy + dy, up, lit, m: map[id] }); }
    /* 이 섬에 닿은 다리: 관문까지만 보인다. 관문을 지나면 다음(앞) 차시로 간다 */
    for (const [dir, to] of Object.entries(LINKS[id] || {})) { const fwd = dir === 'E' || dir === 'S', a = fwd ? id : to, b = fwd ? to : id, E = dir === 'E' || dir === 'W', br = to === 'gap', len = LEN(a, b), dz = RISE[b] - RISE[a], next = br || order(to) > order(id), s = TILE.bridge(E ? 'E' : 'S', br, dz, len, ZONE[to], fwd ? 1 : 2), bx = GRID[a][0] + (E ? TS : PA), by = GRID[a][1] + (E ? PA : TS), sx = bx - by, sy = (bx + by) / 2 - RISE[a]; map.links.push({ s: s.deck, sx, sy }); const q = E ? [bx, by + 7, bx + len, by + 9] : [bx + 7, by, bx + 9, by + len]; map.objs.push({ c: s.front.c, sx: sx - s.front.ax, sy: sy - s.front.ay, box: q, d: (q[0] + q[1] + q[2] + q[3]) / 2, id: 'rail' }); const k = br ? (fwd ? .14 : .92) : .5, gx = E ? bx + len * k : bx, gy = E ? by : by + len * k; map.gates.push({ to, br, next, E, x: gx, y: gy, z: RISE[a] + (br ? dz * (fwd ? 0 : 1) + 26 : TILE.sagAt(.5, dz, len) + 52) }); }
  }
  map.objs.sort((a, b) => a.d - b.d); byTile = {}; for (const o of map.objs) (byTile[o.id] ||= []).push(o); map.folk = (ALLFOLK ||= W.folk.map(f => { const [x, y] = org(f.on), a = person({ name: f.name }, x + f.at[0], y + f.at[1], 30); a.on = f.on; a.line = f.line; a.dir = [0, 1, 7][Math.random() * 3 | 0]; return a; })).filter(a => a.on === cur); hideEggs(); map.ready = true; nav.map = null; tags();
}
/* 발밑 높이: 섬마다 다르고, 다리 위에서는 줄을 따라 출렁 내려갔다 올라간다 */
/* 이 점이 놓인 섬이나 다리: d 는 다리 방향(E·S), k 는 다리 위에서 온 만큼 */
const LEN = (a, b) => Math.max(Math.abs(GRID[a][0] - GRID[b][0]), Math.abs(GRID[a][1] - GRID[b][1])) - TS;
function where(x, y) { const lx = x - GRID[cur][0], ly = y - GRID[cur][1]; if (lx >= 0 && ly >= 0 && lx < TS && ly < TS) return { id: cur, lx, ly }; for (const [dir, to] of Object.entries(LINKS[cur] || {})) { const E = dir === 'E' || dir === 'W', fwd = dir === 'E' || dir === 'S', off = (E ? ly : lx) - PA; if (Math.abs(off) >= 16) continue; const n = LEN(cur, to), u = E ? lx : ly, t = (fwd ? u - TS : -u) / n; if (t < 0 || t > 1) continue; return { id: cur, lx, ly, to, off, t, dz: TILE.sagAt(fwd ? t : 1 - t, fwd ? RISE[to] - RISE[cur] : RISE[cur] - RISE[to], n) + (fwd ? 0 : RISE[to] - RISE[cur]) }; } return null; }
function elev(x, y) { const w = where(x, y); return !w ? 0 : RISE[cur] + (w.to ? w.dz : 0); }
/* 관문을 지나 다른 차시로 */
async function hop(to, how) {
  if (lock) return; const from = cur; lock = true; auto = null; keys.clear(); UI.sayClose(); await UI.fade(true); bits = []; RT.forEach(t => t.d.remove()); RT = []; room = null; mode = 'map'; cur = save.at = to; persist(); buildMap(); body.classList.remove('inroom');
  const o = map.doors.find(d => d.id === to); let x = o.x, y = o.y + 3, dir = 0; const D = how === 'walk' && Object.entries(LINKS[to]).find(([, t]) => t === from)?.[0]; if (D) { const [a, b] = GRID[to], e = 62; [x, y, dir] = { E: [a + TS + e, b + PA, DIR(-1, 0)], W: [a - e, b + PA, DIR(1, 0)], S: [a + PA, b + TS + e, DIR(0, -1)], N: [a + PA, b - e, DIR(0, 1)] }[D]; }
  player = Object.assign(person({ job: save.look.job }, x, y, 30), { dir }); size(); camSnap(); song(); await UI.fade(false); lock = false; const p = placeOf(to); if (p) UI.banner(p.name, `${p.tag} · ${p.no}`, false, ZC[ZONE[to]].c);
  if (D) { const [a, b] = GRID[to]; goTo(a + PA + (D === 'E' ? 34 : D === 'W' ? -34 : 0), b + PA + (D === 'S' ? 34 : D === 'N' ? -34 : 0), () => 0); }
}
/* 숨은 비밀: 길에서 떨어져 있고, 무엇에도 가리지 않는 자리를 섬마다 하나 고른다 */
const eggsN = () => Object.keys(save.eggs || {}).length;
function hideEggs() { map.eggs = []; EGGS.list.forEach((e, n) => { if (e.on !== cur) return; const [ox, oy] = org(e.on), up = RISE[e.on]; let best = null, bs = -1e9; for (let i = 0; i < 240; i++) { const x = 14 + hash(i, n, 91) * (TS - 28), y = 14 + hash(i, n, 92) * (TS - 28), X = ox + x, Y = oy + y; if (!TILE.inside(e.on, x, y, 13) || !onMap(X, Y) || Math.abs(x - PA) < 16 || Math.abs(y - PA) < 16) continue; if (map.doors.some(d => Math.hypot(d.x - X, d.y - Y) < 34) || W.folk.some(f => f.on === e.on && Math.hypot(f.at[0] - x, f.at[1] - y) < 26)) continue; const sx = X - Y, sy = (X + Y) / 2 - up - 5; let bad = false, close = 60; for (const o of byTile[e.on] || []) { if (!o.c) continue; const u = Math.floor(sx - o.sx), v = Math.floor(sy - o.sy); if (u > -5 && v > -5 && u < o.c.width + 5 && v < o.c.height + 5) for (const [a, b] of [[0, 0], [-5, 0], [5, 0], [0, -4], [0, 4]]) { const p = u + a, q = v + b; if (p >= 0 && q >= 0 && p < o.c.width && q < o.c.height && PX.ctx(o.c).getImageData(p, q, 1, 1).data[3] > 30) { bad = true; break; } } if (bad) break; close = Math.min(close, Math.hypot(sx - o.sx - o.c.width / 2, sy - o.sy - o.c.height / 2)); } if (bad) continue; const s = Math.hypot(x - PA, y - PA) - close * .8; if (s > bs) { bs = s; best = [X, Y]; } } if (best) map.eggs.push({ e, x: best[0], y: best[1], up, sx: best[0] - best[1], sy: (best[0] + best[1]) / 2 - up }); }); }
function findEgg(e) { const first = !save.eggs?.[e.id]; (save.eggs ||= {})[e.id] = 1; persist(); if (first) { SND.fx('light'); const m = map.eggs.find(q => q.e === e); if (m) for (let i = 0; i < 22; i++) spark(m.x, m.y, 6 + m.up, ['#ffe39a', '#8cc3a9', '#fbf3df', '#e98a78'][i % 4]); } setTimeout(() => UI.egg(e, eggsN(), first), first ? 500 : 0); }
function onMap(x, y) {
  const w = where(x, y); if (!w) return false; const { id, lx, ly } = w, L = LINKS[id] || {}; if (w.to) return w.to !== 'gap' && Math.abs(w.off) < 5 && w.t < .54;
  if (lx > 5 && ly > 5 && lx < TS - 5 && ly < TS - 5) { for (const o of byTile[id] || []) if (o.solid && x > o.box[0] - 3 && x < o.box[2] + 3 && y > o.box[1] - 3 && y < o.box[3] + 3) return false; return id !== 'gap' && id !== 'cave' && TILE.inside(id, lx, ly, 5); }
  const ok = d => L[d] && L[d] !== 'gap'; if (Math.abs(ly - PA) < 5) { if (lx <= 5) return !!ok('W'); if (lx >= TS - 5) return !!ok('E'); } if (Math.abs(lx - PA) < 5) { if (ly <= 5) return !!ok('N'); if (ly >= TS - 5) return !!ok('S'); } return false;
}
let byTile = {};

/* ── 길 찾기: 눌러서 걷기 ── */
const nav = { map: null, room: null };
function grid() {
  if (mode === 'room') { if (!nav.room) { const n = Math.ceil(ROOM.S / 4) + 1, a = new Uint8Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a[j * n + i] = inRoom(i * 4 + 2, j * 4 + 2) ? 1 : 0; nav.room = { a, w: n, h: n, x0: 0, y0: 0, s: 4 }; } return nav.room; }
  if (!nav.map) { const s = 6, x0 = GRID[cur][0] - 168, y0 = GRID[cur][1] - 168, w = Math.ceil((TS + 336) / s), h = w, a = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) a[j * w + i] = onMap(x0 + i * s + 3, y0 + j * s + 3) ? 1 : 0; nav.map = { a, w, h, x0, y0, s }; } return nav.map;
}
function route(tx, ty) {
  const G = grid(), { a, w, h, s } = G, ci = (x, y) => [clamp(Math.floor((x - G.x0) / s), 0, w - 1), clamp(Math.floor((y - G.y0) / s), 0, h - 1)];
  const near = (x, y) => { let [i, j] = ci(x, y), best = -1, bd = 1e9; for (let r = 0; r < 14 && best < 0; r++) for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { if (Math.max(Math.abs(u), Math.abs(v)) !== r) continue; const p = i + u, q = j + v; if (p < 0 || q < 0 || p >= w || q >= h || !a[q * w + p]) continue; const d = u * u + v * v; if (d < bd) { bd = d; best = q * w + p; } } return best; };
  const from = near(player.x, player.y), to = near(tx, ty); if (from < 0 || to < 0) return null; const prev = new Int32Array(w * h).fill(-1), cost = new Float32Array(w * h).fill(1e9), heap = [[0, from]]; cost[from] = 0; prev[from] = from; const ex = to % w, ey = to / w | 0;
  const push = n => { let i = heap.push(n) - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const c of [i * 2 + 1, i * 2 + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return r; };
  while (heap.length) { const [, c] = pop(); if (c === to) break; const i = c % w, j = c / w | 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { if (!u && !v) continue; const p = i + u, q = j + v; if (p < 0 || q < 0 || p >= w || q >= h) continue; const n = q * w + p; if (!a[n] || (u && v && (!a[j * w + p] || !a[q * w + i]))) continue; const k = cost[c] + (u && v ? 1.414 : 1); if (k < cost[n] - 1e-4) { cost[n] = k; prev[n] = c; push([k + Math.hypot(p - ex, q - ey), n]); } } }
  if (prev[to] < 0) return null; const out = []; for (let c = to; c !== from; c = prev[c]) out.push([G.x0 + (c % w + .5) * s, G.y0 + ((c / w | 0) + .5) * s]); out.reverse(); return out;
}
const goTo = (x, y, then) => { const r = route(x, y); auto = r ? { r, i: 0, then, stuck: 0 } : null; if (!r && then) then(); mark = r && !then ? { x, y, t: .7 } : null; };
let mark = null;
const goGate = to => { const o = map.gates.find(q => q.to === to); if (!o || UI.busy || lock || !playing) return; if (UI.saying) UI.sayClose(); if (o.br) return UI.say('푯말', W.gap.text); goTo(o.x, o.y, () => { if (Math.hypot(player.x - o.x, player.y - o.y) < 16) hop(to, 'walk'); }); };
/* 다른 차시로 가려면 어느 관문으로 나가야 하나 */
const toward = id => { const i = order(cur), j = order(id); return TILE.ROUTE[i + Math.sign(j - i)]; };

/* ══ 안 ══ */
function buildRoom(p, x, y) {
  const lit = UI.placeLit(p), R = ROOM.build(p.id, lit), teacher = !!save.teacher; const items = []; nav.room = null;
  const solids = [(p.id === 'temple' ? [36, 36, 84, 84] : [36, 38, 86, 84]).map(v => v + ROOM.MID), ...(ROOM.SOLID[p.id] || []), [ROOM.S - 18, 2, ROOM.S - 2, 16], [2, ROOM.S - 22, 18, ROOM.S - 6]];
  const list = R.things.map(t => ({ c: t.c, ax: t.ax, ay: t.ay, d: t.depth, box: t.box }));
  for (const s of ROOM.slots(p, teacher)) { const done = UI.bookDone(p, s.book), t = ROOM.thing(s.shape === 'lock' ? 'lock' : s.shape, s.x, s.y, done), box = [s.x, s.y, s.x + 15, s.y + 14]; list.push({ c: t.c, ax: t.ax, ay: t.ay, d: (box[0] + box[1] + box[2] + box[3]) / 2, box }); solids.push(box); items.push({ kind: 'book', book: s.book, x: s.x + 7, y: s.y + 7, z: 20, r: 21, shape: s.shape }); }
  const tb = UI.toyOf(p); if (tb) items.unshift({ kind: 'toy', book: tb, x: ROOM.HUB, y: ROOM.HUB, z: 46, r: 40, rect: 26 });
  const k = person({ name: p.keeper.name }, ROOM.HUB + 47, ROOM.HUB + 1, 36); k.home = 0; k.dir = 0; items.push({ kind: 'keeper', x: ROOM.HUB + 47, y: ROOM.HUB + 1, z: 38, r: 19, who: k });
  items.push({ kind: 'exit', x: ROOM.STEP + 12, y: ROOM.S - 2, z: 6, r: 12 }); for (const o of list) o.d ??= 0;
  room = { p, R, lit, list: list.sort((a, b) => a.d - b.d), items, solids, keeper: k, flash: 0 }; roomTags();
  if (x != null) { player = Object.assign(person({ job: save.look.job }, x, y, 36), { dir: 5 }); }
}
const inRoom = (x, y) => { if (x < 4 || y < 4 || x > ROOM.S - 4) return false; if (y > ROOM.S - 5) return x > ROOM.STEP + 4 && x < ROOM.STEP + 20 && y < ROOM.S + 5; for (const b of room.solids) if (x > b[0] - 2.5 && x < b[2] + 2.5 && y > b[1] - 2.5 && y < b[3] + 2.5) return false; return Math.hypot(x - room.keeper.x, y - room.keeper.y) > 7; };

/* ── 이름표 ── */
const labels = $('#labels'); let T = [], RT = [], GT = [];
const tag = (html, cls = '') => { const d = document.createElement('div'); d.className = 'tag off ' + cls; d.innerHTML = html; labels.appendChild(d); return d; }, esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const NAME = { home: ['', '하늘 나루'], gap: [W.gap.no, W.gap.name] };
function tags() { T.forEach(t => t.d.remove()); T = map.doors.map(o => { const [no, nm] = o.p ? [o.p.tag, o.p.name] : NAME[o.id], d = tag(`${no ? `<small class="no">${esc(no)}</small>` : ''}<b>${esc(nm)}</b>`, (o.p && o.lit ? 'lit' : '') + (o.p && !isOpen(o.p) ? ' shut' : '')); d.style.setProperty('--zc', ZC[ZONE[o.id]].c); d.onclick = () => tapThing(doorItem(o)); return { d, o }; }); GT.forEach(t => t.d.remove()); GT = map.gates.map(o => { const p = placeOf(o.to), d = tag(o.br ? `<small>${esc(W.gap.no)}</small><b>과학 탐구</b><em>다른 수업</em>` : `<small>${esc(chOf(o.to))}</small><b>${esc(p ? p.name : '하늘 나루')}</b><em>${o.next ? '다음 차시로' : '앞으로 돌아가기'}</em>`, 'gate' + (o.br ? ' shut' : '')); d.style.setProperty('--zc', ZC[ZONE[o.to]].c); d.onclick = () => goGate(o.to); return { d, o }; }); }
const VERB = { toy: '만져 보기', story: '이야기 듣기', lock: '자물쇠', note: '수첩 쓰기', page: '열어 보기', video: '영상 보기', guide: '선생님 자료' };
function roomTags() { RT.forEach(t => t.d.remove()); RT = room.items.filter(i => i.kind !== 'keeper').map(i => { const nm = i.kind === 'exit' ? '밖으로' : i.kind === 'toy' ? '체험' : i.shape === 'lock' ? '자물쇠' : i.shape === 'story' ? '이야기' : i.shape === 'note' ? '수첩' : { page: '3D 실험실', video: '사용법 영상', guide: '안내' }[i.shape] || i.book.title, done = i.book && UI.bookDone(room.p, i.book), d = tag(`<b>${esc(nm)}</b>`, 'mini' + (done ? ' done' : '')); d.onclick = () => tapThing(i); return { d, i }; }); }
const scr = (x, y, z = 0) => { const k = css(); return [((x - y) - cam.x) * k + innerWidth / 2, ((x + y) / 2 - z - cam.y) * k + innerHeight / 2]; };
const put = (d, x, y, show) => { if (!show) { d.classList.add('off'); return; } d.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`; d.classList.remove('off'); };

/* ── 다음 목표 ── */
/* 지금 연 차시가 먼저, 그다음은 뒤 차시, 없으면 앞에 남은 차시 */
const nextPlace = () => { const l = W.places.filter(p => !p.sealed && isOpen(p) && !UI.placeLit(p)); return l.find(p => order(p.id) >= order(cur)) || l[0]; };
const nextItem = () => { if (!room || room.lit) return null; const p = room.p; if (!UI.toyDone(p)) return room.items.find(i => i.kind === 'toy'); const l = UI.locksOf(p).find(b => !UI.bookDone(p, b)); return room.items.find(i => i.book === l); };
function goal() {
  if (!playing) return UI.goal(null);
  if (mode === 'room') { const p = room.p, n = (UI.store.get('toys', p.id + ':' + p.books.indexOf(UI.toyOf(p))) || []).filter(Boolean).length; return UI.goal(room.lit ? { small: p.name, big: '불을 밝힌 집', icon: 'star' } : { small: '이 집에서 할 일', big: UI.toyDone(p) ? '자물쇠를 열어요' : '가운데 체험물을 만져요', icon: UI.toyDone(p) ? 'lock' : 'hand', steps: [{ label: `미션 ${n}/3`, done: n === 3, now: n < 3 }, { label: '자물쇠', done: UI.locksOf(p).every(b => UI.bookDone(p, b)), now: n === 3 }] }); }
  const p = nextPlace(); if (!p) return UI.goal({ small: '모든 불을 밝혔어요', big: '자유롭게 둘러봐요', icon: 'star' }); const here = p.id === cur, d = here ? map.doors.find(o => o.id === p.id) : map.gates.find(o => o.to === toward(p.id)), dx = d.x - player.x, dy = d.y - player.y; UI.goal({ small: here ? '이 차시에서 할 일' : '다음 목표 · ' + p.tag, big: p.name, ang: Math.atan2((dx + dy) / 2, dx - dy) * 180 / Math.PI });
}

/* ── 누를 수 있는 것 ── */
const doorItem = o => ({ kind: 'door', o, x: o.x, y: o.y, r: 15 }), eggItem = m => ({ kind: 'egg', m, x: m.x, y: m.y, r: 13 }), folkItem = f => ({ kind: 'folk', f, x: f.x, y: f.y, r: 19 });
function near() {
  const D = i => Math.hypot(i.x - player.x, i.y - player.y); let best = null, bd = 1e9; const c = mode === 'room' ? room.items : [...map.doors.map(doorItem), ...map.folk.map(folkItem), ...map.eggs.map(eggItem)];
  for (const i of c) { let d = D(i); if (i.kind === 'toy') d = Math.max(0, Math.hypot(Math.max(0, Math.abs(player.x - ROOM.HUB) - 25), Math.max(0, Math.abs(player.y - ROOM.HUB) - 23)) - 0) + 6 + (d > 0 ? 0 : 0); const r = i.kind === 'toy' ? 20 : i.r; if (d < r && d < bd) { bd = d; best = i; } } return best;
}
const info = i => i.kind === 'toy' ? { key: 'toy', kicker: room.p.keeper.name + '의 체험물', title: TOYS[room.p.id].name, btn: '만져 보기' } : i.kind === 'keeper' ? { key: 'k', kicker: '집을 지키는', title: room.p.keeper.name, btn: '말 걸기' } : i.kind === 'exit' ? { key: 'x', kicker: '계단', title: '밖으로 나가기', btn: '나가기' }
  : i.kind === 'book' ? { key: i.book.title, kicker: UI.bookDone(room.p, i.book) ? '마쳤어요' : { lock: '답이 열쇠', story: '그림 이야기', note: '적어 두기' }[i.shape] || '자료', title: i.book.title, btn: VERB[i.shape] || '열어 보기' }
  : i.kind === 'egg' ? { key: 'e' + i.m.e.id, kicker: save.eggs?.[i.m.e.id] ? '찾은 비밀' : '어라?', title: save.eggs?.[i.m.e.id] ? i.m.e.name : '무언가 반짝인다', btn: '살펴보기' } : i.kind === 'folk' ? { key: i.f.spec.name, kicker: '주민', title: i.f.spec.name, btn: '말 걸기' } : i.o.p && isOpen(i.o.p) ? { key: i.o.id, kicker: i.o.p.tag + ' · ' + i.o.p.no + (i.o.lit ? ' · 불 밝힘' : ''), title: i.o.p.name, btn: '들어가기' } : { key: i.o.id, kicker: i.o.p ? i.o.p.no : '', title: (i.o.p || { name: NAME[i.o.id][1] }).name, btn: '살펴보기' };
function use(i) {
  auto = null; keys.clear(); const face = (x, y) => { player.dir = DIR(x - player.x, y - player.y); };
  if (i.kind === 'exit') return leave(); face(i.x, i.y);
  if (i.kind === 'toy' || i.kind === 'book') return UI.book(room.p, i.book);
  if (i.kind === 'keeper') { const p = room.p; i.who.dir = DIR(player.x - i.x, player.y - i.y); i.who.pose = 'wave'; i.who.poseT = 1.4; return UI.say(p.keeper.name, room.lit ? '덕분에 우리 집에 불이 켜졌어! 수첩에 한 줄 남겨 줄래?' : UI.toyDone(p) ? '미션을 다 했구나! 이제 저 상자의 자물쇠를 열어 봐.' : p.keeper.line, i.who.spec); }
  if (i.kind === 'folk') { i.f.dir = DIR(player.x - i.x, player.y - i.y); i.f.pose = 'wave'; i.f.poseT = 1.4; i.f.n = (i.f.n || 0) + 1; return UI.say(i.f.spec.name, i.f.n < 3 ? i.f.line : EGGS.MORE[(i.f.n - 3 + map.folk.indexOf(i.f)) % EGGS.MORE.length], i.f.spec); } if (i.kind === 'egg') return findEgg(i.m.e);
  const o = i.o; if (o.p && isOpen(o.p)) return enter(o.p); if (o.id === 'home') return UI.say('나루지기', '여기는 탐험대가 쉬어 가는 하늘 나루야. 길을 잃으면 위쪽 화살표를 눌러 봐. 다음 집까지 데려다줄게.', { name: '나루지기' });
  UI.say(o.id === 'gap' ? '다리 일꾼' : '푯말', o.id === 'gap' ? W.gap.text : o.p?.sealed ? '"수정 동굴 — 아직 들어갈 수 없음." 다음 탐험에서 열릴 거예요.' : '아직 안개가 짙어요. 이 회차 수업 날에 열려요.', o.id === 'gap' ? { name: '다리 일꾼' } : null);
}
const act = () => { SND.start(); if (UI.sayClose()) return; if (UI.busy || !playing || lock || !target) return; use(target); };
function tapThing(i) { if (UI.saying) { UI.sayClose(); return; } if (UI.busy || lock || !playing) return; const n = near(); const same = n && (n === i || (i.o && n.o === i.o) || (i.f && n.f === i.f) || (i.m && n.m === i.m)); if (same) return use(i); const at = i.kind === 'toy' ? [61, 92] : i.kind === 'keeper' ? [104, 76] : i.kind === 'folk' ? [i.x + 9, i.y + 9] : i.kind === 'book' ? (i.x < 40 ? [i.x + 16, i.y] : [i.x, i.y + 16]) : [i.x, i.y]; goTo(at[0], at[1], () => { const m = near(); if ((m && (m === i || (i.o && m.o === i.o) || (i.f && m.f === i.f) || (i.m && m.m === i.m))) || Math.hypot(player.x - at[0], player.y - at[1]) < 9) use(i); }); }

/* ── 조작 ── */
let code = '', idle = 0; const pies = () => { UI.toast('3.14… 하늘에서 파이가 내려요!'); SND.fx('light'); for (let i = 0; i < 40; i++) setTimeout(() => add({ k: 'pie', x: player.x + (Math.random() - .5) * 260, y: player.y + (Math.random() - .5) * 260, z: 170 + (mode === 'map' ? elev(player.x, player.y) : 0), p: Math.random() * 9, t: 3.2, m: 3.2 }), i * 90); };
const keys = new Set(), MOVE = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
addEventListener('keydown', e => {
  if (e.code === 'Escape') { if (!UI.closeTop()) UI.sayClose(); return; } if (UI.saying && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); if (!e.repeat) UI.sayClose(); return; }
  if (/^(Digit|Numpad)\d$/.test(e.code) && playing && !UI.busy) { code = (code + e.code.slice(-1)).slice(-3); if (code === '314') pies(); } idle = 0;
  if (UI.busy || !playing) return; if (MOVE[e.code]) { keys.add(e.code); auto = null; e.preventDefault(); } else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) act(); } else if (e.code === 'KeyM') UI.on.atlas(); else if (e.code === 'KeyC') UI.on.atlas(true); else if (e.code === 'KeyZ') { player.pose = player.pose === 'sit' ? 0 : 'sit'; player.poseT = 1e9; } else if (e.code === 'KeyX') wave();
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
const wave = () => { player.pose = 'wave'; player.poseT = 1.6; for (const a of mode === 'room' ? [room.keeper] : map.folk) if (Math.hypot(a.x - player.x, a.y - player.y) < 70) { a.dir = DIR(player.x - a.x, player.y - a.y); a.pose = 'wave'; a.poseT = 1.9; } };
cv.addEventListener('wheel', e => { if (mode === 'map' && playing) { wheel = clamp(wheel - Math.sign(e.deltaY), -4, 5); size(); } }, { passive: true });
cv.addEventListener('pointerdown', e => {
  if (!playing || lock || UI.busy) return; SND.start(); if (UI.saying) { UI.sayClose(); return; } const k = css(), sx = (e.clientX - innerWidth / 2) / k + cam.x, sy = (e.clientY - innerHeight / 2) / k + cam.y;
  const box = (i, w, h, z = 0) => { const a = i.x - i.y, b = (i.x + i.y) / 2 - z - (mode === 'map' ? elev(i.x, i.y) : 0); return Math.abs(sx - a) < w && sy > b - h && sy < b + 8; };
  if (mode === 'room') { const hit = room.items.filter(i => i.kind === 'toy' ? Math.abs(sx) < 44 && sy > 18 && sy < 86 : box(i, i.kind === 'keeper' ? 13 : 14, i.kind === 'keeper' ? 36 : 22)).sort((a, b) => (a.kind === 'toy') - (b.kind === 'toy'))[0]; if (hit) return tapThing(hit); }
  else { const bl = [(e.clientX - innerWidth / 2) / k + LW / 2 - ball[0], (e.clientY - innerHeight / 2) / k + LH / 2 - ball[1]]; if (bl[0] > 0 && bl[0] < 34 && bl[1] > 0 && bl[1] < 50 && !onMap(sy + sx / 2, sy - sx / 2)) return findEgg(EGGS.get('balloon')); const eg = map.eggs.find(m => Math.abs(sx - m.sx) < 9 && sy > m.sy - 15 && sy < m.sy + 5); if (eg) return tapThing(eggItem(eg)); const f = map.folk.find(f => box(f, 11, 30)); if (f) return tapThing(folkItem(f)); const o = map.doors.filter(o => { const m = o.m; if (!m?.c) return false; const u = Math.floor(sx - m.sx), v = Math.floor(sy - m.sy); return u >= 0 && v >= 0 && u < m.c.width && v < m.c.height && PX.ctx(m.c).getImageData(u, v, 1, 1).data[3] > 40; }).pop(); if (o) return tapThing(doorItem(o)); }
  let z = 0; if (mode === 'map') for (let i = 0; i < 6; i++) z = elev(sy + z + sx / 2, sy + z - sx / 2); goTo(sy + z + sx / 2, sy + z - sx / 2);
});
function move(P, dt) {
  let kx = UI.stick.x, ky = UI.stick.y; const free = !UI.busy && !UI.saying && !lock; if (free) { for (const k of keys) { kx += MOVE[k][0]; ky += MOVE[k][1]; } } else kx = ky = 0; if (Math.hypot(kx, ky) > .15) auto = null;
  let dx = (kx + ky) * .7071, dy = (ky - kx) * .7071, len = Math.hypot(dx, dy); const sp = (mode === 'room' ? 58 : 76) * dt, can = mode === 'room' ? inRoom : onMap;
  if (auto && free) { const a = auto; let t = a.r[a.i]; while (t && Math.hypot(t[0] - P.x, t[1] - P.y) < 3) t = a.r[++a.i]; if (!t) { auto = null; a.then?.(); } else { dx = t[0] - P.x; dy = t[1] - P.y; len = Math.hypot(dx, dy); dx /= len; dy /= len; len = 1; } }
  if (len > 1) { dx /= len; dy /= len; } P.moving = len > .15; if (!P.moving) { P.walk = 0; if (free && (idle += dt) > 25 && !P.pose) { P.pose = 'sit'; P.poseT = 1e9; } return; } idle = 0; P.pose = 0; let mv = false; const x0 = P.x, y0 = P.y; if (auto || can(P.x + dx * sp, P.y + dy * sp)) {   /* 길 찾기가 고른 길은 이미 안전하다 */
     P.x += dx * sp; P.y += dy * sp; mv = true; } else { if (can(P.x + dx * sp, P.y)) { P.x += dx * sp; mv = true; } if (can(P.x, P.y + dy * sp)) { P.y += dy * sp; mv = true; } }
  if (auto && Math.hypot(P.x - x0, P.y - y0) < sp * .3) { auto.stuck += dt; if (auto.stuck > .5) { const f = auto.then; auto = null; f?.(); } }
  P.dir = DIR(dx, dy); const w = Math.floor(P.walk); P.walk += dt * (mv ? 8 : 3); if (mv && Math.floor(P.walk) !== w && Math.floor(P.walk) % 2 === 0) { SND.fx('step', mode === 'room' ? 1 : 0); if (mode === 'map' && !save.lite) puff(P.x, P.y); }
  if (mode === 'room' && P.y > ROOM.S + 2 && !lock) leave();
  if (mode === 'map' && !lock) { const w = where(P.x, P.y); if (w?.to && w.t > .47 && w.to !== 'gap') hop(w.to, 'walk'); }
}

/* ── 드나들기 ── */
async function enter(p) { if (lock) return; lock = true; SND.fx('door'); await UI.fade(true); const back = map.doors.find(o => o.id === p.id); room = null; mode = 'room'; bits = []; buildRoom(p, ROOM.STEP + 12, ROOM.S - 24); room.back = back; size(); camSnap(); body.classList.add('inroom'); labels.className = 'in'; T.forEach(t => t.d.classList.add('off')); GT.forEach(t => t.d.classList.add('off')); const first = !UI.store.get('visited', p.id); UI.store.set('visited', p.id, 1); SND.play('room'); await UI.fade(false); lock = false; const s = p.books.find(b => b.open?.type === 'story'); if (first && s) setTimeout(() => { if (mode === 'room' && room?.p === p && !UI.busy) UI.book(p, s); }, 350); }
async function leave() { if (lock) return; lock = true; UI.sayClose(); UI.sayClose(); SND.fx('door'); await UI.fade(true); const b = map.doors.find(o => o.id === room.p.id); mode = 'map'; room = null; bits = []; RT.forEach(t => t.d.remove()); RT = []; player = Object.assign(person({ job: save.look.job }, b.x, b.y + 3, 30), { dir: 0 }); body.classList.remove('inroom'); size(); camSnap(); song(); await UI.fade(false); lock = false; }
async function travel(id) { if (GRID[id]) await hop(id); }
/* 불이 켜지는 순간 */
function lightUp() { const p = room.p; buildRoom(p); room.flash = 1; SND.fx('light'); for (let i = 0; i < 46; i++) spark(ROOM.HUB + (Math.random() - .5) * 120, ROOM.HUB + (Math.random() - .5) * 120, 10 + Math.random() * 60, ['#ffe39a', '#8cc3a9', '#fbf3df', '#e98a78'][i % 4]); UI.banner('불이 켜졌어요!', p.name, true); buildMap(); body.classList.add('lit'); room.keeper.pose = 'wave'; room.keeper.poseT = 3; const n = nextPlace(); setTimeout(() => { if (mode !== 'room' || room?.p !== p || UI.busy || lock) return; UI.say(p.keeper.name, n ? `고마워! 이 차시는 여기까지야. 다음은 ${n.tag}, ${n.name}. 밖으로 나가면 화살표가 관문을 알려 줄 거야.` : '섬의 모든 불이 켜졌어! 운처럼 보이던 일에도 규칙이 있다는 걸, 네가 밝혀낸 거야.', { name: p.keeper.name }); if (!n) UI.after = finale; }, 2600); }
/* 모든 불이 켜지면: 밖으로 나가 불꽃놀이 */
async function finale() { await leave(); UI.banner('모든 섬에 불이 켜졌어요!', W.title, true); SND.fx('light'); for (let k = 0; k < 14; k++) setTimeout(() => { if (mode !== 'map') return; const x = player.x + (Math.random() - .5) * 240, y = player.y + (Math.random() - .5) * 240, z = 90 + Math.random() * 70, c = ['#d65442', '#e8b84a', '#8cc3a9', '#fffdf0', '#8fb4e0'][k % 5]; SND.fx('pop'); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; add({ k: 'spark', x, y, z, vx: Math.cos(a) * 34 + Math.sin(a) * 34, vy: Math.sin(a) * 34 - Math.cos(a) * 34, vz: Math.sin(a * 2) * 26, c, t: 1.6, m: 1.6 }); } }, 500 + k * 420); }

/* ── 하늘빛과 노래 ── */
const sky = () => { const s = save.sky || 'auto'; if (s !== 'auto') return s; const h = new Date().getHours(); return h >= 19 || h < 6 ? 'night' : h >= 17 ? 'dusk' : 'day'; };
const song = () => { if (mode === 'map') SND.play(sky() === 'night' ? 'night' : 'day'); };

/* ── 작은 것들: 꽃잎·나비·연기·반짝임·구름 ── */
let bits = []; const add = o => { if (bits.length < 260) bits.push(o); };
const puff = (x, y) => add({ k: 'puff', x, y, z: 1 + elev(x, y), t: .4, m: .4 }), spark = (x, y, z, c) => add({ k: 'spark', x, y, z, vx: (Math.random() - .5) * 20, vy: (Math.random() - .5) * 20, vz: 20 + Math.random() * 40, c, t: 1.4 + Math.random(), m: 2 });
const FLY = [['a.a', 'aba', '.b.', 'a.a'], ['.a.', '.b.', '.b.', '.a.']], CLOUD = [0, 1, 2].map(k => PX.make(56, 22, P => { const q = [[14, 13, 11, 6], [26, 9, 12, 8], [40, 13, 12, 6]]; for (const [x, y, a, b] of q) P.ell(x + k * 2 - 2, y + 2, a, b, '#e2dccb'); for (const [x, y, a, b] of q) P.ell(x + k * 2 - 2, y, a, b, '#fffdf6'); }));
const clouds = Array.from({ length: 13 }, (_, i) => ({ x: (hash(i, 1, 4) - .5) * 1800, y: (i + .5) / 13 * 1200 - 600, v: 3 + hash(i, 3, 4) * 4, k: i % 3 }));
const FC = { green: ['#fbf3df', '#f0c9bd'], olive: ['#f0d27a', '#fbf3df'], mint: ['#ffffff', '#c5ece4'], autumn: ['#dd8d4c', '#d65442'], pink: ['#f8c3cd', '#ffeef0'], snow: ['#ffffff', '#ffffff'], ash: ['#f2934e', '#ffd98a'] }; let bt = 0, ft = 0, st = 0, wt = 0;
const HILL = { home: [35, 37, 62], truss: [50, 55, 70], works: [47, 49, 98] };
function live(dt) {
  if (!save.lite && mode === 'map') {
    if ((ft -= dt) < 0) { ft = .22; const v = map.objs.filter(o => o.tree && Math.abs(o.sx + 12 - cam.x) < LW / 2 && Math.abs(o.sy - cam.y) < LH / 2), o = v[Math.random() * v.length | 0]; if (o) add({ k: 'leaf', x: o.box[0] + 3 + (Math.random() - .5) * 12, y: o.box[1] + 3, up: RISE[o.id], z: 14 + Math.random() * 10, c: (FC[o.tree] || FC.green)[Math.random() * 2 | 0], t: 4, m: 4, p: Math.random() * 9 }); }
    if ((wt -= dt) < 0) { wt = .1; const w = where(player?.x ?? 0, player?.y ?? 0), id = w && !w.to && w.id, k = { hq: ['leaf', '#ffffff'], works: ['ember', '#ffb45c'], archive: ['leaf', '#f8c3cd'], clinic: ['glow', ''], cave: ['glow', ''] }[id]; if (k && (k[0] !== 'glow' || Math.random() < .12)) { const [a, b] = org(id); add({ k: k[0], x: a + Math.random() * TS, y: b + Math.random() * TS, up: RISE[id], z: k[0] === 'leaf' ? 46 + Math.random() * 30 : 4, c: k[1], t: k[0] === 'leaf' ? 8 : 4, m: k[0] === 'leaf' ? 8 : 4, p: Math.random() * 9 }); } }
    if ((bt -= dt) < 0) { bt = 2.4; if (sky() !== 'night') { const v = map.tiles[Math.random() * map.tiles.length | 0]; if (v.id !== 'harbor' && v.id !== 'works') add({ k: 'fly', x: v.ox + 30 + Math.random() * 150, y: v.oy + 30 + Math.random() * 150, z: 12, up: v.up, t: 11, m: 11, p: Math.random() * 9, c: ['#ffffff', '#f0d27a', '#f0b5a4', '#a9cfe0'][Math.random() * 4 | 0] }); } else { const v = map.tiles[Math.random() * map.tiles.length | 0]; for (let i = 0; i < 3; i++) add({ k: 'glow', x: v.ox + Math.random() * 200, y: v.oy + Math.random() * 200, z: 8 + v.up + Math.random() * 14, t: 6, m: 6, p: Math.random() * 9 }); } }
    if ((st -= dt) < 0) { st = .55; for (const [id, [x, y, z]] of Object.entries(HILL)) { if (id !== cur) continue; const [ox, oy] = org(id); add({ k: 'smoke', x: ox + x, y: oy + y, z: z + RISE[id], t: 3.2, m: 3.2, p: Math.random() * 9 }); } }
  }
  if (!save.lite && mode === 'room' && (ft -= dt) < 0) { ft = .5; add({ k: 'dust', x: 20 + Math.random() * 90, y: 20 + Math.random() * 90, z: 10 + Math.random() * 60, t: 5, m: 5, p: Math.random() * 9 }); }
  bits = bits.filter(b => (b.t -= dt) > 0); for (const b of bits) { if (b.k === 'leaf') { if (b.z > 0) { b.z -= dt * 6; b.x += Math.sin(now * 2 + b.p) * dt * 9 + dt * 4; } } else if (b.k === 'ember') { b.z += dt * 13; b.x += Math.sin(now * 2 + b.p) * dt * 6; } else if (b.k === 'fly') { b.x += (Math.sin(now * .9 + b.p) * 16 + 4) * dt; b.y += Math.cos(now * 1.1 + b.p) * 14 * dt; b.z = 11 + Math.sin(now * 3 + b.p) * 5; } else if (b.k === 'smoke') { b.z += dt * 11; b.x += dt * 4; b.y -= dt * 2; } else if (b.k === 'spark') { b.x += b.vx * dt; b.y += b.vy * dt; b.z = Math.max(0, b.z + b.vz * dt); b.vz -= 70 * dt; } else if (b.k === 'glow') { b.x += Math.sin(now + b.p) * 6 * dt; b.y += Math.cos(now * .8 + b.p) * 6 * dt; } else if (b.k === 'pie') b.z -= dt * 62; else if (b.k === 'dust') b.z += Math.sin(now + b.p) * 2 * dt; }
  for (const c of clouds) { c.x += c.v * dt; if (c.x > 900) c.x = -960; } if (mark) { mark.t -= dt; if (mark.t < 0) mark = null; }
}
/* 하늘: 섬 아래로 흐르는 구름바다, 먼 돌섬, 열기구와 새 */
const SKYC = { day: ['#a9d6dc', '#c3e3df', '#dcebdc', '#f0ecd8', '#f7ead0'], dusk: ['#e6a58c', '#f0bd98', '#f6d2a8', '#fae1ba', '#fdecc9'], night: ['#8fa3cf', '#a5b2d8', '#bcc3e0', '#d0d0e4', '#ddd8e4'] };
const PUFF = [0, 1, 2, 3].map(k => PX.make(170, 58, P => { const q = Array.from({ length: 9 }, (_, i) => [24 + i * 15 + hash(i, k, 1) * 8, 38 - Math.sin((i + 1) / 10 * Math.PI) * 13 - hash(i, k, 2) * 8, 13 + hash(i, k, 3) * 9, 9 + hash(i, k, 4) * 8]); for (const [x, y, a, b] of q) P.ell(x, y + 3, a, b, '#dfe6e0'); for (const [x, y, a, b] of q) P.ell(x, y, a, b, '#fffdf6'); for (const [x, y, a, b] of q) P.ell(x - 2, y - 2, a - 4, b - 4, '#ffffff'); }));
const BALL = PX.make(34, 50, P => { P.ell(17, 17, 15, 16, INK).ell(17, 17, 14, 15, '#fbf3df'); for (const [x, w] of [[5, 5], [15, 5], [25, 5]]) for (let y = 3; y < 32; y++) { const h = Math.sqrt(Math.max(0, 1 - ((y - 17) / 15) ** 2)) * 14, a = 17 + (x + w / 2 - 17.5) * h / 14; P.r(a - w / 2 * h / 14, y, Math.max(1, w * h / 14), 1, '#d65442'); } P.r(12, 32, 1, 8, INK).r(21, 32, 1, 8, INK).r(11, 39, 12, 8, INK).r(12, 40, 10, 6, '#c9a27a').r(12, 42, 10, 1, '#8a5f45'); });
let ball = [-99, -99]; /* 먼 돌섬은 지금 차시의 섬을 닮았다 */
const ISL = {}, islet = (id, k) => ISL[id + k] ||= TILE.islet(id, k), mid0 = id => { const [a, b] = org(id); return [a - b, (a + b) / 2 + TS / 2 - RISE[id]]; };
const FAR = Array.from({ length: 16 }, (_, i) => [(hash(i, 1, 61) - .5) * 1700, (i + .5) / 16 * 1100 - 520, i % 3 ? 0 : 1]), SAT = [[-196, -128, 0], [176, 70, 1], [-226, 96, 1], [210, -118, 0]], SEA = Array.from({ length: 15 }, (_, i) => [(i * .618 % 1), (i + .5) / 15, i % 4, 2 + hash(i, 3, 71) * 3]);
function sky2(ox, oy, S) {
  const c = SKYC[S], n = 24, h = LH / n; for (let i = 0; i < n; i++) { const q = i / (n - 1) * (c.length - 1), k = Math.min(c.length - 2, q | 0); g.fillStyle = PX.mix(c[k], c[k + 1], q - k); const y = Math.floor(i * h); g.fillRect(0, y, LW, Math.ceil(h) + 1); if (i) for (let x = y & 1; x < LW; x += 2) g.fillRect(x, y - 1, 1, 1); }
  if (eggsN() === EGGS.list.length) { const cx = LW * .5 - ox * .1 % 40, cy = LH * .82; ['#e98a78', '#f2b56b', '#f7e08a', '#a9d39b', '#8cc6d8', '#b3a4d6'].forEach((k, i) => { g.strokeStyle = k; g.globalAlpha = .5; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, LH * .66 - i * 5, Math.PI, 0); g.stroke(); }); g.globalAlpha = 1; }
  if (S === 'night') { g.fillStyle = '#fffdf0'; for (let i = 0; i < 70; i++) { g.globalAlpha = .5 + .5 * Math.sin(now * 1.5 + i); g.fillRect(hash(i, 1, 81) * LW | 0, hash(i, 2, 81) * LH * .8 | 0, 1 + (i % 9 === 0), 1 + (i % 9 === 0)); } g.globalAlpha = 1; }
  const wrap = (v, m) => ((v % m) + m) % m; g.globalAlpha = .72; for (const [x, y, k, v] of SEA) { const mw = LW + 420, mh = LH + 160, a = wrap(x * mw + (save.lite ? 0 : now * v) - ox * .5, mw) - 200, b = wrap(y * mh - oy * .5, mh) - 80; if (a < LW && b < LH && a > -170 && b > -58) g.drawImage(PUFF[k], a | 0, b | 0); } g.globalAlpha = 1;
  const [mx, my] = mid0(cur); g.globalAlpha = .8; FAR.forEach(([x, y, k], i) => { const a = Math.round(LW / 2 + x - (ox + LW / 2 - mx) * .5) - 55, b = Math.round(LH / 2 + y - (oy + LH / 2 - my) * .5 + Math.sin(now * .6 + i) * 3) - 48; if (a > -110 && b > -130 && a < LW && b < LH && (Math.abs(x) > 330 || Math.abs(y) > 250)) g.drawImage(islet(cur, k), a + 28, b + 32, 55, 65); }); g.globalAlpha = 1;
  SAT.forEach(([x, y, k], i) => { const a = mx + x - 55 - ox, b = my + y - 48 - oy + Math.sin(now * .7 + i * 2) * 3; if (a > -110 && b > -130 && a < LW && b < LH) g.drawImage(islet(cur, k), Math.round(a), Math.round(b)); });
  const bx = wrap(now * 7 + 300 - ox * .85, 1500) - 200, by = wrap(170 + Math.sin(now * .4) * 8 - oy * .85, 900) - 120; g.drawImage(BALL, bx | 0, by | 0); ball = [bx, by];
  g.fillStyle = S === 'night' ? '#fffdf0' : '#6d7f86'; for (let i = 0; i < 5; i++) { const x = wrap(now * 14 + i * 13 - ox * .7, 1500) - 100 | 0, y = 60 + Math.abs(i - 2) * 7 - oy * .7 + Math.sin(now + i) * 3 | 0, f = Math.sin(now * 7 + i) > 0 ? 1 : 0; g.fillRect(x, y, 1, 1); g.fillRect(x - 2, y - f, 2, 1); g.fillRect(x + 1, y - f, 2, 1); g.fillRect(x - 3, y - f * 2 + 1 - 1, 1, 1); g.fillRect(x + 3, y - f * 2, 1, 1); }
}
const PIE = PX.outline(PX.make(14, 11, P => { P.ell(7, 6, 6, 4, '#c98a4e').ell(7, 5, 5, 3, '#f0c27a').r(4, 4, 6, 1, '#d65442').r(5, 4, 1, 3, '#d65442').r(8, 4, 1, 3, '#d65442'); }), 1, INK);
const GLOW = (() => { const c = PX.cv(80, 60), q = PX.ctx(c); for (const [r, a] of [[1, .06], [.76, .09], [.52, .12], [.3, .16]]) { q.fillStyle = `rgba(255,205,110,${a})`; for (let y = 0; y < 60; y++) for (let x = 0; x < 80; x++) if (Math.hypot((x - 39.5) / 40, (y - 29.5) / 30) < r) q.fillRect(x, y, 1, 1); } return c; })();
const drawBits = (X, Y, late) => { for (const b of bits) { const k = b.t / b.m, x = Math.round(X(b.x, b.y)), y = Math.round(Y(b.x, b.y, b.z + (b.up || 0))); if (x < -8 || y < -8 || x > LW + 8 || y > LH + 8) continue; const L = b.k === 'glow'; if (L !== !!late) continue;
  if (b.k === 'leaf') { g.globalAlpha = Math.min(1, k * 3); g.fillStyle = b.c; g.fillRect(x, y, Math.sin(now * 5 + b.p) > 0 ? 2 : 1, 1); if (Math.sin(now * 5 + b.p) > .4) g.fillRect(x, y + 1, 1, 1); } else if (b.k === 'fly') { g.globalAlpha = Math.min(1, k * 6, (1 - k) * 6); const F = FLY[(now * 9 + b.p | 0) % 2]; F.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') { g.fillStyle = c === 'a' ? b.c : INK; g.fillRect(x + i, y + j, 1, 1); } })); }
  else if (b.k === 'smoke') { g.globalAlpha = k * .55; g.fillStyle = '#fffaf0'; const r = 2 + (1 - k) * 4 | 0; g.fillRect(x - r, y - r + 1, r * 2, r * 2 - 2); g.fillRect(x - r + 1, y - r, r * 2 - 2, r * 2); } else if (b.k === 'pie') { g.globalAlpha = Math.min(1, k * 5); g.drawImage(PIE, x - 7, y - 5); } else if (b.k === 'puff') { g.globalAlpha = k * .5; g.fillStyle = '#fbf3df'; g.fillRect(x - 3, y - 1, 2, 2); g.fillRect(x + 2, y, 2, 1); } else if (b.k === 'spark') { g.globalAlpha = Math.min(1, k * 3); g.fillStyle = b.c; g.fillRect(x, y, 2, 2); } else if (b.k === 'ember') { g.globalAlpha = Math.sin(k * Math.PI); g.fillStyle = b.c; g.fillRect(x, y, 1, 1 + (Math.sin(now * 6 + b.p) > 0)); } else if (b.k === 'dust') { g.globalAlpha = Math.sin(k * Math.PI) * .5; g.fillStyle = '#fff6d6'; g.fillRect(x, y, 1, 1); } else { g.globalAlpha = Math.sin(k * Math.PI) * (.6 + .4 * Math.sin(now * 4 + b.p)); g.fillStyle = '#ffe98a'; g.fillRect(x, y, 2, 2); } } g.globalAlpha = 1; };

/* ── 그리기 ── */
/* 방이 화면보다 크면 나를 따라가되, 방 밖은 비추지 않는다 */
function roomCam() { const k = css(), t = body.classList.contains('touch'), w = innerWidth / k, h = innerHeight / k, hw = ROOM.S + 14, a = -ROOM.WH - 10 - (t ? 134 : 84) / k, b = ROOM.S + 34 + (t ? 150 : 40) / k, px = player ? player.x - player.y : 0, py = player ? (player.x + player.y) / 2 - 16 : 0;
  return [w >= hw * 2 ? 0 : clamp(px, w / 2 - hw, hw - w / 2), h >= b - a ? (a + b) / 2 : clamp(py, a + h / 2, b - h / 2)]; }
function camWant() { if (mode === 'room') return roomCam(); if (!playing) { const [a, b] = mid0(cur); return [a, b + Math.sin(now * .12) * 14]; } return [player.x - player.y, (player.x + player.y) / 2 - 22 - elev(player.x, player.y)]; }
const camSnap = () => { [cam.x, cam.y] = camWant(); };
/* 상자들 사이에 사람 끼워 넣기 */
function weave(list, movers) { const out = list.map(o => ({ o, k: 0 })), ins = movers.map(a => { let at = 0; list.forEach((o, i) => { const b = o.box; if (!b) return; const f = a.x >= b[2] - 1 || a.y >= b[3] - 1, h = a.x <= b[0] + 1 || a.y <= b[1] + 1; if (f && h ? a.x + a.y > (b[0] + b[1] + b[2] + b[3]) / 2 : f) at = i + 1; }); return { a, at, d: a.x + a.y }; }).sort((p, q) => p.at - q.at || p.d - q.d); const res = []; let j = 0; for (let i = 0; i <= out.length; i++) { while (j < ins.length && ins[j].at === i) res.push(ins[j++]); if (i < out.length) res.push(out[i]); } return res; }
const drawMan = (a, x, y) => { const s = sprOf(a), c = s.cv[a.dir][frameOf(a)]; g.fillStyle = 'rgba(47,43,42,.22)'; const w = Math.round(a.h * .26); g.fillRect(x - w, y - 1, w * 2, 3); g.fillRect(x - w + 2, y - 2, w * 2 - 4, 5); g.drawImage(c, x - s.ax, y - s.ay); };
const pointer = (x, y) => { const b = Math.round(Math.sin(now * 5) * 2.5); y += b; g.fillStyle = INK; for (let i = 0; i < 8; i++) g.fillRect(x - 8 + i, y - 9 + i, 17 - i * 2, 2); g.fillRect(x - 4, y - 16, 9, 8); g.fillStyle = '#d65442'; for (let i = 0; i < 6; i++) g.fillRect(x - 6 + i, y - 8 + i, 13 - i * 2, 1); g.fillRect(x - 3, y - 15, 7, 8); g.fillStyle = '#f09a86'; g.fillRect(x - 3, y - 15, 2, 7); };
const DIG = { 0: '757', 1: '262', 2: '', 3: '' }, F35 = { '0': [7, 5, 5, 5, 7], '1': [2, 6, 2, 2, 7], '2': [7, 1, 7, 4, 7], '3': [7, 1, 3, 1, 7], '4': [5, 5, 7, 1, 1], '5': [7, 4, 7, 1, 7], '6': [7, 4, 7, 5, 7], '7': [7, 1, 1, 2, 2], '8': [7, 5, 7, 5, 7], '9': [7, 5, 7, 1, 7] };
const digits = (s, x, y, c) => { g.fillStyle = c; [...s].forEach((ch, k) => F35[ch]?.forEach((r, j) => { for (let i = 0; i < 3; i++) if (r >> (2 - i) & 1) g.fillRect(x + k * 8 + i * 2, y + j * 2, 2, 2); })); };
const flush = (fx, fy) => {
  const w = LW * Z, h = LH * Z, dx = -Math.round(fx * Z) + (cv.width - (LW - 0) * Z) / 2 + 0, dy = -Math.round(fy * Z) + (cv.height - LH * Z) / 2; if (Number.isInteger(Z)) { vq.imageSmoothingEnabled = false; vq.drawImage(low, Math.round(dx), Math.round(dy), w, h); } else { const F = Math.ceil(Z); if (mid.width !== LW * F || mid.height !== LH * F) { mid.width = LW * F; mid.height = LH * F; } mq.imageSmoothingEnabled = false; mq.drawImage(low, 0, 0, LW * F, LH * F); vq.imageSmoothingEnabled = true; vq.drawImage(mid, dx, dy, w, h); }
};
const TS0 = {}, TITLE = [['temple', .16, .2], ['hq', .84, .17], ['market', .1, .72], ['archive', .9, .7], ['clinic', .34, 1.02], ['works', .68, 1.04]];
function draw() {
  const ox = Math.floor(cam.x - LW / 2), oy = Math.floor(cam.y - LH / 2), fx = cam.x - LW / 2 - ox, fy = cam.y - LH / 2 - oy, X = (x, y) => x - y - ox, Y = (x, y, z = 0) => (x + y) / 2 - z - oy; const S = sky();
  g.globalAlpha = 1; g.fillStyle = PAGE; g.fillRect(0, 0, LW, LH); g.fillStyle = '#e4dac4'; const q = 28, px = mode === 'room' ? ox : Math.floor(ox * .8), py = mode === 'room' ? oy : Math.floor(oy * .8); for (let y = -((py % q + q) % q); y < LH; y += q) for (let x = -((px % q + q) % q) ; x < LW; x += q) { g.fillRect(x, y, 1, 1); }
  if (mode === 'map') {
    sky2(ox, oy, S);
    if (!playing) { TITLE.forEach(([id, x, y], i) => { const c = TS0[id]; if (!c) return; g.drawImage(c, Math.round(LW * x - c.width / 2), Math.round(LH * y - 170 + Math.sin(now * .5 + i * 1.7) * 5)); }); return flush(fx, fy); }
    /* 섬 → 다리 → 서 있는 것 */
    for (const t of map.tiles) { const x = t.sx - ox, y = t.sy - oy; if (x < -230 || y < -400 || x > LW + 230 || y > LH + 150) continue; g.drawImage(t.t.gnd, x - TILE.TX, y - TILE.TY); }
    for (const l of map.links) g.drawImage(l.s.c, l.sx - l.s.ax - ox, l.sy - l.s.ay - oy);
    for (const id of ['harbor', 'light']) { if (id !== cur) continue; const [a, b] = org(id); g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 16; i++) { const p = (now * .5 + hash(i, 2, 5) * 5) % 2.2; if (p > 1) continue; const u = 172 + hash(i, 3, 5) * 34, v = 6 + hash(i, 4, 5) * (id === 'light' ? 100 : 200); if (!TILE.inside(id, u, v, 4)) continue; const x = X(a + u, b + v), y = Y(a + u, b + v, RISE[id]); g.globalAlpha = Math.sin(p * Math.PI) * .8; g.fillRect(x | 0, y | 0, 3 + p * 3, 1); } g.globalAlpha = 1; const f = TILE.FALL[id]; g.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) { const p = (now * (.5 + hash(i, 8, 5) * .3) + hash(i, 9, 5)) % 1, x = f[0] + 2 + hash(i, 7, 5) * (f[1] - f[0] - 4); g.globalAlpha = .9 - p * .8; g.fillRect(X(a, b) + x | 0, Y(a, b, RISE[id]) + TS - x / 2 - 6 + p * 92 | 0, 1, 4); } g.globalAlpha = 1; }
    for (const m of map.eggs) { const x = Math.round(m.sx - ox), y = Math.round(m.sy - oy), got = save.eggs?.[m.e.id]; if (x < -20 || y < -20 || x > LW + 20 || y > LH + 20) continue; g.drawImage(m.e.c, x - 6, y - 12, 12, 12); const p = (now * .45 + m.x) % 1; if (!got && p < .3) { const r = Math.round(Math.sin(p / .3 * Math.PI) * 3); g.fillStyle = '#fffdf0'; g.fillRect(x + 4 - r, y - 12, r * 2 + 1, 1); g.fillRect(x + 4, y - 12 - r, 1, r * 2 + 1); } }
    if (mark) { g.fillStyle = '#d65442'; const r = Math.round((1 - mark.t / .7) * 7) + 3, x = X(mark.x, mark.y) | 0, y = Y(mark.x, mark.y, elev(mark.x, mark.y)) | 0; for (let i = 0; i < 24; i++) g.fillRect(x + Math.round(Math.cos(i * .262) * r), y + Math.round(Math.sin(i * .262) * r / 2), 1, 1); }
    const vis = map.objs.filter(o => o.c && o.sx - ox < LW && o.sy - oy < LH && o.sx - ox + o.c.width > 0 && o.sy - oy + o.c.height > 0), men = [...map.folk, ...pals, ...(playing ? [player] : [])];
    for (const e of weave(vis, men)) e.a ? drawMan(e.a, Math.round(X(e.a.x, e.a.y)), Math.round(Y(e.a.x, e.a.y, elev(e.a.x, e.a.y)))) : g.drawImage(e.o.c, e.o.sx - ox, e.o.sy - oy);
    /* 건물 뒤에 가려지면 옅게 비쳐 보인다 */
    if (playing) { const s = sprOf(player); g.globalAlpha = .26; g.drawImage(s.cv[player.dir][frameOf(player)], Math.round(X(player.x, player.y)) - s.ax, Math.round(Y(player.x, player.y, elev(player.x, player.y))) - s.ay); g.globalAlpha = 1; }
    drawBits(X, Y); if (!save.lite) { g.globalAlpha = .82; const [mx, my] = mid0(cur); for (const c of clouds) g.drawImage(CLOUD[c.k], Math.round(LW / 2 + c.x - (ox + LW / 2 - mx) * 1.15), Math.round(LH / 2 + c.y - (oy + LH / 2 - my) * 1.15)); g.globalAlpha = 1; }
    if (S !== 'day') { g.globalCompositeOperation = 'multiply'; g.fillStyle = S === 'night' ? '#8790c4' : '#ffd8b4'; g.fillRect(0, 0, LW, LH); g.globalCompositeOperation = 'lighter'; for (const [x, y, z] of lampAt) { const a = X(x, y) - 40 | 0, b = Y(x, y, z) - 30 | 0; if (a > -80 && b > -60 && a < LW && b < LH) { g.globalAlpha = S === 'night' ? .9 : .4; g.drawImage(GLOW, a, b); } } for (const o of map.doors) if (o.lit || o.id === 'home') { g.globalAlpha = S === 'night' ? .85 : .35; g.drawImage(GLOW, Math.round(X(o.x + 20, o.y - 16)) - 80, Math.round(Y(o.x + 20, o.y - 16, 16 + o.up)) - 60, 160, 120); } if (map.doors.find(o => o.id === 'light')?.lit) { const [a, b] = org('light'), x = X(a + 92, b + 57), y = Y(a + 92, b + 57, 87 + RISE.light), w = now * .5; for (const d of [0, Math.PI]) for (const [sp, al] of [[.13, .1], [.07, .13]]) { g.globalAlpha = S === 'night' ? al * 1.6 : al * .8; g.fillStyle = '#ffe9a0'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(w + d - sp) * 420, y + Math.sin(w + d - sp) * 210); g.lineTo(x + Math.cos(w + d + sp) * 420, y + Math.sin(w + d + sp) * 210); g.fill(); } g.globalAlpha = 1; g.drawImage(GLOW, x - 40 | 0, y - 30 | 0); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } drawBits(X, Y, true);
    const n = playing && !UI.busy && nextPlace(), d = n && (n.id === cur ? map.doors.find(o => o.id === n.id) : map.gates.find(o => o.to === toward(n.id))); if (d) pointer(Math.round(X(d.x, d.y)), Math.round(Y(d.x, d.y, d.to ? d.z + 26 : 36 + d.up)));
  } else if (room) {
    const R = room.R, bx = -ROOM.CX - ox, by = -ROOM.CY - oy + ROOM.CY - ROOM.CY + 0, x0 = Math.round(X(0, 0)), y0 = Math.round(Y(0, 0)); g.fillStyle = 'rgba(120,98,70,.12)'; for (let j = 0; j < ROOM.S; j++) { const w = j < ROOM.S / 2 ? j * 2 : (ROOM.S - j) * 2; g.fillRect(x0 - w, y0 + 22 + j, w * 2, 1); }
    g.drawImage(R.bg, x0 - ROOM.CX, y0 - ROOM.CY);
    R.pal.forEach((c, i) => { g.fillStyle = INK; g.fillRect(x0 - ROOM.S + i * 9 , y0 + ROOM.S + 10, 9, 9); g.fillStyle = c; g.fillRect(x0 - ROOM.S + 1 + i * 9, y0 + ROOM.S + 11, 7, 7); }); digits(String(W.places.indexOf(room.p) + 1).padStart(4, '0'), x0 + ROOM.S - 32, y0 + ROOM.S + 10, '#8a7a62');
    if (mark) { g.fillStyle = '#d65442'; const r = Math.round((1 - mark.t / .7) * 7) + 3, x = X(mark.x, mark.y) | 0, y = Y(mark.x, mark.y) | 0; for (let i = 0; i < 24; i++) g.fillRect(x + Math.round(Math.cos(i * .262) * r), y + Math.round(Math.sin(i * .262) * r / 2), 1, 1); }
    for (const e of weave(room.list, [room.keeper, ...pals, player])) e.a ? drawMan(e.a, Math.round(X(e.a.x, e.a.y)), Math.round(Y(e.a.x, e.a.y))) : g.drawImage(e.o.c, x0 - e.o.ax, y0 - e.o.ay); g.drawImage(R.over.c, x0 - R.over.ax, y0 - R.over.ay);
    if (!room.lit && !R.open) { g.fillStyle = 'rgba(60,56,84,.13)'; g.save(); g.translate(x0 - ROOM.CX, y0 - ROOM.CY); ROOM.hexPath(g); g.fill(); g.restore(); }
    g.globalCompositeOperation = 'lighter'; const fl = .5 + Math.sin(now * 2.1) * .06; for (const [x, y] of R.glows) { g.globalAlpha = room.lit ? fl + .2 : .16; g.drawImage(GLOW, x0 - ROOM.CX + x - 70, y0 - ROOM.CY + y - 46, 140, 104); } if (room.flash > 0) { g.globalAlpha = room.flash * .4; g.fillStyle = '#ffe9b0'; g.fillRect(0, 0, LW, LH); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; drawBits(X, Y); drawBits(X, Y, true);
    const n = !UI.busy && !UI.saying && nextItem(); if (n) pointer(Math.round(X(n.x, n.y)), Math.round(Y(n.x, n.y, n.z + 6)));
  }
  /* 크게 늘려 화면에: 정수배가 아니면 두 배로 늘린 뒤 줄여서 또렷함을 지킨다 */
  flush(fx, fy);
}
function hud() {
  if (!playing) return; target = UI.busy || UI.saying || lock ? null : near(); UI.prompt(target && !auto?.then ? info(target) : null); body.classList.toggle('hasact', !!target); goal();
  if (mode === 'map') { const n = nextPlace(), k = css(); for (const { d, o } of T) { const m = o.m, x = (m.sx + m.c.width / 2 - cam.x) * k + innerWidth / 2, y = (m.sy - 5 - cam.y) * k + innerHeight / 2; d.classList.toggle('goal', n?.id === o.id); put(d, x, y, !UI.saying && x > -60 && x < innerWidth + 60 && y > 30 && y < innerHeight + 20); } }
  if (mode === 'map') { const k = css(); for (const { d, o } of GT) { const x = (o.x - o.y - cam.x) * k + innerWidth / 2, y = ((o.x + o.y) / 2 - o.z - cam.y) * k + innerHeight / 2; put(d, x, y, !UI.saying && x > -80 && x < innerWidth + 80 && y > 60 && y < innerHeight + 20); } }
  else for (const { d, i } of RT) { const [x, y] = scr(i.x, i.y, i.z), nx = nextItem(); const show = i.kind === 'exit' ? Math.hypot(i.x - player.x, i.y - player.y) < 60 : i.kind === 'toy' ? false : true; put(d, x, i.kind === 'exit' ? y + 30 : y, show && !UI.busy && !UI.saying && i !== nx); }
}
/* ── 함께 걷는 친구들(js/pals.js) ── 받은 자리를 향해 걸어가게 그린다 */
const PAL = UI.pals, palTag = new Map(); let pals = [];
const tellPals = still => PAL.me(cur, mode === 'room', player.x, player.y, player.dir, !still && player.moving ? 1 : player.pose === 'sit' ? 2 : player.pose === 'wave' ? 3 : 0);
function palStep(dt) {
  pals = []; if (PAL?.on && player) {
    if (!lock) tellPals(); const inn = mode === 'room', h = inn ? 36 : 30, t = performance.now();
    for (const q of PAL.list.values()) {
      if (q.p !== cur || q.inn !== inn || (inn ? q.x < 0 || q.y < 0 || q.x > ROOM.S || q.y > ROOM.S + 6 : !where(q.x, q.y))) { q.body = null; continue; }
      let a = q.body; if (!a || a.h !== h || a.spec.job !== q.j) a = q.body = Object.assign(person({ job: q.j }, q.x, q.y, h), { dir: q.d }); const dx = q.x - a.x, dy = q.y - a.y, far = Math.hypot(dx, dy); if (q.jump || far > 150) { a.x = q.x; a.y = q.y; q.jump = false; }
      else if (far > .5) { const sp = Math.min(far, Math.max(inn ? 58 : 76, far * 3) * dt); a.x += dx / far * sp; a.y += dy / far * sp; if (far > 2) a.dir = DIR(dx, dy); }
      a.moving = far > 1.5 || (q.m === 1 && t - q.at < 450); if (a.moving) { a.walk += dt * 8; a.pose = 0; } else { a.walk = 0; a.dir = q.d; a.pose = q.m === 2 ? 'sit' : q.m === 3 ? 'wave' : 0; } a.q = q; pals.push(a);
    }
  }
  const ids = new Set(pals.map(a => a.q.id)); for (const [id, d] of palTag) if (!ids.has(id)) { d.remove(); palTag.delete(id); }
}
function palHud() { for (const a of pals) { let d = palTag.get(a.q.id); if (!d) { palTag.set(a.q.id, d = tag('<b></b>', 'pal')); d.onclick = () => { if (UI.busy || lock) return; const b = pals.find(p => p.q.id === a.q.id); if (b) player.dir = DIR(b.x - player.x, b.y - player.y); wave(); }; } const b = d.firstChild; if (b.textContent !== a.q.n) b.textContent = a.q.n; const [x, y] = scr(a.x, a.y, (mode === 'room' ? 0 : elev(a.x, a.y)) + a.h + 3); put(d, x, y, !UI.saying && !UI.busy && x > -40 && x < innerWidth + 40 && y > 40 && y < innerHeight + 20); } }
let last = performance.now();
function tick(t) {
  if (body.classList.contains('boarding')) { if (PAL?.on && player) tellPals(true); last = t; return setTimeout(() => requestAnimationFrame(tick), 250); }   /* 나눔판이 화면을 다 덮는 동안은 지도를 쉬게 한다 */
  const dt = Math.min(.05, (t - last) / 1000); last = t; now += dt; if (playing) { move(player, dt); for (const a of [player, ...(mode === 'room' ? [room?.keeper] : map.folk)]) if (a && a.poseT > 0 && (a.poseT -= dt) <= 0) a.pose = 0; if (mode === 'map') for (const f of map.folk) { if (Math.hypot(f.x - player.x, f.y - player.y) < 40) f.dir = DIR(player.x - f.x, player.y - f.y); else if (Math.random() < dt * .12) f.dir = [0, 1, 7, 2, 6][Math.random() * 5 | 0]; } if (room?.flash > 0) room.flash -= dt * .7; palStep(dt); }
  live(dt); const [wx, wy] = camWant(), k = ease(dt, mode === 'room' ? 20 : 6); cam.x += (wx - cam.x) * k; cam.y += (wy - cam.y) * k; draw(); hud(); palHud(); requestAnimationFrame(tick);
}

/* ── 화면 쪽에서 부르는 것 ── */
UI.isOpen = isOpen;
Object.assign(UI.on, {
  board: () => { if (!playing || UI.busy) return; const p = placeOf(cur); UI.board(p && isOpen(p) ? p : UI.plaza); },
  act, atlas: folders => { if (!playing || UI.busy) return; UI.atlas({ teacher: !!save.teacher, isOpen, here: cur, eggs: save.eggs || {}, look: save.look, next: nextPlace()?.id, first: folders ? 'folders' : 'map' }); }, record: () => { if (!playing || UI.busy) return; UI.record({ me: save.me, look: save.look, teacher: !!save.teacher }); },
  goal: () => { if (UI.busy || lock || !playing) return; if (mode === 'room') { const n = nextItem(); if (n) tapThing(n); } else { const p = nextPlace(); if (!p) return; if (p.id !== cur) return goGate(toward(p.id)); const o = map.doors.find(d => d.id === p.id); if (o) goTo(o.x, o.y); } },
  sound: () => { SND.start(); save.sound = save.sound === false; persist(); SND.set(save.sound); UI.soundIcon(save.sound); UI.toast(save.sound ? '소리를 켰어요' : '소리를 껐어요'); }, settingsOpen: () => { if (!playing || UI.busy) return; UI.settings({ teacher: !!save.teacher, lite: !!save.lite, sound: save.sound !== false, sky: save.sky }); }, travel,
  closed: () => { if (mode !== 'room' || !room || UI.busy) return; const was = room.lit; if (!was && UI.placeLit(room.p)) lightUp(); else { const f = room.flash; buildRoom(room.p); room.flash = f; } },
  setting: (k, v) => { if (k === 'teacher' || k === 'lite') { save[k] = v; persist(); body.classList.toggle(k, v); if (k === 'teacher' && mode === 'room') buildRoom(room.p); } else if (k === 'sound') { save.sound = v; persist(); SND.start(); SND.set(v); UI.soundIcon(v); } else if (k === 'sky') { save.sky = v; persist(); song(); } else if (k === 'home') travel('home'); else if (k === 'job') UI.pickJob({ look: save.look, me: save.me }); else if (k === 'reset') { UI.boardReset?.(); for (const n of ['seen', 'solved', 'notes', 'visited', 'memo', 'toys', 'quest', 'eggs']) delete save[n]; persist(); buildMap(); travel('home'); UI.toast('기록을 지웠어요'); } },
  start: (look, me) => { const fresh = !save.look; save.look = { job: look.job }; save.me = me; persist(); if (SYNC) SYNC.who = { id: SYNC.dev, ...me, job: W.jobs.find(j => j.id === look.job)?.name || '' }; const first = !playing, at = map.doors[0]; if (first || !player) { player = person({ job: look.job }, at.x + 4, at.y + 10, 30); player.dir = 1; } else player.spec = { job: look.job }; playing = true; UI.hud(look, me); PAL?.fresh(look.job); PAL?.auto(); SND.start(); SND.set(save.sound !== false); UI.soundIcon(save.sound !== false); size(); if (mode === 'map') { song(); camSnap(); }
    if (first) setTimeout(() => UI.on.atlas(true), 350); }
});

/* ── 열기 ── */
(async () => {
  try { await Promise.race([document.fonts.load('16px Galmuri11', '가'), new Promise(r => setTimeout(r, 2500))]); } catch { /* 글꼴이 늦어도 연다 */ }
  body.classList.toggle('teacher', !!save.teacher); body.classList.toggle('lite', !!save.lite); buildMap();
  size(); camSnap(); $('#loading').remove(); $('#fade').classList.remove('in'); UI.showTitle(save.look ? { look: save.look, me: save.me } : null); requestAnimationFrame(t => { last = t; tick(t); }); for (const [id] of TITLE) { if (playing) break; TS0[id] = TILE.shot(id, true); await new Promise(r => setTimeout(r, 30)); }
})();
window.GAME = { save, draw, map, cam, get player() { return player; }, get room() { return room; }, get mode() { return mode; }, travel, hop, enter, leave, get cur() { return cur; }, get pals() { return pals; }, wave, where, tapThing, onMap, inRoom, route, tick: n => { for (let i = 0; i < n; i++) { now += .033; if (playing) move(player, .033); } } };

/* 소리: 배경음(직접 지은 가락)과 효과음을 그 자리에서 만들어 낸다. 음원 파일은 없다.
   낮 = 통통 튀는 마림바와 기타, 밤 = 느린 종소리, 방 안 = 오르골 왈츠 */
(() => {
  let ac = null, out, mus, fx, on = true, song = null, want = null, step = 0, next = 0, timer = 0;
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, hz = n => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return 440 * 2 ** ((N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12 - 69) / 12); };
  const bars = s => s.trim().split('|').flatMap(b => b.trim().split(/\s+/));
  const SONG = {
    day: { beat: 60 / 104 / 2, swing: .16, per: 8, lead: 'mar', mel: bars(`C5 . A4 C5 . F5 . E5 | . C5 . . A4 . G4 . | D5 . Bb4 D5 . G5 . F5 | . E5 . D5 C5 . . . | C5 . A4 C5 . F5 . A5 | . G5 . F5 D5 . . . | Bb4 D5 . F5 . E5 . D5 | C5 . . G4 . . . . |
      F5 . F5 . G5 A5 . . | G5 . E5 . C5 . . . | E5 . E5 . F5 G5 . . | F#5 . D5 . A4 . . . | Bb4 . D5 . G5 . F5 . | E5 . F5 . G5 . E5 . | F5 . . C5 . A4 . . | F4 . . . . . . .`),
      ch: [['F2', 'A3', 'C4', 'E4'], ['A2', 'G3', 'C4', 'E4'], ['Bb2', 'A3', 'D4', 'F4'], ['C3', 'Bb3', 'E4', 'G4'], ['F2', 'A3', 'C4', 'E4'], ['D3', 'A3', 'C4', 'F4'], ['G2', 'Bb3', 'D4', 'F4'], ['C3', 'Bb3', 'D4', 'E4'], ['Bb2', 'A3', 'D4', 'F4'], ['C3', 'G3', 'C4', 'E4'], ['A2', 'G3', 'C4', 'E4'], ['D3', 'A3', 'C4', 'F#4'], ['G2', 'Bb3', 'D4', 'F4'], ['C3', 'Bb3', 'E4', 'G4'], ['F2', 'A3', 'C4', 'E4'], ['F2', 'G3', 'A3', 'C4']] },
    night: { beat: 60 / 74 / 2, swing: .08, per: 8, lead: 'bell', mel: bars(`A4 . . C5 . . E5 . | D5 . . . C5 . . . | F4 . . A4 . . C5 . | B4 . . . . . . . | G4 . . B4 . . D5 . | C5 . . . E5 . . . | D5 . . A4 . . C5 . | B4 . . . G4 . . .`), ch: [['A2', 'G3', 'C4', 'E4'], ['A2', 'G3', 'C4', 'E4'], ['F2', 'A3', 'C4', 'E4'], ['E2', 'G3', 'B3', 'D4'], ['G2', 'B3', 'D4', 'F4'], ['C3', 'G3', 'B3', 'E4'], ['D3', 'A3', 'C4', 'F4'], ['G2', 'B3', 'D4', 'F4']] },
    room: { beat: 60 / 96 / 2, swing: 0, per: 6, lead: 'box', mel: bars(`E5 . G5 . C6 . | B5 . . G5 . . | A5 . C6 . E6 . | D6 . B5 . G5 . | F5 . A5 . C6 . | B5 . G5 . E5 . | F5 . E5 . D5 . | G5 . . . . . | E5 . G5 . C6 . | D6 . . B5 . . | C6 . A5 . E5 . | G5 . . . . . | A5 . F5 . A5 . | G5 . E5 . C5 . | D5 . F5 . B4 . | C5 . . . . .`), ch: [['C3', 'G3', 'E4'], ['B2', 'G3', 'D4'], ['A2', 'E3', 'C4'], ['E3', 'G3', 'B3'], ['F2', 'A3', 'C4'], ['C3', 'G3', 'E4'], ['D3', 'A3', 'F4'], ['G2', 'B3', 'F4'], ['C3', 'G3', 'E4'], ['G2', 'B3', 'D4'], ['A2', 'E3', 'C4'], ['E3', 'G3', 'B3'], ['F2', 'A3', 'C4'], ['C3', 'G3', 'E4'], ['G2', 'B3', 'F4'], ['C3', 'G3', 'E4']] }
  };
  const tone = (dst, f, t, d, v, type = 'sine', a = .004) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(dst); o.start(t); o.stop(t + d + .02); return o; };
  let nz = null; const noise = (dst, t, d, v, f) => { if (!nz) { nz = ac.createBuffer(1, ac.sampleRate * .4, ac.sampleRate); const c = nz.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nz; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = .8; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(g).connect(dst); s.start(t); s.stop(t + d); };
  const V = {
    mar: (f, t, v) => { tone(mus, f, t, .5, v * .5); tone(mus, f * 4, t, .09, v * .12); tone(mus, f * 2, t, .2, v * .1); }, bell: (f, t, v) => { tone(mus, f, t, 1.9, v * .34); tone(mus, f * 2.01, t, 1.2, v * .09); tone(mus, f * 3, t, .5, v * .04); }, box: (f, t, v) => { tone(mus, f, t, .95, v * .32, 'triangle'); tone(mus, f * 3, t, .22, v * .05); },
    gtr: (f, t, v) => { tone(mus, f, t, .34, v * .2, 'triangle'); tone(mus, f * 2, t, .13, v * .05); }, bass: (f, t, v) => tone(mus, f, t, .5, v * .42, 'sine', .012)
  };
  function tick() {
    if (!ac || !song) return; const s = SONG[song];
    while (next < ac.currentTime + .25) {
      const i = step % s.mel.length, b = i / s.per | 0, k = i % s.per, ch = s.ch[b % s.ch.length], t = next + (k % 2 ? s.beat * s.swing : 0) + Math.random() * .006, loop = step / s.mel.length | 0, m = s.mel[i];
      if (m !== '.' && !(loop % 4 === 3 && b < 4)) V[s.lead](hz(m), t, .5 + Math.random() * .08);
      if (song === 'day') { if (k === 0 || k === 5) V.bass(hz(ch[0]) * (k ? 1.5 : 1), t, k ? .34 : .5); if (k === 2 || k === 6 || (k === 7 && b % 2)) ch.slice(1).forEach((n, j) => V.gtr(hz(n), t + j * .012, .42)); if (loop % 2) noise(mus, t, .05, k % 2 ? .016 : .03, 6500); if (loop % 2 && k === 4) noise(mus, t, .09, .05, 1900); }
      else if (song === 'night') { if (k === 0) V.bass(hz(ch[0]), t, .4); if (k % 2 === 0) V.gtr(hz(ch[1 + (k / 2 % 3)]), t, .4); }
      else { if (k === 0) V.bass(hz(ch[0]), t, .34); if (k === 2 || k === 4) ch.slice(1).forEach(n => V.gtr(hz(n), t, .3)); }
      next += s.beat; step++;
    }
  }
  const S = window.SND = {
    get on() { return on; }, get ready() { return !!ac; }, get song() { return song; },
    start() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = on ? 1 : 0; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; mus = ac.createGain(); mus.gain.value = .3; fx = ac.createGain(); fx.gain.value = .36;
      /* 방울방울 울리는 짧은 메아리 */
      const d = ac.createDelay(.6), fb = ac.createGain(), wet = ac.createGain(); d.delayTime.value = .23; fb.gain.value = .26; wet.gain.value = .22; mus.connect(lp); lp.connect(out); lp.connect(d); d.connect(fb).connect(d); d.connect(wet).connect(out); fx.connect(out); out.connect(ac.destination); timer = setInterval(tick, 60); if (want) S.play(want); },
    play(n) { want = n; if (!ac || song === n) return; const t = ac.currentTime; mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(0, t, .16); setTimeout(() => { if (want !== n) return; song = n; step = 0; next = ac.currentTime + .1; mus.gain.setTargetAtTime(.3, ac.currentTime, .3); }, song ? 520 : 10); },
    set(v) { on = v; if (ac) out.gain.setTargetAtTime(v ? 1 : 0, ac.currentTime, .05); },
    fx(k, p = 0) { if (!ac || !on) return; const t = ac.currentTime;
      if (k === 'step') noise(fx, t, .05, .1 + Math.random() * .04, p ? 1400 : 700); else if (k === 'pop') tone(fx, 520, t, .12, .3).frequency.exponentialRampToValueAtTime(880, t + .06); else if (k === 'no') { tone(fx, 233, t, .16, .26, 'triangle'); tone(fx, 196, t + .1, .2, .26, 'triangle'); } else if (k === 'open') [523, 659, 784].forEach((f, i) => tone(fx, f, t + i * .06, .25, .22, 'triangle')); else if (k === 'close') [659, 523].forEach((f, i) => tone(fx, f, t + i * .06, .18, .16, 'triangle'));
      else if (k === 'done') [784, 988, 1175].forEach((f, i) => tone(fx, f, t + i * .09, .4, .26)); else if (k === 'light') [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(fx, f, t + i * .11, .8, .26); tone(fx, f * 2, t + i * .11, .3, .07); }); else if (k === 'door') { tone(fx, 392, t, .2, .22, 'triangle'); tone(fx, 523, t + .1, .3, .22, 'triangle'); }
      else if (k === 'talk') { const o = tone(fx, 300 + p * 34 + Math.random() * 90, t, .07, .13, 'square'); o.frequency.exponentialRampToValueAtTime(260 + p * 34, t + .06); } },
    /* 동물 말소리: 글자 수만큼 통통 */
    talk(line, who = '') { const p = [...who].reduce((a, c) => a + c.charCodeAt(0), 0) % 10, n = Math.min(16, Math.ceil(line.length / 2.4)); clearInterval(S.tk); let i = 0; S.tk = setInterval(() => { S.fx('talk', p); if (++i >= n) clearInterval(S.tk); }, 72); }
  };
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume(); });
})();

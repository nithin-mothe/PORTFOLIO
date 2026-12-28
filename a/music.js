/* The music box and the little stage sounds, all made on the spot. No audio files. */
function MusicBox() {
  let ac, out, i = 0, zero = 0, on = true;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function pluck(f, when, len, vol) { for (const [m, v] of [[1, 1], [3.98, .22], [2, .16]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol * v, when + .006); g.gain.exponentialRampToValueAtTime(.0001, when + len / Math.sqrt(m)); o.connect(g).connect(out); o.start(when); o.stop(when + len + .05); } }
  function air(len, vol, from, to) { const n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let k = 0; k < n; k++) d[k] = (Math.random() * 2 - 1) * Math.sin(Math.PI * k / n); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = "bandpass"; f.Q.value = .8; f.frequency.setValueAtTime(from, ac.currentTime); f.frequency.exponentialRampToValueAtTime(to, ac.currentTime + len); g.gain.value = vol; s.connect(f).connect(g).connect(out); s.start(); }
  function plan() {                  // hand the next half second of notes to the browser's audio clock
    for (;;) {
      const n = TUNE.notes[i % TUNE.notes.length], w = zero + (Math.floor(i / TUNE.notes.length) * TUNE.beats + n[0]) * TUNE.beat;
      if (w > ac.currentTime + .5) return;
      pluck(hz(n[1]), Math.max(w, ac.currentTime), n[1] < 60 ? 1.6 : 1.3, n[1] < 72 ? .07 : .13); i++;
    }
  }
  const box = {
    start() { if (ac) { if (ac.state === "suspended") ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = on ? .8 : 0; out.connect(ac.destination); zero = ac.currentTime + 1.2; setInterval(plan, 120); },
    toggle() { on = !on; if (ac) out.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .05); return on; },
    pause(p) { if (ac) p ? ac.suspend() : ac.resume(); },
    effect(s) { if (!ac) return; const n = ac.currentTime; if (s === "open") air(1.8, .35, 300, 1400); if (s === "rise") air(.8, .2, 200, 700); if (s === "puff") air(.35, .5, 1800, 500); if (s === "light") pluck(1568, n, .5, .08); if (s === "cheer") [67, 71, 74, 79, 83].forEach((k, j) => pluck(hz(k + 12), n + j * .07, 1.5, .16)); }
  };
  return box;
}

/* Paper Theatre birthday show. Everything on the stage is drawn here, on one canvas.
   Distances are in "stage units": the stage is always at least 1000 wide and 1850 tall. */
const THEMES = {
  marigold: { label: "Marigold", curtain: "#d53a24", fold: "#a82616", light: "#ee5c3d", back: "#0f4150", back2: "#1b6470", hill: "#0b2f3c", hill2: "#134b57", gold: "#f7b32b", paper: "#fff1d6", pop: "#ff8fab", floor: "#5a2440", floor2: "#6f3150", ink: "#3b1630" },
  rani:     { label: "Rani pink", curtain: "#cf1f6b", fold: "#9c1250", light: "#ea4a8c", back: "#221f63", back2: "#3a3590", hill: "#171548", hill2: "#2b2776", gold: "#ffc145", paper: "#fff0e2", pop: "#5fd3c4", floor: "#4b1a4e", floor2: "#61286a", ink: "#2a1450" },
  peacock:  { label: "Peacock", curtain: "#0b7f82", fold: "#075b61", light: "#18a5a2", back: "#4a1942", back2: "#74285f", hill: "#35102f", hill2: "#5a2050", gold: "#f6b73c", paper: "#fdf2dc", pop: "#ff7f6a", floor: "#1f3350", floor2: "#2c4669", ink: "#1c2b45" }
};

/* An original waltz for the music box: [beat, midi note, length in beats] */
const TUNE = (() => {
  const bars = [[67,74,71],[76,0,74],[72,71,69],[74,0,0],[67,71,74],[79,0,76],[74,72,69],[67,0,0],
                [72,76,79],[78,0,74],[71,74,76],[69,0,0],[72,71,72],[74,76,71],[69,66,69],[67,0,0]];
  const bass = [55,60,57,62,55,60,62,55,60,62,64,62,57,55,62,55];
  const out = [];
  bars.forEach((b, i) => { out.push([i * 3, bass[i] - 12, 3]); out.push([i * 3 + 1, bass[i] + 4, 1], [i * 3 + 2, bass[i] + 7, 1]);
    b.forEach((n, j) => n && out.push([i * 3 + j, n + 12, 1])); });
  out.sort((a, b) => a[0] - b[0]);
  return { notes: out, beats: 48, beat: 0.36 };
})();

function BirthdayShow(canvas, cfg, env) {
  env = env || {};
  const c = canvas.getContext("2d");
  const T = THEMES[cfg.theme] || THEMES.marigold;
  const makeCanvas = env.makeCanvas || ((w, h) => { const k = document.createElement("canvas"); k.width = w; k.height = h; return k; });
  const calm = !!env.calm;
  const TAU = Math.PI * 2;
  const SHOW = '"Shrikhand", "Kalam", "Noto Sans", sans-serif', HAND = '"Kalam", "Noto Sans", sans-serif';
  const name = (cfg.name || "You").trim(), from = (cfg.from || "").trim(), age = String(cfg.age || "").trim();
  const message = (cfg.message || "").trim(), closing = (cfg.closing || "").trim();
  const photos = cfg.images || [];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  let W = 1000, H = 1850, S = 1, t = 0, act = "closed", actAt = 0, queue = [], bits = [], puffs = [], big = -1, bigK = 0, bigShown = -1;
  const sp = {};                       // springs: each prop glides to where it should hang
  const spring = (k, v, stiff, damp) => (sp[k] = { v, to: v, s: 0, stiff: stiff || 26, damp: damp || 6.4 });
  function reset() {
    t = 0; act = "closed"; actAt = 0; queue = []; bits = []; puffs = []; big = -1; bigK = 0;
    spring("curtain", 0, 7, 5); spring("sign", 0); spring("flags", 0, 30, 5.6); spring("sky", 0, 14, 5);
    spring("cake", 0, 20, 7); spring("dark", 0, 12, 7); spring("letter", 0, 22, 7); spring("tag", 1, 40, 8);
    for (let i = 0; i < 4; i++) spring("p" + i, 0, 20 + i * 2, 4.6);
    candles = [0, 1, 2, 3, 4].map(i => ({ lit: false, x: (i - 2) * 58, out: 0 }));
    note("closed");
  }
  let candles = [];
  const after = (s, f) => queue.push([t + s, f]);
  const note = a => env.onAct && env.onAct(a);
  const sound = s => env.onSound && env.onSound(s);
  const go = a => { act = a; actAt = t; note(a); };

  /* ---------- the running order ---------- */
  function open() {
    go("opening"); sp.tag.to = 0; sp.curtain.to = 1; sound("open");
    after(0.7, () => (sp.sky.to = 1)); after(1.3, () => (sp.flags.to = 1)); after(2.0, () => (sp.sign.to = 1));
    after(3.1, () => { sp.cake.to = 1; sound("rise"); }); after(4.3, () => (sp.dark.to = 1));
    candles.forEach((k, i) => after(4.5 + i * 0.16, () => { k.lit = true; sound("light"); }));
    after(5.4, () => go("candles"));
  }
  function blow(k) {
    if (!k.lit) return; k.lit = false; k.out = t; sound("puff");
    const p = wick(k); for (let i = 0; i < 6; i++) puffs.push({ x: p.x, y: p.y, vx: (rnd() - .5) * 30, vy: -70 - rnd() * 70, r: 8 + rnd() * 10, at: t + i * .05 });
    if (candles.every(q => !q.lit)) { go("party"); sp.dark.to = 0; after(0.35, () => { cannon(); sound("cheer"); }); after(1.0, cannon); after(4.6, photos.length ? memories : letter); }
  }
  function memories() {
    go("dropping"); sp.cake.to = 0; sp.flags.to = 0; sp.sign.to = 0;
    photos.forEach((_, i) => after(0.7 + i * 0.45, () => { sp["p" + i].to = 1; sound("light"); }));
    after(1.6 + photos.length * 0.45, () => go("photos"));
  }
  function letter() {
    big = -1; go("letter"); sp.cake.to = 0; sp.flags.to = 0; sp.sign.to = 0; photos.forEach((_, i) => (sp["p" + i].to = 0));
    after(0.6, () => { sp.letter.to = 1; sound("rise"); });
    after(1.4 + message.length / 26 + 1, () => { cannon(); sound("cheer"); go("end"); });
  }
  function cannon() {
    const n = calm ? 24 : 80, col = [T.gold, T.pop, T.paper, T.light, T.back2];
    for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 - side * (0.12 + rnd() * 0.55), v = 1300 + rnd() * 1000;
      bits.push({ x: W / 2 + side * Math.min(W / 2, 560), y: H - 330, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd() * TAU, vr: (rnd() - .5) * 12, w: 14 + rnd() * 20, h: 10 + rnd() * 16, c: col[(rnd() * col.length) | 0], k: rnd() * TAU, round: rnd() < .25 });
    }
  }
  function advance() {               // one press of Enter, or a tap on the stage
    if (act === "closed") open();
    else if (act === "candles") { const k = candles.find(q => q.lit); k && blow(k); }
    else if (act === "photos") letter();
    else if (act === "end") { reset(); }
  }

  /* ---------- touch ---------- */
  const cakeTop = () => H - 360 - 400 + (1 - sp.cake.v) * 700;
  const wick = k => ({ x: W / 2 + k.x, y: cakeTop() - 104 });
  function press(px, py, moving) {
    const x = px / S, y = py / S;
    if (act === "candles") { for (const k of candles) { const p = wick(k); if (Math.abs(x - p.x) < 34 && Math.abs(y - p.y - 20) < 130) blow(k); } return; }
    if (moving) return;
    if (act === "photos") {
      if (big >= 0) { big = -1; return; }
      const i = photoSpots().findIndex(q => Math.abs(x - q.x) < q.w / 2 && Math.abs(y - q.y - q.h / 2) < q.h / 2);
      if (i >= 0) { big = bigShown = i; return; }
      if (y > H - 300) letter();
      return;
    }
    advance();
  }

  /* ---------- drawing helpers ---------- */
  const cx = () => W / 2;
  function shape(path, fill, dx, dy, sh) {      // cut paper: a soft edge of shadow, then the sheet
    if (sh !== 0) { c.save(); c.translate(dx == null ? 7 : dx, dy == null ? 10 : dy); c.beginPath(); path(); c.fillStyle = `rgba(10,5,25,${sh || .26})`; c.fill(); c.restore(); }
    c.beginPath(); path(); c.fillStyle = fill; c.fill();
  }
  const rr = (x, y, w, h, r) => { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const star = (x, y, r, a, n = 5, q = .46) => { for (let i = 0; i < n * 2; i++) { const R = i % 2 ? r * q : r, b = a + i * Math.PI / n - Math.PI / 2; c[i ? "lineTo" : "moveTo"](x + Math.cos(b) * R, y + Math.sin(b) * R); } c.closePath(); };
  const line = (x1, y1, x2, y2, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  function text(s, x, y, size, font, col, align) { c.font = `${size}px ${font}`; c.textAlign = align || "center"; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(s, x, y); }
  function fit(s, max, size, font) { c.font = `${size}px ${font}`; const w = c.measureText(s).width; return w > max ? size * max / w : size; }
  let grain;
  function paperGrain() {
    if (!grain) { const g = makeCanvas(160, 160), q = g.getContext("2d"), d = q.createImageData(160, 160); for (let i = 0; i < d.data.length; i += 4) { const v = rnd() < .5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = rnd() * 17; } q.putImageData(d, 0, 0); grain = c.createPattern(g, "repeat"); }
    c.fillStyle = grain; c.fillRect(0, 0, W, H);
  }

  /* ---------- scenery ---------- */
  function backdrop() {
    c.fillStyle = T.back; c.fillRect(0, 0, W, H);
    for (let i = 4; i > 0; i--) { c.beginPath(); c.arc(cx(), H * .5, 210 * i + 60, 0, TAU); c.fillStyle = T.back2; c.globalAlpha = .2; c.fill(); }
    c.globalAlpha = 1;
    const k = sp.sky.v, fy = H - 360;
    const spots = [[-400, 640, 34], [-300, 900, 22], [-432, 1120, 26], [150, 1010, 24], [330, 1160, 20], [-160, 590, 18], [120, 850, 16], [446, 1290, 22]];
    spots.forEach(([x, y, r], i) => { const yy = mix(-120, y, clamp(k * 1.25 - i * .03, 0, 1.2)), sw = Math.sin(t * .9 + i * 1.7) * 10; line(cx() + x, 0, cx() + x + sw, yy - r, "rgba(255,241,214,.28)", 2); shape(() => star(cx() + x + sw, yy, r, sw * .02 + i), i % 3 ? T.gold : T.pop, 4, 6); });
    { const my = mix(-300, 960 + (H - 1850) * .2, k), mx = cx() + 300 + Math.sin(t * .7) * 8, r = 92; line(mx, 0, mx, my - r, "rgba(255,241,214,.35)", 3);
      shape(() => { const d = 44, q = r * .8, e = Math.acos((r * r + d * d - q * q) / (2 * r * d)), f = Math.acos((q * q + d * d - r * r) / (2 * q * d)); c.arc(mx, my, r, e, TAU - e); c.arc(mx + d, my, q, Math.PI + f, Math.PI - f, true); c.closePath(); }, T.paper);
      c.strokeStyle = T.ink; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.arc(mx - 52, my - 12, 11, .2, Math.PI - .2); c.stroke(); c.beginPath(); c.arc(mx - 38, my + 24, 13, .3, 1.9); c.stroke(); c.beginPath(); c.arc(mx - 66, my + 16, 9, 0, TAU); c.fillStyle = T.pop; c.globalAlpha = .7; c.fill(); c.globalAlpha = 1; }
    const hill = (base, amp, len, off, col) => shape(() => { c.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, base - Math.abs(Math.sin((x - cx() + off) / len)) * amp); c.lineTo(W, H); c.closePath(); }, col, 0, -8, .18);
    hill(fy + 20, 210, 250, 120, T.hill2); hill(fy + 30, 120, 170, 40, T.hill);
    cloud(cx() - 370 + Math.sin(t * .25) * 24, mix(-200, 800, k), 1); cloud(cx() + 250 + Math.sin(t * .2 + 2) * 30, mix(-260, 1210, k), .75);
  }
  function cloud(x, y, s) { line(x - 40 * s, 0, x - 40 * s, y, "rgba(255,241,214,.2)", 2); line(x + 60 * s, 0, x + 60 * s, y, "rgba(255,241,214,.2)", 2); shape(() => { c.moveTo(x - 110 * s, y + 40 * s); c.arc(x - 70 * s, y + 8 * s, 40 * s, Math.PI * .7, Math.PI * 1.6); c.arc(x - 8 * s, y - 20 * s, 52 * s, Math.PI * 1.1, Math.PI * 1.9); c.arc(x + 66 * s, y + 6 * s, 40 * s, Math.PI * 1.4, Math.PI * .4); c.lineTo(x - 80 * s, y + 46 * s); c.closePath(); }, T.paper); }
  function floor() {
    const y = H - 360;
    shape(() => { c.rect(0, y, W, 370); }, T.floor, 0, -10, .3);
    for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(cx() + i * 90, y); c.lineTo(cx() + i * 160, H); c.lineTo(cx() + i * 160 + 80, H); c.lineTo(cx() + i * 90 + 45, y); c.fillStyle = T.floor2; c.fill(); }
    c.beginPath(); c.ellipse(cx(), y + 58, 390, 44, 0, 0, TAU); c.fillStyle = "rgba(255,226,160,.22)"; c.fill();
  }
  function footlights() {
    const y = H - 176, n = Math.ceil(W / 125), glow = act === "closed" ? .55 + .15 * Math.sin(t * 3) : .8;
    shape(() => { c.rect(0, y + 30, W, 200); }, T.ink, 0, -8, .3);
    shape(() => { c.rect(0, y + 30, W, 14); }, T.gold, 0, 0, 0);
    for (let i = 0; i <= n; i++) { const x = cx() + (i - n / 2) * 125; const g = c.createRadialGradient(x, y + 16, 4, x, y + 16, 120); g.addColorStop(0, `rgba(255,222,140,${glow * .55})`); g.addColorStop(1, "rgba(255,222,140,0)"); c.fillStyle = g; c.fillRect(x - 120, y - 104, 240, 134);
      shape(() => { c.moveTo(x - 40, y + 34); for (let j = 0; j <= 6; j++) { const a = Math.PI + j * Math.PI / 6; c.arc(x + Math.cos(a) * 34, y + 34 + Math.sin(a) * 34, 9, a - 1.5, a + 1.5); } c.closePath(); }, T.gold, 0, -4, .2); }
  }

  /* ---------- curtains and the front of the theatre ---------- */
  function curtains() {
    const k = clamp(sp.curtain.v, 0, 1.06), half = Math.min(W / 2, 760), pillar = Math.max(0, W / 2 - 760);
    for (const side of [-1, 1]) {
      const w = mix(half + 14, Math.min(120, half * .17), k), n = 9, edge = cx() + side * half;
      c.save();
      const inner = y => edge - side * (w + Math.sin(y / H * Math.PI) * -34 * k + Math.sin(t * 2.2 + y * .004) * 7 * (1 - k * .6));
      c.beginPath(); c.moveTo(edge, 0); c.lineTo(inner(0), 0); for (let y = 0; y <= H - 150; y += 60) c.lineTo(inner(y), y); c.lineTo(edge, H - 150); c.closePath();
      c.save(); c.translate(-side * 12, 6); c.fillStyle = "rgba(10,5,25,.35)"; c.fill(); c.restore();
      c.fillStyle = T.curtain; c.fill(); c.clip();
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + .5) / n; c.beginPath(); for (let y = 0; y <= H; y += 80) { const x = mix(edge, inner(y), a) + Math.sin(y * .005 + i + t) * 3; c[y ? "lineTo" : "moveTo"](x, y); } for (let y = H; y >= 0; y -= 80) c.lineTo(mix(edge, inner(y), b), y); c.closePath(); c.fillStyle = T.fold; c.globalAlpha = .75; c.fill(); c.globalAlpha = 1;
        c.beginPath(); for (let y = 0; y <= H; y += 80) c[y ? "lineTo" : "moveTo"](mix(edge, inner(y), (i + .78) / n), y); c.strokeStyle = T.light; c.lineWidth = Math.max(3, w / n * .16); c.stroke(); }
      c.restore();
      c.beginPath(); for (let y = 0; y <= H - 150; y += 60) c[y ? "lineTo" : "moveTo"](inner(y) + side * 9, y); c.strokeStyle = T.gold; c.lineWidth = 14; c.stroke();
      if (pillar) { const x0 = side < 0 ? 0 : cx() + half; shape(() => c.rect(x0, 0, pillar, H), T.ink, -side * 10, 0, .35); for (let y = 330; y < H - 220; y += 190) for (let x = 95; x < pillar - 30; x += 190) shape(() => star(side < 0 ? pillar - x : x0 + x, y + ((x / 190 | 0) % 2) * 95, 26, 0, 8, .5), T.floor2, 0, 0, 0); shape(() => c.rect(side < 0 ? pillar - 16 : x0, 0, 16, H), T.gold, 0, 0, 0); }
    }
  }
  function valance() {
    const n = Math.max(5, Math.round(W / 210) | 1), w = W / n;
    for (const [off, col, d] of [[36, T.fold, 176], [0, T.curtain, 140]]) shape(() => { c.moveTo(-10, -20); c.lineTo(-10, off + 60); for (let i = 0; i < n; i++) c.quadraticCurveTo((i + .5) * w, off + d, (i + 1) * w, off + 60); c.lineTo(W + 10, -20); c.closePath(); }, col, 0, 14, .3);
    c.strokeStyle = T.gold; c.lineWidth = 12; c.beginPath(); c.moveTo(0, 60); for (let i = 0; i < n; i++) c.quadraticCurveTo((i + .5) * w, 140, (i + 1) * w, 60); c.stroke();
    for (let i = 0; i <= n; i++) { const x = i * w; shape(() => c.arc(x, 66, 20, 0, TAU), T.gold, 0, 6); shape(() => { c.moveTo(x - 13, 82); c.lineTo(x + 13, 82); c.lineTo(x + 20 + Math.sin(t * 1.5 + i) * 4, 146); c.lineTo(x - 20 + Math.sin(t * 1.5 + i) * 4, 146); c.closePath(); }, T.gold, 0, 6); }
  }
  function bulbs(x, y, w, h, gap, r) {
    const nx = Math.round(w / gap), ny = Math.round(h / gap), pts = []; for (let i = 0; i < nx; i++) pts.push([x + i * w / nx, y]); for (let i = 0; i < ny; i++) pts.push([x + w, y + i * h / ny]); for (let i = nx; i > 0; i--) pts.push([x + i * w / nx, y + h]); for (let i = ny; i > 0; i--) pts.push([x, y + i * h / ny]);
    pts.forEach(([a, b], i) => { const on = (i + Math.floor(t * 4)) % 3 !== 0; c.beginPath(); c.arc(a, b, r, 0, TAU); c.fillStyle = on ? "#fff3b8" : T.fold; c.fill(); if (on) { c.beginPath(); c.arc(a, b, r * 2.1, 0, TAU); c.fillStyle = "rgba(255,235,150,.2)"; c.fill(); } });
  }
  function board(x, y, w, h, tilt, draw) { c.save(); c.translate(x, y); c.rotate(tilt); shape(() => rr(-w / 2, -h / 2, w, h, 26), T.gold); shape(() => rr(-w / 2 + 34, -h / 2 + 34, w - 68, h - 68, 14), T.ink, 0, 0, 0); bulbs(-w / 2 + 17, -h / 2 + 17, w - 34, h - 34, 44, 7); draw(); c.restore(); }
  function sign() {
    const y = mix(-260, 700, sp.sign.v), tilt = Math.sin(t * 1.1) * .008 + (sp.sign.s || 0) * .01, w = Math.min(780, W - 130);
    if (y < -240) return;
    line(cx() - w * .32, 0, cx() - w * .32, y - 80, T.gold, 5); line(cx() + w * .32, 0, cx() + w * .32, y - 80, T.gold, 5);
    board(cx(), y, w, 210, tilt, () => text(name, 0, 6, fit(name, w - 130, 118, SHOW), SHOW, T.gold));
  }
  function flags() {
    const k = sp.flags.v; if (k < -.2 || k < .01 && sp.flags.to === 0) return;
    const row = (word, y0, size, sag) => { const n = word.length, span = Math.min(W - 60, 800), gap = span / n; y0 = mix(-300, y0, k); c.strokeStyle = T.paper; c.lineWidth = 4; c.beginPath(); c.moveTo(cx() - span / 2 - 60, y0 - 26); c.quadraticCurveTo(cx(), y0 + sag * 2 - 6, cx() + span / 2 + 60, y0 - 26); c.stroke();
      [...word].forEach((ch, i) => { const u = (i + .5) / n, x = cx() - span / 2 + u * span, y = y0 - 14 + sag * 4 * u * (1 - u), a = Math.sin(t * 1.6 + i * .8) * .05 + (sp.flags.s || 0) * .03, col = [T.pop, T.gold, T.paper, T.light][i % 4]; c.save(); c.translate(x, y); c.rotate(a); shape(() => { c.moveTo(-size / 2, -4); c.lineTo(size / 2, -4); c.lineTo(size / 2, size * 1.05); c.lineTo(0, size * .82); c.lineTo(-size / 2, size * 1.05); c.closePath(); }, col, 5, 8); text(ch, 0, size * .43, size * .7, SHOW, T.ink); c.restore(); }); };
    row("HAPPY", 236, 112, 24); row("BIRTHDAY", 412, 92, 28);
  }

  /* ---------- cake ---------- */
  function cake() {
    if (sp.cake.v < .02 && sp.cake.to === 0) return;
    const x = cx(), base = H - 360 + 40, dy = (1 - sp.cake.v) * 700;
    c.save(); c.beginPath(); c.rect(0, 0, W, base + 34); c.clip(); c.translate(0, dy);
    shape(() => { c.moveTo(x - 330, base - 26); c.lineTo(x + 330, base - 26); c.lineTo(x + 290, base + 6); c.lineTo(x - 290, base + 6); c.closePath(); }, T.gold);
    const tier = (y, w, h, col, ice, deco) => {
      shape(() => rr(x - w / 2, y - h, w, h, 14), col, 8, 8); deco(y, w, h);
      shape(() => { c.moveTo(x - w / 2 - 12, y - h - 14); c.lineTo(x + w / 2 + 12, y - h - 14); c.lineTo(x + w / 2 + 12, y - h + 12); const n = Math.round(w / 56), g = (w + 24) / n; for (let i = 0; i < n; i++) { const a = x + w / 2 + 12 - i * g, d = i % 2 ? 48 : 28; c.lineTo(a, y - h + d - 10); c.arc(a - g / 2, y - h + d - 10, g / 2, 0, Math.PI); } c.lineTo(x - w / 2 - 12, y - h - 14); c.closePath(); }, ice, 0, 9);
    };
    tier(base - 26, 570, 160, T.curtain, T.paper, (y, w) => { for (let i = 0; i < 6; i++) if (!age || Math.abs(i - 2.5) > 1) shape(() => star(x - w / 2 + 52 + i * 93, y - 46, 22, 0, 8, .52), T.gold, 3, 4); });
    tier(base - 186, 420, 140, T.back2, T.pop, (y, w, h) => { for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(x - w / 2 + 34 + i * 44, y - 30 - (i % 2) * 22, 9, 0, TAU); c.fillStyle = T.paper; c.fill(); } });
    tier(base - 326, 300, 114, T.gold, T.paper, (y, w) => { for (let i = 0; i < 8; i++) { c.fillStyle = T.light; c.fillRect(x - w / 2 + 14 + i * 37, y - 70, 13, 70); } });
    if (age) { shape(() => star(x, base - 98, 84, 0, 14, .84), T.gold); shape(() => c.arc(x, base - 98, 58, 0, TAU), T.paper, 0, 0, 0); text(age, x, base - 94, fit(age, 88, 74, SHOW), SHOW, T.ink); }
    const top = base - 454;
    candles.forEach((k, i) => { const X = x + k.x; shape(() => rr(X - 10, top - 78, 20, 80, 5), i % 2 ? T.pop : T.light, 4, 3); c.fillStyle = T.paper; for (let j = 0; j < 3; j++) { c.beginPath(); c.moveTo(X - 10, top - 58 + j * 24); c.lineTo(X + 10, top - 68 + j * 24); c.lineTo(X + 10, top - 60 + j * 24); c.lineTo(X - 10, top - 50 + j * 24); c.fill(); } line(X, top - 78, X, top - 90, T.ink, 4); if (k.lit) flame(X, top - 90, i); });
    c.restore();
  }
  function flame(x, y, i) {
    const f = 1 + Math.sin(t * 13 + i * 2) * .09 + Math.sin(t * 21 + i) * .06, b = Math.sin(t * 6 + i * 1.3) * 5;
    const g = c.createRadialGradient(x, y - 22, 4, x, y - 22, 110); g.addColorStop(0, "rgba(255,214,120,.55)"); g.addColorStop(1, "rgba(255,190,90,0)"); c.fillStyle = g; c.fillRect(x - 110, y - 132, 220, 220);
    for (const [s, col] of [[1, "#ff7a2f"], [.68, "#ffc23d"], [.36, "#fff6cf"]]) { const h = 58 * s * f, w = 18 * s; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - w * 1.5, y - h * .25, x - w * .7 + b, y - h * .7, x + b, y - h); c.bezierCurveTo(x + w * .9 + b, y - h * .6, x + w * 1.5, y - h * .25, x, y); c.fillStyle = col; c.fill(); }
  }
  function darkness() {
    const k = clamp(sp.dark.v, 0, 1); if (k < .01) return;
    const lit = candles.filter(q => q.lit).length / 5, g = c.createRadialGradient(cx(), H - 830, 60, cx(), H - 830, 900);
    g.addColorStop(0, `rgba(12,6,30,${.05 * k + (1 - lit) * .3 * k})`); g.addColorStop(.45, `rgba(12,6,30,${.38 * k})`); g.addColorStop(1, `rgba(12,6,30,${.72 * k})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function beams() {
    const k = clamp(sp.sky.v, 0, 1) * (1 - clamp(sp.dark.v, 0, 1)); if (k < .02) return;
    for (const s of [-1, 1]) { const tx = cx() + Math.sin(t * .5 + s) * 60, x0 = cx() + s * 430; const g = c.createLinearGradient(x0, 100, tx, H - 330); g.addColorStop(0, `rgba(255,236,180,${.22 * k})`); g.addColorStop(1, `rgba(255,236,180,${.03 * k})`); c.beginPath(); c.moveTo(x0 - 20, 90); c.lineTo(x0 + 20, 90); c.lineTo(tx + 330, H - 300); c.lineTo(tx - 330, H - 300); c.closePath(); c.fillStyle = g; c.fill(); }
  }

  /* ---------- photographs ---------- */
  function photoSpots() {
    const n = photos.length, room = H - 360 - 230, w = n === 1 ? 640 : n === 2 ? 520 : 410, h = w * 1.17;
    const at = { 1: [[0, .5]], 2: [[-150, .27], [150, .75]], 3: [[-215, .25], [215, .33], [0, .79]], 4: [[-218, .25], [218, .31], [-206, .76], [226, .8]] }[n] || [];
    return at.map(([x, v], i) => ({ x: cx() + x, y: 236 + room * v - h / 2 + (i % 2 ? 6 : 0), w, h, a: [-.035, .04, .03, -.03][i] }));
  }
  function snap(i, w, h) {
    shape(() => rr(-w / 2, 0, w, h, 8), T.paper, 10, 14, .32);
    const m = w * .055, q = w - m * 2, im = photos[i], iw = im.width, ih = im.height, s = Math.min(iw, ih);
    c.drawImage(im, (iw - s) / 2, (ih - s) * .35, s, s, -w / 2 + m, m, q, q);
    shape(() => star(0, h - (h - q - m) / 2, w * .042, 0, 5), [T.light, T.gold, T.back2, T.pop][i], 0, 0, 0);
  }
  function snaps() {
    const out = photoSpots().map((q, i) => ({ q, i, s: sp["p" + i] })).filter(o => o.s.v >= .01 || o.s.to).map(o => ({ ...o, y: mix(-o.q.h - 160, o.q.y, o.s.v), a: o.q.a + Math.sin(t * 1.2 + o.i * 1.9) * .018 + o.s.s * .02 }));
    out.forEach(({ q, y }) => { line(q.x - q.w * .3, 0, q.x - q.w * .3, y + 14, "rgba(255,241,214,.7)", 4); line(q.x + q.w * .3, 0, q.x + q.w * .3, y + 14, "rgba(255,241,214,.7)", 4); });
    out.forEach(({ q, i, y, a }) => { c.save(); c.translate(q.x, y); c.rotate(a); snap(i, q.w, q.h); for (const s of [-1, 1]) shape(() => rr(s * q.w * .3 - 11, -22, 22, 54, 5), T.gold, 3, 5); c.restore(); });
    if (bigK > .01 && bigShown >= 0) { c.fillStyle = `rgba(12,6,30,${.7 * bigK})`; c.fillRect(0, 0, W, H); const w = Math.min(900, W - 60); c.save(); c.translate(cx(), H / 2 - w * .585 - 60); c.globalAlpha = bigK; c.scale(.8 + .2 * bigK, .8 + .2 * bigK); snap(bigShown, w, w * 1.17); c.restore(); }
  }

  /* ---------- letter ---------- */
  let laid;
  function layout(w, h) {
    const key = w + "x" + h; if (laid && laid.key === key) return laid;
    for (let size = 62; size >= 26; size -= 2) {
      c.font = `${size}px ${HAND}`; const lines = [];
      for (const para of message.split(/\n/)) { let cur = ""; for (const word of para.split(/\s+/)) { let next = cur ? cur + " " + word : word; if (c.measureText(next).width > w && cur) { lines.push(cur); next = word; } while (c.measureText(next).width > w && next.length > 1) { let n = next.length; while (n > 1 && c.measureText(next.slice(0, n)).width > w) n--; lines.push(next.slice(0, n)); next = next.slice(n); } cur = next; } lines.push(cur); }
      if (lines.length * size * 1.42 <= h || size === 26) return (laid = { key, size, lines });
    }
  }
  function letterPaper() {
    const k = sp.letter.v; if (k < .01 && !sp.letter.to) return;
    const w = Math.min(810, W - 160), top0 = 250, h = Math.min(H - 360 - top0 + 60, 1500), x = cx() - w / 2, y = mix(-h - 100, top0, k), pad = 74;
    line(x + 90, 0, x + 90, y, T.gold, 5); line(x + w - 90, 0, x + w - 90, y, T.gold, 5);
    c.save(); c.translate(cx(), y); c.rotate(Math.sin(t * .8) * .004 + sp.letter.s * .008); c.translate(-cx(), -y);
    shape(() => { c.moveTo(x, y); const z = (x1, y1, x2, y2, n) => { for (let i = 1; i <= n; i++) { const a = i / n, o = i % 2 ? 9 : 0, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy); c.lineTo(x1 + dx * a + dy / L * o, y1 + dy * a - dx / L * o); } }; z(x, y, x + w, y, 40); z(x + w, y, x + w, y + h, 60); z(x + w, y + h, x, y + h, 40); z(x, y + h, x, y, 60); c.closePath(); }, T.paper, 14, 18, .34);
    c.strokeStyle = T.curtain; c.lineWidth = 4; c.setLineDash([16, 12]); c.beginPath(); rr(x + 28, y + 28, w - 56, h - 56, 10); c.stroke(); c.setLineDash([]);
    shape(() => star(x + w - 110, y + 116, 50, .2, 12, .82), T.curtain, 4, 5); shape(() => star(x + w - 110, y + 116, 24, 0), T.gold, 0, 0, 0);
    const hi = `Dear ${name},`; text(hi, x + pad, y + 118, fit(hi, w - pad * 2 - 110, 72, SHOW), SHOW, T.curtain, "left");
    const L = layout(w - pad * 2, h - 200 - (from ? 230 : 90)); let left = Math.max(0, (t - actAt - 1.4) * 26); if (act === "end") left = 1e9;
    L.lines.forEach((s, i) => { const chars = [...s]; if (left > 0) text(left >= chars.length ? s : chars.slice(0, left | 0).join(""), x + pad, y + 226 + i * L.size * 1.42, L.size, HAND, T.ink, "left"); left -= chars.length; });
    if (from && left > 0) { const yy = Math.min(y + h - 100, y + 226 + L.lines.length * L.size * 1.42 + 140); text(closing, x + w - pad, yy - 64, 46, HAND, T.ink, "right"); text(from, x + w - pad, yy, fit(from, w - pad * 2, 70, SHOW), SHOW, T.curtain, "right"); }
    c.restore();
  }

  /* ---------- the card on the closed curtain, and the prompts ---------- */
  function doorSign() {
    const k = sp.tag.v; if (k < .02 && !sp.tag.to) return;
    const w = Math.min(780, W - 150), y = mix(-420, H * .42, k), a = Math.sin(t * 1.3) * .014;
    line(cx() - 230, 0, cx() - 230, y - 200, T.gold, 5); line(cx() + 230, 0, cx() + 230, y - 200, T.gold, 5);
    board(cx(), y, w, 470, a, () => { text("Tonight, one show only for", 0, -122, fit("Tonight, one show only for", w - 130, 52, HAND), HAND, T.paper); text(name, 0, 4, fit(name, w - 130, 150, SHOW), SHOW, T.gold); shape(() => star(-90, 128, 20, t * .4), T.pop, 0, 0, 0); shape(() => star(0, 128, 28, -t * .4), T.paper, 0, 0, 0); shape(() => star(90, 128, 20, t * .4), T.pop, 0, 0, 0); });
  }
  const PROMPT = { closed: "Tap to open the curtain", candles: "Make a wish, then swipe the candles out", photos: "Tap a photo, or tap here for your letter", end: "Tap to watch it again" };
  function prompt() {
    const s = PROMPT[act]; if (!s) return; const a = clamp((t - actAt - .3) * 3, 0, 1), y = H - 82, size = fit(s, Math.min(W, 1000) - 150, 50, HAND);
    c.globalAlpha = a; c.font = `${size}px ${HAND}`; const w = c.measureText(s).width + 80, z = 1 + Math.sin(t * 3.4) * .015; c.save(); c.translate(cx(), y); c.scale(z, z); shape(() => rr(-w / 2, -44, w, 88, 44), T.paper, 0, 8, .4); text(s, 0, 4, size, HAND, T.ink); c.restore(); c.globalAlpha = 1;
  }

  /* ---------- clock ---------- */
  function step(dt) {
    t += dt; const due = queue.filter(q => q[0] <= t); queue = queue.filter(q => q[0] > t); due.forEach(q => q[1]());
    for (const k in sp) { const s = sp[k]; const damp = calm ? 2 * Math.sqrt(s.stiff) : s.damp; s.s += ((s.to - s.v) * s.stiff - s.s * damp) * dt; s.v += s.s * dt; }
    bigK += ((big >= 0 ? 1 : 0) - bigK) * Math.min(1, dt * 9);
    bits = bits.filter(b => { b.vy += 900 * dt; b.vx *= 1 - 1.5 * dt; b.vy *= 1 - (b.vy > 0 ? 2.6 : 1.1) * dt; b.x += (b.vx + Math.sin(t * 3 + b.k) * 60) * dt; b.y += b.vy * dt; b.r += b.vr * dt; return b.y < H + 60; });
    puffs = puffs.filter(p => { if (t < p.at) return true; p.x += p.vx * dt + Math.sin(t * 5 + p.r) * .6; p.y += p.vy * dt; p.r += 16 * dt; return t - p.at < 1.5; });
  }
  function draw() {
    c.setTransform(S, 0, 0, S, 0, 0); c.lineCap = "round"; c.lineJoin = "round";
    if (sp.curtain.v > .001) { backdrop(); floor(); beams(); sign(); flags(); cake(); darkness(); snaps(); letterPaper(); }
    puffs.forEach(p => { if (t < p.at) return; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fillStyle = `rgba(255,248,235,${.34 * (1 - (t - p.at) / 1.5)})`; c.fill(); });
    curtains(); valance(); doorSign(); footlights();
    bits.forEach(b => { c.save(); c.translate(b.x, b.y); c.rotate(b.r); c.scale(1, Math.cos(t * 7 + b.k)); c.fillStyle = b.c; if (b.round) { c.beginPath(); c.arc(0, 0, b.w * .5, 0, TAU); c.fill(); } else c.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); c.restore(); });
    paperGrain(); prompt();
  }
  function resize(w, h, dpr) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); S = Math.min(canvas.width / 1000, canvas.height / 1850); W = canvas.width / S; H = canvas.height / S; laid = grain = null; }
  function jump(to) {                 // used by the maker's preview buttons
    const s = env.onSound; env.onSound = null; reset();
    for (let i = 0; i < 6000 && act !== to; i++) { if (act === "closed") open(); if (act === "candles") candles.forEach(blow); if (act === "photos") letter(); step(1 / 60); }
    for (let i = 0; i < 90; i++) step(1 / 60); env.onSound = s;
  }
  reset();
  return { jump, step, draw, resize, press, advance, reset, blowAll: () => candles.forEach(blow), wicks: () => candles.map(wick).map(p => ({ x: p.x * S, y: p.y * S })), get act() { return act; } };
}

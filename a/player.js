/* Runs the show on a page: sizes the canvas, listens for touch and keys, plays the music box. */
(async () => {
  const $ = id => document.getElementById(id), canvas = $("stage"), say = $("say");
  const cfg = JSON.parse($("card").textContent);
  document.title = "For " + (cfg.name || "you");
  const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  cfg.images = (await Promise.all((cfg.photos || []).map(load))).filter(Boolean);
  try { await Promise.all([document.fonts.load('40px "Shrikhand"', cfg.name), document.fonts.load('40px "Kalam"', "a")]); } catch (e) {}
  const music = MusicBox(), words = {
    closed: "The curtain is closed. Press Enter to open it.", candles: "Happy birthday " + cfg.name + ". Press Enter to blow out each candle.",
    photos: "Your photos are on the stage. Press Enter for your letter.", letter: "Dear " + cfg.name + ", " + cfg.message + " " + (cfg.from ? (cfg.closing || "") + " " + cfg.from : ""), end: "The end. Press Enter to watch it again." };
  const show = BirthdayShow(canvas, cfg, { calm: matchMedia("(prefers-reduced-motion: reduce)").matches, onSound: music.effect, onAct: a => { if (words[a]) say.textContent = words[a]; } });
  let dpr = Math.min(2, devicePixelRatio || 1), last = 0, slow = 0, down = false;
  const size = () => show.resize(innerWidth, innerHeight, dpr);
  addEventListener("resize", size); size();
  const at = (e, m) => { const b = canvas.getBoundingClientRect(); show.press((e.clientX - b.left) * dpr, (e.clientY - b.top) * dpr, m); };
  canvas.addEventListener("pointerdown", e => { down = true; music.start(); at(e, false); });
  canvas.addEventListener("pointermove", e => { if (down) at(e, true); });
  for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => (down = false));
  canvas.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); music.start(); show.advance(); } });
  $("sound").addEventListener("click", () => { const on = music.toggle(); $("sound").setAttribute("aria-pressed", on); $("sound").classList.toggle("off", !on); });
  document.addEventListener("visibilitychange", () => music.pause(document.hidden));
  requestAnimationFrame(function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (dt > .034 && dpr > 1 && ++slow > 50) { dpr = Math.max(1, dpr - .5); slow = 0; size(); }   // keep older phones smooth
    show.step(dt); show.draw(); requestAnimationFrame(tick);
  });
})();

/* The whole card travels inside the link, after the #. Nothing is sent to or stored on a server. */
const CARD_KEYS = ["name", "age", "message", "closing", "from", "theme"];
function cardToHash(card, paid) {
  const bytes = new TextEncoder().encode(CARD_KEYS.map(k => String(card[k] || "").replace(/\u0001/g, "")).join("\u0001"));
  let s = ""; for (const b of bytes) s += String.fromCharCode(b);
  return (paid ? "b" : "a") + btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function hashToCard(hash) {
  const h = hash.replace(/^#/, "").split("&")[0]; if (!/^[ab][\w-]+$/.test(h)) return null;
  try {
    const raw = atob(h.slice(1).replace(/-/g, "+").replace(/_/g, "/")), v = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(raw, c => c.charCodeAt(0))).split("\u0001");
    const max = [28, 3, 700, 36, 30, 10], card = Object.fromEntries(CARD_KEYS.map((k, i) => [k, (v[i] || "").slice(0, max[i])]));
    if (!card.name) return null; if (!["marigold", "rani", "peacock"].includes(card.theme)) card.theme = "marigold";
    return Object.assign(card, { free: h[0] === "a", photos: [] });
  } catch (e) { return null; }
}

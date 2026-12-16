export function readConfig() {
  const q = new URLSearchParams(location.search);
  const keep = (name, value) => {
    try {
      if (value) localStorage.setItem(name, value);
      return localStorage.getItem(name);
    } catch {
      return value || null;
    }
  };
  const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const random = (n) =>
    Array.from(
      crypto.getRandomValues(new Uint8Array(n)),
      (b) => LETTERS[b % 32],
    ).join("");

  const relay = (
    q.get("relay") ||
    import.meta.env.PUBLIC_RELAY_URL ||
    "http://localhost:8787"
  ).replace(/\/$/, "");
  const relayKey = q.get("relay_key") || import.meta.env.PUBLIC_RELAY_KEY || "";
  if (q.has("relay_key")) {
    q.delete("relay_key");
    history.replaceState(null, "", location.pathname + (q.size ? "?" + q : ""));
  }
  if (q.has("newroom"))
    try {
      localStorage.removeItem("room");
      localStorage.removeItem("key");
    } catch {}
  const room = (keep("room", q.get("room")) || keep("room", random(6)))
    .replace(/[^A-Z0-9]/gi, "")
    .slice(0, 12)
    .toUpperCase();
  const key = keep("key") || keep("key", random(20));
  return {
    q,
    relay,
    relayKey,
    room,
    key,
    demo: q.has("demo"),
    fake: q.has("fake") ? q.get("fake") || true : false,
  };
}

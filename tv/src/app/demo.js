export function runDemo(phones) {
  let n = 0;
  setInterval(() => {
    const id = "demo" + ++n;
    phones.hello(id);
    const walk = setInterval(() => {
      const p = phones.people.get(id);
      if (!p || p.mode === "wait") return;
      phones.progress(id, Math.min(19, Math.round(p.target * 19) + 2), 20);
      if (p.target >= 1) {
        p.mark = n % 3 ? "never" : "asked";
        clearInterval(walk);
      }
    }, 2200);
  }, 9000);
  setTimeout(() => phones.hello("demo0"), 1500);
}

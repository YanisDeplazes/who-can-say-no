const STOP = Symbol("stopped");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function timeline(id, play, reset = () => {}) {
  const section = document.getElementById("s-" + id);
  let run = 0;
  const start = () => {
    const mine = ++run;
    reset();
    const wait = (ms) =>
      new Promise((done, stop) =>
        setTimeout(() => (mine === run ? done() : stop(STOP)), still ? 0 : ms),
      );
    play(wait).catch((error) => {
      if (error !== STOP) console.error(error);
    });
  };
  section?.addEventListener("enter", start);
  section?.addEventListener("leave", () => {
    run++;
    reset();
  });
  return { replay: start };
}

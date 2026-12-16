import { Take } from "./take.js";
import { T } from "./stage.js";

const GREY = [T.tagLight, T.tagDark];

export function createPhones({ scene, camera, send, faces, demo, fake }) {
  const people = new Map();
  const queue = [];
  let count = 0;
  let lineOpenedAt = 0;

  const tell = (p) =>
    send({
      t: "view",
      to: p.id,
      view: { round: 1 },
      you: { n: p.n, round: 1, seen: !!p.seen },
    });

  function hello(id) {
    const known = people.get(id);
    if (known) {
      if (known.mode !== "wait") tell(known);
      return;
    }
    const early = Date.now() - lineOpenedAt < 1200 && !demo;
    const n = String(++count);
    const photo = camera.live || fake;
    const live = early || !photo || queue.length >= 4;
    const p = scene.addPerson({ id, n, c: GREY }, { live });
    people.set(id, p);
    if (live) tell(p);
    else queue.push(p);
  }

  function progress(id, i, of) {
    const p = people.get(id);
    if (!p || of < 2) return;
    p.target = Math.max(0, Math.min(1, i / (of - 1)));
    p.at = i;
    p.of = of;
  }

  function tap(id, key, action) {
    const p = people.get(id);
    if (!p) return;
    if (key === "final") return vote(p, action === "yes");
    if (key === "asked") p.mark = action === "never" ? "never" : "asked";
    scene.answer(p, key, action);
  }

  function vote(p, yes) {
    const i = queue.indexOf(p);
    if (i >= 0) queue.splice(i, 1);
    if (scene.st.take?.person === p) scene.st.take = null;
    scene.vote(p, yes);
  }

  function startTake(p) {
    scene.st.take = new Take(p, {
      flash() {
        faces()?.claim(p.id);
        scene.st.flash = 1;
        tell(p);
      },
      grab: () => camera.grab(faces()?.biggest()),
      done: (tile) => scene.release(p, tile),
    });
  }

  function linked(id) {
    const p = people.get(id);
    if (!p) return;
    scene.st.startle = 1;
    if (p.mode !== "wait") {
      p.seen = true;
      tell(p);
    }
  }

  setInterval(() => {
    const f = faces();
    if (!f) return;
    for (const p of people.values()) {
      const track = f.trackOf(p.id);
      if (!track || p.mode === "wait") continue;
      const now = f.visible(track);
      if (now !== !!p.seen) {
        p.seen = now;
        tell(p);
      }
    }
  }, 700);

  return {
    people,
    queue,
    hello,
    progress,
    tap,
    linked,
    lineOpened: () => (lineOpenedAt = Date.now()),
    next() {
      if (!scene.st.take && queue.length) startTake(queue.shift());
    },
  };
}

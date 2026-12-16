import { STAY } from "../../settings.js";
import { VOICES } from "../../text.js";
import { cells, order } from "./layout.js";

export function createPeople(st, remake) {
  const home = (p) => cells[order[p.slot]];
  const slotFor = () => {
    const used = new Set(st.people.map((p) => p.slot));
    for (let i = 0; i < cells.length; i++) if (!used.has(i)) return i;
    return -1;
  };
  const drop = (p) => {
    p.gone = true;
    p.face = null;
    st.people.splice(st.people.indexOf(p), 1);
  };
  const makeRoom = () => {
    const live = st.people.filter((p) => p.mode === "live");
    const gives = live.find((p) => !p.no && !p.yes) || live[0];
    if (!gives) return -1;
    const slot = gives.slot;
    drop(gives);
    return slot;
  };

  return {
    home,

    add(person, { live }) {
      let slot = slotFor();
      if (slot < 0) slot = makeRoom();
      if (slot < 0) slot = 0;
      const p = {
        mark: "",
        say: "",
        sayAt: -99,
        t: 0,
        target: 0,
        fly: 0,
        pop: 1,
        flare: 0,
        age: 0,
        leave: 0,
        fading: false,
        gone: false,
        face: null,
        at: 0,
        of: 0,
        ...person,
        slot,
        mode: live ? "live" : "wait",
      };
      st.people.push(p);
      remake();
      return p;
    },

    release(p, tile) {
      if (p.gone) return;
      if (tile) p.face = tile;
      p.mode = "fly";
      p.fly = 0;
      remake();
    },

    answer(p, key, action) {
      const words = VOICES[key]?.[action];
      if (!words || p.mode === "wait" || p.gone) return;
      p.say = words;
      p.sayAt = performance.now() / 1000;
    },

    vote(p, yes) {
      if (p.gone) {
        let slot = slotFor();
        if (slot < 0) slot = makeRoom();
        p.slot = Math.max(0, slot);
        p.gone = false;
        p.pop = 0;
        st.people.push(p);
      }
      p.yes = yes;
      p.no = !yes;
      p.face = null;
      p.say = "";
      p.mark = "";
      p.flare = 1;
      p.age = 0;
      p.leave = 0;
      p.fading = false;
      p.mode = "live";
      remake();
    },

    update(dt) {
      const leaving = [];
      for (const p of st.people) {
        p.pop = Math.min(1, p.pop + dt * 3);
        p.flare = Math.max(0, p.flare - dt * 1.2);
        p.t += (p.target - p.t) * Math.min(1, dt * 1.4);
        if (p.mode === "fly") {
          p.fly += dt / 1.3;
          if (p.fly >= 1) {
            p.mode = "live";
            p.pop = 0;
            p.age = 0;
          }
        } else if (p.mode === "live") {
          p.age += dt;
          const stay = p.no || p.yes ? STAY.noSeconds : STAY.tagSeconds;
          if (stay > 0 && p.age > stay) {
            if (!p.fading) {
              p.fading = true;
              remake();
            }
            p.leave = Math.min(1, p.leave + dt / 2);
            if (p.leave >= 1) leaving.push(p);
          }
        }
      }
      for (const p of leaving) drop(p);
    },
  };
}

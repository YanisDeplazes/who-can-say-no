import { state, emit } from "./state.js";
import { showNumber } from "./view.js";

const SHOW = 0.2;
const HIDE = 0.05;

export function mountStory() {
  const story = document.getElementById("story");
  const bar = document.getElementById("bar");
  document.body.classList.add("js");
  story.hidden = false;
  bar.hidden = false;
  emit("mount");
  showNumber();
  scrollTo(0, 0);

  const sections = [...story.querySelectorAll(":scope > .sec")];
  const count = bar.querySelector(".count");
  const line = bar.querySelector(".line");
  let last = "";

  const at = (section) => {
    const i = sections.indexOf(section);
    const id = section.id.replace(/^s-/, "");
    const colour = ["dark", "cream", "red"].find((c) =>
      section.classList.contains(c),
    );
    bar.className = "bar " + colour;
    count.textContent = `${i + 1} / ${sections.length}`;
    line.style.width = `${((i + 1) / sections.length) * 100}%`;
    if (id !== last)
      state.link?.send({ t: "progress", at: id, i, of: sections.length });
    last = id;
  };

  const reveal = new IntersectionObserver(
    (entries) => {
      for (const { target, intersectionRect, rootBounds } of entries) {
        const height = Math.min(
          target.getBoundingClientRect().height,
          rootBounds?.height || innerHeight,
        );
        const shown = intersectionRect.height / Math.max(1, height);
        const on = target.classList.contains("in");
        if (!on && shown >= SHOW) {
          target.classList.add("in");
          target.dispatchEvent(new Event("enter"));
        } else if (on && shown <= HIDE) {
          target.classList.remove("in");
          target.dispatchEvent(new Event("leave"));
        }
      }
    },
    { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
  );

  const middle = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries)
        if (isIntersecting) at(target);
    },
    { rootMargin: "-50% 0px -50% 0px" },
  );
  for (const section of sections) {
    reveal.observe(section);
    middle.observe(section);
  }
  at(sections[0]);
}

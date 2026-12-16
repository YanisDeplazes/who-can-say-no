import { timeline } from "../timeline.js";

const days = [...document.querySelectorAll("#s-keep .days i")];
const note = document.querySelector("#s-keep [data-pattern]");
const lit = Number(document.querySelector("#s-keep .days").dataset.lit);
const say = (n) => (note.textContent = note.dataset.pattern.replace("#", n));

timeline(
  "keep",
  async (wait) => {
    await wait(250);
    for (let i = 0; i < lit; i++) {
      days[i].classList.add("on");
      say(i + 1);
      await wait(130);
    }
    await wait(350);
    days[lit - 1].classList.add("hold");
    note.textContent = note.dataset.final;
  },
  () => {
    for (const day of days) day.classList.remove("on", "hold");
    say(0);
  },
);

import { timeline } from "../timeline.js";

const sec = document.getElementById("s-search");
const find = sec.querySelector(".find");
const typed = sec.querySelector(".typed");
const result = sec.querySelector(".result");

timeline(
  "search",
  async (wait) => {
    const query = typed.dataset.text;
    const first = query.indexOf(",");
    let text = "";
    await wait(300);
    for (const [i, ch] of [...query].entries()) {
      text += ch;
      typed.textContent = text;
      if (i === first - 1) find.classList.add("both");
      await wait(70);
    }
    await wait(600);
    find.classList.remove("both");
    find.classList.add("one");
    result.textContent = result.dataset.result;
  },
  () => {
    find.classList.remove("both", "one");
    typed.textContent = "";
    result.textContent = "";
  },
);

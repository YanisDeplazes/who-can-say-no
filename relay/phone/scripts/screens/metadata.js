import { on, state } from "../state.js";

on("mount", () => {
  for (const value of document.querySelectorAll("#s-took [data-key]")) {
    const text = state.mine.device?.[value.dataset.key];
    if (text == null || text === "") continue;
    value.textContent = String(text);
    value.hidden = false;
    value.previousElementSibling.hidden = false;
  }
});

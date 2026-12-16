import { state } from "./state.js";

export const showNumber = () => {
  for (const node of document.querySelectorAll("[data-number]"))
    node.textContent = state.you?.n ?? "";
};

export const showOnScreen = (seen) => {
  const node = document.querySelector("[data-onscreen]");
  if (node) node.hidden = !seen;
};

export const showSeen = () => {
  const node = document.querySelector("#gate .seen");
  if (node) node.hidden = false;
};

export const showNoPicture = () => {
  for (const node of document.querySelectorAll("[data-nopic]"))
    node.hidden = Boolean(state.mine.img || state.you?.seen);
};

export const showDenied = () => {
  for (const node of document.querySelectorAll("[data-denied]"))
    node.hidden = !(
      state.you?.seen && node.dataset.denied === state.mine.state
    );
  showNoPicture();
};

import { connect } from "./link.js";
import { selfie } from "./selfie.js";
import { device } from "./device.js";
import { state } from "./state.js";
import { mountStory } from "./story.js";
import { showNumber, showOnScreen, showSeen, showDenied } from "./view.js";

const gate = document.getElementById("gate");

const gateShows = (which) => {
  for (const part of gate.querySelectorAll("[data-show]"))
    part.hidden = part.dataset.show !== which;
};

let joining = false;

async function start() {
  if (joining) return;
  joining = true;
  gateShows("waiting");
  try {
    await navigator.wakeLock?.request("screen");
  } catch {}
  const photo = await selfie();
  const info = await device();
  state.mine = { ...photo, device: info };
  state.link?.send({ t: "join", camera: photo.state });
  gate.remove();
  mountStory();
  keepPlaceInDev();
}

// DEV ONLY (removed from the deployed site): every time you save a file the page reloads and the story starts again at the
// first screen. This remembers that you had joined and how far you had scrolled, so a reload brings you back to the same place.
const placeKey = "devPlace";
const savedPlace = () => {
  try {
    return JSON.parse(sessionStorage.getItem(placeKey));
  } catch {
    return null;
  }
};
function keepPlaceInDev() {
  if (!import.meta.env.DEV) return;
  const place = savedPlace();
  const save = () => {
    try {
      sessionStorage.setItem(placeKey, JSON.stringify({ y: scrollY }));
    } catch {}
  };
  if (place) {
    const back = () => scrollTo({ top: place.y, behavior: "instant" });
    back();
    document.fonts.ready.then(() => setTimeout(back, 300));
  }
  save();
  addEventListener("scroll", save, { passive: true });
}

export function openGate() {
  gate.querySelector("[data-join]").addEventListener("click", start);
  gateShows(!state.room && !state.solo ? "noroom" : "start");
  if (import.meta.env.DEV && savedPlace()) start();

  if (state.room && !state.solo) {
    state.link = connect({
      room: state.room,
      id: state.id,
      onMessage(message) {
        if (message.t === "view" && message.you) {
          state.you = message.you;
          showNumber();
          showSeen();
          showOnScreen(message.you.seen);
          showDenied();
        }
      },
      onStatus: () => {},
    });
  }
}

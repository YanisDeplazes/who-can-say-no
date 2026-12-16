import { on, state } from "../state.js";
import { timeline } from "../timeline.js";

const sec = document.getElementById("s-data");
const canvas = sec.querySelector("canvas");
const steps = [...sec.querySelectorAll(".steps li")];
const info = sec.querySelector("[data-info]");
const num = sec.querySelector(".datarow .num");
const hex = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
const INK = "#15130f";
const PAPER = "#f3edda";

on("mount", () => {
  if (!state.mine.img) {
    for (const part of [
      canvas,
      sec.querySelector(".steps"),
      sec.querySelector("[data-hint]"),
    ])
      part.hidden = true;
    sec.querySelector("[data-nopicture]").hidden = false;
    return;
  }

  const g = canvas.getContext("2d", { willReadFrequently: true });
  const small = document.createElement("canvas");
  const s = small.getContext("2d", { willReadFrequently: true });
  const img = new Image();
  const ready = new Promise((done) => {
    img.onload = done;
    img.onerror = done;
  });
  img.src = state.mine.img;

  const cells = (n) => {
    small.width = small.height = n;
    s.drawImage(img, 0, 0, n, n);
    g.imageSmoothingEnabled = false;
    g.drawImage(small, 0, 0, n, n, 0, 0, 360, 360);
  };
  const colours = () => {
    small.width = 1;
    small.height = 2;
    s.drawImage(img, 0, 0, 1, 2);
    return [0, 1].map((y) => [...s.getImageData(0, y, 1, 1).data].slice(0, 3));
  };
  const set = (i) =>
    steps.forEach((li, k) => li.classList.toggle("on", k === i));

  const show = timeline(
    "data",
    async (wait) => {
      await ready;
      await wait(0);
      const [top, bottom] = colours();
      g.imageSmoothingEnabled = true;
      g.drawImage(img, 0, 0, 360, 360);
      set(0);
      await wait(1500);
      for (const n of [48, 24, 12, 6]) {
        set(1);
        cells(n);
        await wait(650);
      }
      set(2);
      g.fillStyle = hex(top);
      g.fillRect(0, 0, 360, 180);
      g.fillStyle = hex(bottom);
      g.fillRect(0, 180, 360, 180);
      await wait(1200);
      set(3);
      canvas.classList.add("done");
      if (num.textContent) {
        g.font = '400 150px "Anton", Impact, sans-serif';
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.lineWidth = 12;
        g.strokeStyle = INK;
        g.strokeText(num.textContent, 180, 190);
        g.fillStyle = PAPER;
        g.fillText(num.textContent, 180, 190);
      }
      info.textContent = ` · ${hex(top)} ${hex(bottom)} · ${new Date().toLocaleTimeString("en-GB")}`;
    },
    () => {
      canvas.classList.remove("done");
      info.textContent = "";
      set(-1);
      if (img.complete && img.naturalWidth) {
        g.imageSmoothingEnabled = true;
        g.drawImage(img, 0, 0, 360, 360);
      }
    },
  );
  canvas.addEventListener("click", show.replay);
});

import { T, mixHex } from "../stage.js";

const hash = (a, b) => {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export { hash };

const tone = (col, row) => {
  const cluster =
    0.5 +
    0.5 *
      Math.sin(col * 0.9 + Math.sin(row * 0.7) * 2.2) *
      Math.cos(row * 0.55 + col * 0.25);
  return T.fade + (0.93 - T.fade) * (0.6 * cluster + 0.4 * hash(col, row));
};
export const wordColour = (col, row) =>
  mixHex(T.ground, T.word, tone(col, row));

const grain = (colour, alpha, density) => {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 192;
  const c = cv.getContext("2d");
  const d = c.createImageData(192, 192);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));
  for (let i = 0; i < 192 * 192; i++)
    if (Math.random() < density) {
      d.data.set([r, g, b, 255 * alpha * (0.4 + 0.6 * Math.random())], i * 4);
    }
  c.putImageData(d, 0, 0);
  return cv;
};
export const EAT = grain("#000000", 0.9, 0.045);
export const DIRT = grain(mixHex(T.ground, T.word, 0.5), 0.3, 0.05);

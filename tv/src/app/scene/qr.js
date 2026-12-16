import qrcode from "qrcode-generator";
import { T } from "../stage.js";
import { QR_SIZE } from "./layout.js";
import { TYPE } from "../stage.js";

export const BUTTON_H = 140;

export function makeQr(joinUrl, k) {
  const code = qrcode(0, "M");
  code.addData(joinUrl);
  code.make();
  const n = code.getModuleCount();
  const cell = Math.max(1, Math.floor((QR_SIZE * k) / (n + 8)));
  const border = Math.max(4, Math.round(cell * 1.5));
  const size = cell * (n + 8);
  const cv = document.createElement("canvas");
  cv.width = cv.height = size + 2 * border;
  const c = cv.getContext("2d");
  c.fillStyle = T.code;
  c.fillRect(0, 0, cv.width, cv.height);
  c.fillStyle = T.plate;
  c.fillRect(border, border, size, size);
  c.fillStyle = T.code;
  for (let r = 0; r < n; r++)
    for (let col = 0; col < n; col++)
      if (code.isDark(r, col))
        c.fillRect(
          border + (col + 4) * cell,
          border + (r + 4) * cell,
          cell,
          cell,
        );
  return cv;
}

// The demo shows a button where the QR code would be. Same plate, same frame; the label is the only thing on it.
export function makeButton(label, k, hover = false, size = 1) {
  const W = QR_SIZE * size;
  const H = BUTTON_H * size;
  const border = 8 * size;
  const cv = document.createElement("canvas");
  cv.width = Math.round(W * k);
  cv.height = Math.round(H * k);
  const c = cv.getContext("2d");
  c.scale(k, k);
  c.fillStyle = T.code;
  c.fillRect(0, 0, W, H);
  c.fillStyle = hover ? T.code : T.plate;
  c.fillRect(border, border, W - 2 * border, H - 2 * border);
  c.fillStyle = hover ? T.plate : T.code;
  c.font = `${T.weight} ${64 * size}px ${T.font}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(label.toUpperCase(), W / 2, H / 2 + 4 * size);
  return cv;
}

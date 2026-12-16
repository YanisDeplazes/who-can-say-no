import { W, H } from "../stage.js";

export { W, H };

export const EYE = [960, 450];
export const IRIS = 135;
export const GAZE = [150, 40];
export const QR_SIZE = 360;
export const QR_EDGE = [60, 50];
export const CELL = [240, 135];
export const TAG = 104;
export const SLIDE = [16, 9];
export const MARGIN = 48;
export const SAY_SECONDS = 6;
export const SHADOW = { drop: 0, blur: 45, strength: 0.55 };

export const EYE_PATH = new Path2D(
  "M-430 0C-260 -190 260 -190 430 0C260 190 -260 190 -430 0Z",
);
export const LID_UP = new Path2D("M-430 0C-260 -190 260 -190 430 0");
export const LID_DOWN = new Path2D("M-430 0C-260 190 260 190 430 0");

export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (t) => t * t * (3 - 2 * t);

export const COLS = 8;
export const ROWS = 8;
const nearEye = (x, y) =>
  Math.hypot((x - EYE[0]) / 520, (y - EYE[1]) / 200) < 1;
export const cells = [];
export const cellOf = new Map();
for (let r = 1; r < ROWS - 1; r++)
  for (let c = 1; c < COLS - 1; c++) {
    const x = (c + 0.5) * CELL[0];
    const y = (r + 0.5) * CELL[1];
    if (nearEye(x, y) || (c === COLS - 2 && r >= ROWS - 3)) continue;
    cellOf.set(r * COLS + c, cells.length);
    cells.push({ x, y, c, r });
  }
export const order = cells.map((_, i) => i);
for (let i = order.length - 1, s = 5; i > 0; i--) {
  s = (s * 16807) % 2147483647;
  const j = s % (i + 1);
  [order[i], order[j]] = [order[j], order[i]];
}

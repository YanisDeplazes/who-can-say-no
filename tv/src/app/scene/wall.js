import { T, rgba } from "../stage.js";
import { WALL } from "../../text.js";
import { W, H, CELL, COLS, ROWS, cellOf, order } from "./layout.js";
import { DIRT, EAT, hash, wordColour } from "./print.js";
import { sprite } from "./sprites.js";

export function makeWall(people, { k, ex, ey }) {
  const taken = new Set(
    people
      .filter((p) => p.mode !== "wait" && !p.fading)
      .map((p) => order[p.slot]),
  );
  const c0 = Math.floor(-ex / CELL[0]);
  const c1 = Math.ceil((W + ex) / CELL[0]);
  const r0 = Math.floor(-ey / CELL[1]);
  const r1 = Math.ceil((H + ey) / CELL[1]);
  const [cv, c] = sprite(W + 2 * ex, H + 2 * ey, k);
  c.translate(ex, ey);
  c.fillStyle = c.createPattern(DIRT, "repeat");
  c.fillRect(-ex, -ey, W + 2 * ex, H + 2 * ey);
  c.font = `${T.weight} ${T.size}px ${T.font}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (let r = r0; r <= r1; r++)
    for (let col = c0; col <= c1; col++) {
      const x = (col + 0.5) * CELL[0];
      const y = (r + 0.5) * CELL[1] + T.size * T.lift;
      const onStage = r >= 0 && r < ROWS && col >= 0 && col < COLS;
      if (onStage && taken.has(cellOf.get(r * COLS + col))) continue;
      if (hash(col + 97, r + 31) < 0.38) {
        c.fillStyle = rgba(T.accent, 0.4);
        c.fillText(WALL, x + 6, y + 5);
      }
      c.fillStyle = wordColour(col, r);
      c.fillText(WALL, x, y);
    }
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = c.createPattern(EAT, "repeat");
  c.fillRect(-ex, -ey, W + 2 * ex, H + 2 * ey);
  return cv;
}

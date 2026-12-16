import { T, TYPE } from "../stage.js";
import { WALL, NO } from "../../text.js";
import { TAG, SAY_SECONDS } from "./layout.js";

const wordFont = `${T.weight} ${T.size}px ${T.font}`;
const small = (size) => `${T.weight} ${size}px ${T.font}`;

export const isSaying = (p) =>
  p.say &&
  !p.no &&
  !p.yes &&
  p.mode === "live" &&
  performance.now() / 1000 - p.sayAt <= SAY_SECONDS;

export function drawTag(g, p, x, y, s, a = 1, round = 0) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.globalAlpha *= a;
  g.textBaseline = "middle";
  if (p.no || p.yes) {
    g.fillStyle = p.no ? T.no : T.word;
    g.textAlign = "center";
    g.font = wordFont;
    g.fillText(p.no ? NO : WALL, -40, T.size * T.lift);
    g.textAlign = "left";
    g.font = small(44);
    g.textBaseline = "alphabetic";
    g.fillText(p.n, T.size > 120 ? 56 : 42, 40);
  } else {
    const left = -TAG - 10;
    g.save();
    g.beginPath();
    g.roundRect(left, -TAG / 2, TAG, TAG, round * (TAG / 2));
    g.clip();
    if (p.face) g.drawImage(p.face, left, -TAG / 2, TAG, TAG);
    else {
      g.fillStyle = p.c[0];
      g.fillRect(left, -TAG / 2, TAG, TAG / 2);
      g.fillStyle = p.c[1];
      g.fillRect(left, 0, TAG, TAG / 2);
    }
    g.restore();
    g.strokeStyle = T.number;
    g.lineWidth = 3;
    g.beginPath();
    g.roundRect(left, -TAG / 2, TAG, TAG, round * (TAG / 2));
    g.stroke();
    if (p.mark) {
      g.strokeStyle = p.mark === "never" ? T.no : T.number;
      g.lineWidth = 5;
      g.strokeRect(left - 6, -TAG / 2 - 6, TAG + 12, TAG + 12);
    }
    g.fillStyle = T.number;
    g.textAlign = "left";
    g.font = small(T.size * 0.66);
    g.save();
    g.globalAlpha *= 1 - round;
    g.fillText(p.n, 4, T.size * T.lift);
    g.restore();
    if (p.t > 0.01) g.fillRect(left, TAG / 2 + 8, (TAG + 90) * p.t, 4);
  }
  g.restore();
}

export function drawSaying(g, p, x, y) {
  g.save();
  g.font = `26px ${TYPE}`;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.fillStyle = T.small;
  g.fillText(p.say, x, y);
  g.restore();
}

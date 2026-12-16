import { T, rgba } from "../stage.js";
import {
  EYE,
  IRIS,
  GAZE,
  EYE_PATH,
  LID_UP,
  LID_DOWN,
  SHADOW,
} from "./layout.js";
import { sprite } from "./sprites.js";

export const createEye = () => ({
  x: 0,
  y: 0,
  dil: 1,
  open: 1,
  blinkIn: 4,
});

export const pupilR = (eye) => Math.min(IRIS * 0.86, IRIS * 0.38 * eye.dil);

export function makeShade(k) {
  const [ambient, a] = sprite(1280, 540, k);
  a.translate(640, 270);
  a.scale(1, 270 / 640);
  const grad = a.createRadialGradient(0, 0, 0, 0, 0, 640);
  grad.addColorStop(0, rgba(T.dark, 0.15));
  grad.addColorStop(0.62, rgba(T.dark, 0.25));
  grad.addColorStop(0.82, rgba(T.dark, 0.05));
  grad.addColorStop(1, rgba(T.dark, 0));
  a.fillStyle = grad;
  a.fillRect(-640, -640, 1280, 1280);
  const [contact, c] = sprite(1500, 860, k);
  c.translate(750, 430);
  c.fillStyle = rgba(T.dark, SHADOW.strength * T.shade);
  c.filter = `blur(${SHADOW.blur * k}px)`;
  c.fill(EYE_PATH);
  c.filter = `blur(${SHADOW.blur * 2.2 * k}px)`;
  c.fill(EYE_PATH);
  return { ambient, contact };
}

export function drawShadow(g, shade, eye) {
  g.drawImage(shade.ambient, EYE[0] + eye.x * 8 - 640, EYE[1] - 270, 1280, 540);
  g.save();
  g.translate(EYE[0] + eye.x * 8, EYE[1] + SHADOW.drop);
  g.scale(1, Math.max(0.05, eye.open));
  g.drawImage(shade.contact, -750, -430, 1500, 860);
  g.restore();
}

export function drawEye(g, eye) {
  g.save();
  g.translate(EYE[0] + eye.x * 8, EYE[1]);
  g.scale(1, Math.max(0.05, eye.open));
  g.fillStyle = T.eyeBody;
  g.fill(EYE_PATH);
  g.save();
  g.clip(EYE_PATH);
  const ix = eye.x * GAZE[0];
  const iy = eye.y * GAZE[1];
  g.fillStyle = T.iris;
  g.beginPath();
  g.arc(ix, iy, IRIS, 0, 7);
  g.fill();
  g.fillStyle = T.pupil;
  g.beginPath();
  g.arc(ix, iy, pupilR(eye), 0, 7);
  g.fill();
  g.restore();
  g.strokeStyle = T.eyeLine;
  g.lineWidth = 12;
  g.stroke(LID_UP);
  g.lineWidth = 5;
  g.stroke(LID_DOWN);
  g.restore();
}

export function updateEye(st, eye, dt) {
  const mo = st.motion();
  const sx = mo ? (0.5 - mo.x) * 2 : 0;
  const look = st.take && st.take.phase !== "done" ? st.take : null;
  const seen = st.faces ? st.faces.tracks.filter((f) => !f.gone) : [];
  const watch = seen.sort((a, b) => b.w - a.w)[0];
  let tx = 0;
  let ty = 0;
  if (st.avert > 0) {
    tx = -1;
    ty = 0.5;
  } else if (look) {
    tx = 0;
    ty = 0;
  } else if (watch) {
    tx = Math.max(-1, Math.min(1, (0.5 - (watch.x + watch.w / 2)) * 2.8));
    ty = Math.max(-1, Math.min(1, (watch.y + watch.h / 2 - 0.5) * 2));
  } else if (mo && mo.m > 0.008) {
    tx = Math.max(-1, Math.min(1, sx * 1.4));
    ty = Math.max(-1, Math.min(1, (mo.y - 0.5) * 1.6));
  }
  const follow = Math.min(1, dt * 3);
  eye.x += (tx - eye.x) * follow;
  eye.y += (ty - eye.y) * follow;
  const wide = look
    ? 1 + 1.4 * look.staring
    : 1 +
      0.8 * st.startle +
      (watch ? 0.15 + 0.15 * Math.min(4, seen.length) : mo ? 0.15 : 0);
  eye.dil += (wide + Math.sin(st.time * 1.6) * 0.08 - eye.dil) * follow;
  st.focus += ((look ? 0.5 : 0) - st.focus) * Math.min(1, dt * 3);
  eye.blinkIn -= dt;
  if (eye.blinkIn < -0.2) eye.blinkIn = 3.5 + Math.random() * 4.5;
  const blink = eye.blinkIn < 0 && !look && !st.startle && !watch;
  eye.open =
    st.avert > 0
      ? 0.5
      : blink
        ? Math.abs(Math.cos((eye.blinkIn / 0.2) * (Math.PI / 2)))
        : 1;
  st.startle = Math.max(0, st.startle - dt * 1.2);
  st.avert = Math.max(0, st.avert - dt);
  st.flash = Math.max(0, st.flash - dt * 3.2);
}

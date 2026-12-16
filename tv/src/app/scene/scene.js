import { T, rgba } from "../stage.js";
import { WALL, NOTICE } from "../../text.js";
import { TYPE } from "../stage.js";
import {
  W,
  H,
  EYE,
  IRIS,
  GAZE,
  QR_SIZE,
  QR_EDGE,
  SLIDE,
  MARGIN,
  TAG,
  mix,
  ease,
} from "./layout.js";
import { wordColour } from "./print.js";
import { makeWall } from "./wall.js";
import { makeQr, makeButton, BUTTON_H } from "./qr.js";
import {
  createEye,
  drawEye,
  drawShadow,
  makeShade,
  pupilR,
  updateEye,
} from "./eye.js";
import { drawSaying, drawTag, isSaying } from "./tag.js";
import { createPeople } from "./people.js";

export { W, H };

export function createScene(canvas, { joinUrl, button = "" }) {
  const g = canvas.getContext("2d", { alpha: false });
  const st = {
    time: 0,
    people: [],
    take: null,
    flash: 0,
    focus: 0,
    motion: () => null,
    offline: false,
    faces: null,
    startle: 0,
    avert: 0,
  };
  const eye = createEye();

  let k = 1;
  let scale = 1;
  let ox = 0;
  let oy = 0;
  let view = { x0: 0, y0: 0, x1: W, y1: H };
  let ex = MARGIN;
  let ey = MARGIN;
  let qrBox = { x: 0, y: 0 };
  let wall = null;
  let qr = null;
  let qrHover = null;
  let hovering = false;
  // on a small screen the button is made bigger so a finger can hit it
  let size = 1;
  let qrW = QR_SIZE;
  let qrH = button ? BUTTON_H : QR_SIZE;
  let shade = null;

  const remake = () => {
    wall = makeWall(st.people, { k, ex, ey });
  };
  const people = createPeople(st, remake);

  function resize() {
    scale = Math.min(window.devicePixelRatio || 1, W / innerWidth);
    canvas.width = Math.round(innerWidth * scale);
    canvas.height = Math.round(innerHeight * scale);
    k = Math.min(canvas.width / W, canvas.height / H);
    ox = (canvas.width - W * k) / 2;
    oy = (canvas.height - H * k) / 2;
    view = {
      x0: -ox / k,
      y0: -oy / k,
      x1: (canvas.width - ox) / k,
      y1: (canvas.height - oy) / k,
    };
    ex = Math.min(700, Math.ceil(Math.max(0, -view.x0, view.x1 - W)) + MARGIN);
    ey = Math.min(700, Math.ceil(Math.max(0, -view.y0, view.y1 - H)) + MARGIN);
    if (button) {
      size = innerWidth < 760 ? 2.4 : 1;
      qrW = QR_SIZE * size;
      qrH = BUTTON_H * size;
    }
    qrBox = {
      x: view.x1 - QR_EDGE[0] - qrW,
      y: view.y1 - QR_EDGE[1] - qrH,
    };
    remake();
    qr = button ? makeButton(button, k, false, size) : makeQr(joinUrl, k);
    qrHover = button ? makeButton(button, k, true, size) : null;
    shade = makeShade(k);
  }

  function drawPeople(px, py) {
    g.save();
    g.translate(px, py);
    for (const p of st.people) {
      if (p.mode === "wait") continue;
      const h = people.home(p);
      if (p.mode === "fly") {
        g.save();
        g.font = `${T.weight} ${T.size}px ${T.font}`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillStyle = wordColour(h.c, h.r);
        g.globalAlpha = 1 - ease(p.fly);
        g.fillText(WALL, h.x, h.y + T.size * T.lift);
        g.restore();
        continue;
      }
      const pop = ease(p.pop);
      const up = isSaying(p) ? 1 : 0;
      drawTag(
        g,
        p,
        h.x,
        h.y - 22 * up,
        (0.7 + 0.3 * pop) * (1 + 0.4 * p.flare) * (1 - 0.2 * up),
        1 - p.leave,
      );
      if (up) drawSaying(g, p, h.x, h.y + 56);
    }
    g.restore();
  }

  function drawFlying(px, py, cx, cy) {
    g.save();
    g.translate(px, py);
    for (const p of st.people) {
      if (p.mode !== "fly") continue;
      const h = people.home(p);
      const e = ease(p.fly);
      drawTag(
        g,
        p,
        mix(cx - px, h.x, e),
        mix(cy - py, h.y, e),
        mix((2 * pupilR(eye)) / TAG, 1, e),
        1,
        1 - e,
      );
    }
    g.restore();
  }

  function frame(dt) {
    st.time += dt;
    updateEye(st, eye, dt);
    people.update(dt);
    st.take?.update(dt);
    if (st.take?.phase === "done") st.take = null;

    const cx = EYE[0] + eye.x * (8 + GAZE[0]);
    const cy = EYE[1] + eye.y * GAZE[1];

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = T.ground;
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.setTransform(k, 0, 0, k, ox, oy);

    const px = -eye.x * SLIDE[0];
    const py = -eye.y * SLIDE[1];
    g.save();
    g.translate(px, py);
    g.drawImage(wall, -ex, -ey, W + 2 * ex, H + 2 * ey);
    g.restore();

    drawShadow(g, shade, eye);
    drawPeople(px, py);

    if (st.focus > 0.01) {
      g.fillStyle = rgba(T.ground, st.focus);
      g.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);
    }

    drawEye(g, eye);
    st.take?.draw(g, cx, cy, pupilR(eye), IRIS);
    drawFlying(px, py, cx, cy);

    g.drawImage(hovering && qrHover ? qrHover : qr, qrBox.x, qrBox.y, qrW, qrH);

    if (NOTICE) {
      g.font = `22px ${TYPE}`;
      g.textAlign = "left";
      g.fillStyle = T.small;
      g.fillText(NOTICE, view.x0 + 70, view.y1 - 40);
    }
    if (st.offline) {
      g.strokeStyle = T.accent;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(view.x0 + 70, view.y0 + 60, 9, 0, 7);
      g.stroke();
    }
    if (st.flash > 0) {
      const a = Math.min(1, st.flash);
      const glare = g.createRadialGradient(cx, cy, 0, cx, cy, 520);
      glare.addColorStop(0, `rgba(255,255,255,${0.95 * a})`);
      glare.addColorStop(0.35, `rgba(255,255,255,${0.5 * a})`);
      glare.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = glare;
      g.fillRect(cx - 520, cy - 520, 1040, 1040);
    }
  }

  resize();
  addEventListener("resize", resize);

  return {
    st,
    frame,
    resize,
    eyeAt: () => EYE,
    setHover(on) {
      hovering = on;
    },
    overQr(clientX, clientY) {
      const x = (clientX * scale - ox) / k;
      const y = (clientY * scale - oy) / k;
      return (
        x > qrBox.x - 30 &&
        x < qrBox.x + qrW + 30 &&
        y > qrBox.y - 30 &&
        y < qrBox.y + qrH + 30
      );
    },
    addPerson: people.add,
    release: people.release,
    answer: people.answer,
    vote: people.vote,
  };
}

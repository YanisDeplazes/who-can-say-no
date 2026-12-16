import { PHOTO } from "./camera.js";
import { T, rgba, mixHex } from "./stage.js";

export const LOOK = 1.1;
const APPEAR = 0.6;
const HOLD = 0.9;
const STEP = 0.42;
const CUT_HOLD = 0.3;
const DRAIN = 0.6;
const D = 256;
const CROP = 260;
const COLS = [40, 20, 10];
const LEVELS = 6;

const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lum = (r, g, b) => (0.3 * r + 0.59 * g + 0.11 * b) / 255;
const square = () => {
  const c = document.createElement("canvas");
  c.width = c.height = D;
  return c;
};

const LUT = new Int32Array(D * D);
const RHO = new Float32Array(D * D);
for (let y = 0; y < D; y++)
  for (let x = 0; x < D; x++) {
    const u = ((x + 0.5) / D) * 2 - 1;
    const v = ((y + 0.5) / D) * 2 - 1;
    const rho = Math.hypot(u, v);
    const i = y * D + x;
    RHO[i] = rho;
    if (rho >= 1) {
      LUT[i] = -1;
      continue;
    }
    const s = rho < 1e-6 ? 0 : Math.sin((rho * Math.PI) / 2) / rho;
    const sx = Math.min(
      D - 1,
      Math.max(0, Math.round(((u * s + 1) / 2) * (D - 1))),
    );
    const sy = Math.min(
      D - 1,
      Math.max(0, Math.round(((v * s + 1) / 2) * (D - 1))),
    );
    LUT[i] = sy * D + sx;
  }

function mirror(flat, colourful) {
  const src = flat.getContext("2d").getImageData(0, 0, D, D).data;
  const out = new ImageData(D, D);
  const o = out.data;
  const dark = rgb(mixHex(T.pupil, "#000000", 0.78));
  const light = rgb(mixHex(T.iris, T.pupil, 0.12));
  for (let i = 0; i < D * D; i++) {
    const j = LUT[i];
    if (j < 0) continue;
    const r = src[j * 4];
    const g = src[j * 4 + 1];
    const b = src[j * 4 + 2];
    const l = Math.pow(lum(r, g, b), 1.15);
    const rho = RHO[i];
    const shade = 1 - 0.5 * rho * rho * rho;
    const k = colourful ? 0.3 : 0;
    o[i * 4] = (mix(dark[0], light[0], l) * (1 - k) + r * k) * shade;
    o[i * 4 + 1] = (mix(dark[1], light[1], l) * (1 - k) + g * k) * shade;
    o[i * 4 + 2] = (mix(dark[2], light[2], l) * (1 - k) + b * k) * shade;
    o[i * 4 + 3] = Math.min(1, (1 - rho) * 14) * 255;
  }
  const c = square();
  c.getContext("2d").putImageData(out, 0, 0);
  return c;
}

function reduce(photo, keep) {
  const flat = square();
  const fg = flat.getContext("2d", { willReadFrequently: true });
  fg.drawImage(
    photo,
    (PHOTO.w - CROP) / 2,
    (PHOTO.h - CROP) / 2,
    CROP,
    CROP,
    0,
    0,
    D,
    D,
  );
  const data = fg.getImageData(0, 0, D, D).data;

  const hist = new Array(64).fill(0);
  for (let i = 0; i < D * D; i++)
    hist[
      Math.min(
        63,
        Math.floor(lum(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) * 64),
      )
    ]++;
  let acc = 0;
  let lo = 0;
  let hi = 63;
  for (let b = 0; b < 64; b++) {
    acc += hist[b];
    if (acc < D * D * 0.05) lo = b;
    if (acc < D * D * 0.95) hi = b + 1;
  }
  const span = Math.max(8, hi - lo) / 64;
  const floor = lo / 64;

  const grey = square();
  const gg = grey.getContext("2d");
  const gi = new ImageData(D, D);
  for (let i = 0; i < D * D; i++) {
    const l = Math.max(
      0,
      Math.min(
        1,
        (lum(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) - floor) / span,
      ),
    );
    gi.data[i * 4] = gi.data[i * 4 + 1] = gi.data[i * 4 + 2] = l * 255;
    gi.data[i * 4 + 3] = 255;
  }
  gg.putImageData(gi, 0, 0);

  const stages = [mirror(flat, true), mirror(grey, false)];
  const small = document.createElement("canvas");
  for (const cols of COLS) {
    small.width = small.height = cols;
    small.getContext("2d").drawImage(grey, 0, 0, cols, cols);
    const step = square();
    const sg = step.getContext("2d");
    sg.imageSmoothingEnabled = false;
    sg.drawImage(small, 0, 0, cols, cols, 0, 0, D, D);
    stages.push(mirror(step, false));
  }

  let tile = null;
  if (keep) {
    const dark = rgb(T.tagDark);
    const light = rgb(T.tagLight);
    tile = square();
    const ti = new ImageData(D, D);
    for (let i = 0; i < D * D; i++) {
      const l =
        Math.round((gi.data[i * 4] / 255) * (LEVELS - 1)) / (LEVELS - 1);
      for (let c = 0; c < 3; c++)
        ti.data[i * 4 + c] = mix(dark[c], light[c], l);
      ti.data[i * 4 + 3] = 255;
    }
    tile.getContext("2d").putImageData(ti, 0, 0);
    stages.push(mirror(tile, false));
  }
  return { stages, tile };
}

export class Take {
  constructor(person, hooks) {
    this.person = person;
    this.hooks = hooks;
    this.phase = "look";
    this.t = 0;
    this.stages = null;
    this.tile = null;
  }

  get staring() {
    return this.phase === "look" ? Math.min(1, this.t / (LOOK * 0.6)) : 1;
  }

  get lock() {
    return this.phase === "look" ? Math.min(1, this.t / LOOK) : 0;
  }

  get length() {
    if (!this.stages) return 0.8;
    const sweeps = this.stages.length - 1;
    return APPEAR + HOLD + STEP * sweeps + (this.person ? CUT_HOLD : DRAIN);
  }

  update(dt) {
    this.t += dt;
    if (this.phase === "look" && this.t >= LOOK) {
      this.phase = "show";
      this.t = 0;
      this.hooks.flash();
      const photo = this.hooks.grab();
      if (photo)
        ({ stages: this.stages, tile: this.tile } = reduce(
          photo,
          !!this.person,
        ));
    } else if (this.phase === "show" && this.t >= this.length) {
      this.phase = "done";
      this.hooks.done(this.tile);
      this.stages = null;
      this.tile = null;
    }
  }

  draw(g, x, y, r, iris) {
    if (this.phase !== "show" || !this.stages) return;
    const t = this.t;
    const appear = ease(Math.min(1, t / APPEAR));
    const into = t - APPEAR - HOLD;
    const sweeps = this.stages.length - 1;
    let alpha = appear;
    if (!this.person && into > STEP * sweeps)
      alpha *= 1 - ease(Math.min(1, (into - STEP * sweeps) / DRAIN));
    if (alpha <= 0.01) return;

    const R = r * (1 + 0.1 * (1 - appear));
    const jx = Math.sin(t * 53) * 1.4 * (1 - appear * 0.5);
    const cx = x + jx;
    const at = Math.max(0, into) / STEP;
    const k = Math.min(sweeps - 1, Math.floor(at));
    const f = into < 0 || into >= STEP * sweeps ? 0 : ease(at - k);
    const cur = into >= STEP * sweeps ? sweeps : k;

    g.save();
    g.globalAlpha = alpha;

    if (f > 0) {
      const edge = y - R + 2 * R * f;
      g.save();
      g.beginPath();
      g.arc(x, y, iris, 0, 7);
      g.clip();
      g.fillStyle = rgba(T.accent, 0.85);
      g.fillRect(x - iris, edge - 1.5, 2 * iris, 3);
      g.restore();
    }

    g.save();
    g.beginPath();
    g.arc(cx, y, R, 0, 7);
    g.clip();
    g.fillStyle = mixHex(T.pupil, "#000000", 0.78);
    g.fillRect(cx - R, y - R, 2 * R, 2 * R);
    g.drawImage(this.stages[cur], cx - R, y - R, 2 * R, 2 * R);
    if (f > 0) {
      g.save();
      g.beginPath();
      g.rect(cx - R, y - R, 2 * R, 2 * R * f);
      g.clip();
      g.drawImage(this.stages[k + 1], cx - R, y - R, 2 * R, 2 * R);
      g.restore();
      const edge = y - R + 2 * R * f;
      const glow = g.createLinearGradient(0, edge - 70, 0, edge);
      glow.addColorStop(0, rgba(T.iris, 0));
      glow.addColorStop(1, rgba(T.iris, 0.3));
      g.fillStyle = glow;
      g.fillRect(cx - R, edge - 70, 2 * R, 70);
      g.fillStyle = T.iris;
      g.fillRect(cx - R, edge - 1.5, 2 * R, 3);
    }
    const rim = g.createRadialGradient(cx, y, R * 0.45, cx, y, R);
    rim.addColorStop(0, "rgba(0,0,0,0)");
    rim.addColorStop(1, "rgba(0,0,0,0.5)");
    g.fillStyle = rim;
    g.fillRect(cx - R, y - R, 2 * R, 2 * R);
    g.translate(cx - R * 0.4, y - R * 0.42);
    g.rotate(-0.5);
    g.fillStyle = "rgba(255,255,255,0.2)";
    g.beginPath();
    g.roundRect(-R * 0.3, -R * 0.12, R * 0.6, R * 0.24, R * 0.05);
    g.fill();
    g.restore();

    g.strokeStyle = "rgba(0,0,0,0.55)";
    g.lineWidth = 4;
    g.beginPath();
    g.arc(cx, y, R - 1, 0, 7);
    g.stroke();
    g.restore();
  }
}

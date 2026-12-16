import { FACE_SETTINGS } from "../settings.js";

export const PHOTO = { w: 480, h: 360 };

const canvas = () => {
  const c = document.createElement("canvas");
  c.width = PHOTO.w;
  c.height = PHOTO.h;
  return c;
};

const cover = (source, w, h) => {
  const out = canvas();
  const want = PHOTO.w / PHOTO.h;
  let sw = w;
  let sh = h;
  if (w / h > want) sw = h * want;
  else sh = w / want;
  out
    .getContext("2d")
    .drawImage(
      source,
      (w - sw) / 2,
      (h - sh) / 2,
      sw,
      sh,
      0,
      0,
      PHOTO.w,
      PHOTO.h,
    );
  return out;
};

const around = (source, w, h, box) => {
  const out = canvas();
  const want = PHOTO.w / PHOTO.h;
  let cw = Math.max(box.w * w * 2.6, box.h * h * 2.6 * want);
  let ch = cw / want;
  if (cw > w) [cw, ch] = [w, w / want];
  if (ch > h) [cw, ch] = [h * want, h];
  const sx = Math.min(Math.max(0, (box.x + box.w / 2) * w - cw / 2), w - cw);
  const sy = Math.min(Math.max(0, (box.y + box.h / 2) * h - ch / 2), h - ch);
  out
    .getContext("2d")
    .drawImage(source, sx, sy, cw, ch, 0, 0, PHOTO.w, PHOTO.h);
  return out;
};

const cover169 = (source, w, h) => {
  const out = document.createElement("canvas");
  out.width = 960;
  out.height = 540;
  let sw = w;
  let sh = h;
  if (w / h > 16 / 9) sw = (h * 16) / 9;
  else sh = (w * 9) / 16;
  out
    .getContext("2d")
    .drawImage(source, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, 960, 540);
  return out;
};
const greyOf = (source) => {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 36;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(source, 0, 0, 64, 36);
  const px = g.getImageData(0, 0, 64, 36).data;
  return Uint8Array.from(
    { length: 64 * 36 },
    (_, i) => (px[i * 4] * 3 + px[i * 4 + 1] * 6 + px[i * 4 + 2]) / 10,
  );
};

const placeholder = () => {
  const c = canvas();
  const g = c.getContext("2d");
  const sky = g.createLinearGradient(0, 0, 0, PHOTO.h);
  sky.addColorStop(0, "#7d93a8");
  sky.addColorStop(1, "#c9b79c");
  g.fillStyle = sky;
  g.fillRect(0, 0, PHOTO.w, PHOTO.h);
  g.fillStyle = "#2f3b4a";
  g.beginPath();
  g.ellipse(240, 380, 170, 130, 0, 0, 7);
  g.fill();
  g.fillStyle = "#c98f6b";
  g.beginPath();
  g.ellipse(240, 170, 70, 88, 0, 0, 7);
  g.fill();
  g.fillStyle = "#1b1612";
  g.beginPath();
  g.ellipse(240, 108, 76, 44, 0, 0, 7);
  g.fill();
  return c;
};

export async function openCamera({ fake }) {
  if (fake) {
    let source = placeholder();
    let wide = null;
    if (typeof fake === "string") {
      const img = new Image();
      img.src = fake;
      try {
        await img.decode();
        source = cover(img, img.naturalWidth, img.naturalHeight);
        wide = cover169(img, img.naturalWidth, img.naturalHeight);
      } catch {}
    }
    wide = wide || cover169(source, PHOTO.w, PHOTO.h);
    const still = greyOf(wide);
    return {
      live: false,
      grab: (box) =>
        box ? around(wide, 960, 540, box) : cover(source, PHOTO.w, PHOTO.h),
      motion: () => null,
      faceSource: () => ({ el: wide, w: 960, h: 540 }),
      grey: () => still,
    };
  }

  let video;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: FACE_SETTINGS.camera.width },
        height: { ideal: FACE_SETTINGS.camera.height },
      },
      audio: false,
    });
    video = document.getElementById("cam");
    video.srcObject = stream;
    await video.play();
  } catch {
    return {
      live: false,
      grab: () => null,
      motion: () => null,
      faceSource: () => null,
      grey: () => null,
    };
  }

  const N = 64 * 36;
  const tiny = document.createElement("canvas");
  tiny.width = 64;
  tiny.height = 36;
  const g = tiny.getContext("2d", { willReadFrequently: true });
  let before = null;
  let seen = null;
  setInterval(() => {
    if (video.readyState < 2) return;
    g.drawImage(video, 0, 0, 64, 36);
    const px = g.getImageData(0, 0, 64, 36).data;
    const now = new Uint8Array(N);
    for (let i = 0; i < N; i++)
      now[i] = (px[i * 4] * 3 + px[i * 4 + 1] * 6 + px[i * 4 + 2]) / 10;
    if (before) {
      let sx = 0;
      let sy = 0;
      let m = 0;
      for (let i = 0; i < N; i++) {
        if (Math.abs(now[i] - before[i]) > 22) {
          sx += i % 64;
          sy += (i / 64) | 0;
          m++;
        }
      }
      seen = m > 12 ? { x: sx / m / 63, y: sy / m / 35, m: m / N } : null;
    }
    before = now;
  }, 110);

  return {
    live: true,
    grab: (box) =>
      video.readyState < 2
        ? null
        : box
          ? around(video, video.videoWidth, video.videoHeight, box)
          : cover(video, video.videoWidth, video.videoHeight),
    motion: () => seen,
    faceSource: () =>
      video.readyState >= 2 && video.videoWidth
        ? { el: video, w: video.videoWidth, h: video.videoHeight }
        : null,
    grey: () => before,
  };
}

import { FACE_SETTINGS as C } from "../settings.js";

const LOSE_AFTER = 1.2;
const now = () => performance.now() / 1000;

export async function openFaces({
  source,
  scan = C.scan,
  every = C.every,
  backend = C.backend,
  models = "/models",
  on = {},
}) {
  const worker = new Worker(new URL("./faces.worker.js", import.meta.url), {
    type: "module",
  });
  const waiting = new Map();
  let calls = 0;
  worker.onmessage = ({ data }) => {
    const job = waiting.get(data.id);
    waiting.delete(data.id);
    if (data.error) job.reject(new Error(data.error));
    else job.resolve(data.result);
  };
  worker.onerror = (e) => {
    for (const job of waiting.values()) job.reject(new Error(e.message));
    waiting.clear();
  };
  const ask = (type, payload, transfer = []) =>
    new Promise((resolve, reject) => {
      waiting.set(++calls, { resolve, reject });
      worker.postMessage({ id: calls, type, ...payload }, transfer);
    });
  const info = await ask("init", {
    scan,
    backend,
    models: new URL(models, location.href).href,
  });
  const detect = async (el) => {
    const bitmap = await createImageBitmap(el.el, {
      resizeWidth: scan,
      resizeHeight: Math.round((scan * el.h) / el.w),
    });
    return ask("detect", { bitmap }, [bitmap]);
  };

  const tracks = [];
  const claims = new Map();
  let next = 0;
  let stopped = false;
  let took = 0;
  let lastWidth = 1280;

  function follow(found, el, t) {
    const free = tracks.filter((k) => !k.gone);
    const aspect = el.w / el.h;
    for (const d of found.sort((a, b) => b.score - a.score)) {
      const b = d.box;
      const cx = b.x + b.width / 2;
      const cy = b.y + b.height / 2;
      let best = null;
      let far = 1e9;
      for (const k of free) {
        const e = Math.hypot((cx - k.x - k.w / 2) * aspect, cy - k.y - k.h / 2);
        if (e < far) {
          far = e;
          best = k;
        }
      }
      if (best && far < Math.max(best.h, b.height) * 1.1) {
        free.splice(free.indexOf(best), 1);
        best.x += (b.x - best.x) * 0.6;
        best.y += (b.y - best.y) * 0.6;
        best.w += (b.width - best.w) * 0.4;
        best.h += (b.height - best.h) * 0.4;
        best.seen = t;
      } else {
        tracks.push({
          key: ++next,
          x: b.x,
          y: b.y,
          w: b.width,
          h: b.height,
          born: t,
          seen: t,
          gone: 0,
          phone: null,
          snapAt: -1e9,
        });
      }
    }
    for (const k of tracks)
      if (!k.gone && t - k.seen > LOSE_AFTER) {
        k.gone = t;
        on.lost?.(k);
      }
    for (let i = tracks.length - 1; i >= 0; i--)
      if (tracks[i].gone && t - tracks[i].gone > 2.5) tracks.splice(i, 1);
  }

  const big = (k) => !k.gone && k.w * lastWidth >= C.minFace;
  const box = (k) => ({ x: k.x, y: k.y, w: k.w, h: k.h });

  function resolve(t) {
    for (const [id, c] of claims) {
      if (c.track) continue;
      const free = tracks
        .filter((k) => big(k) && !k.phone)
        .sort((a, b) => b.w - a.w);
      if (
        free.length &&
        (free.length === 1 || free[0].w >= free[1].w * C.claimClear)
      ) {
        c.track = free[0];
        c.track.phone = id;
        on.linked?.(id, c.track);
      } else if (t > c.until) claims.delete(id);
    }
  }

  async function tick() {
    if (stopped) return;
    const t0 = performance.now();
    try {
      const el = source();
      if (el && el.w) {
        const found = await detect(el);
        lastWidth = el.w;
        follow(found, el, now());
        resolve(now());
      }
    } catch (error) {
      console.warn("faces:", error);
    }
    took = Math.round(performance.now() - t0);
    setTimeout(tick, Math.max(30, every - (performance.now() - t0)));
  }
  tick();

  return {
    tracks,
    get backend() {
      return info.backend;
    },
    get ms() {
      return took;
    },
    claim(id) {
      claims.set(id, { until: now() + C.claimSeconds, track: null });
    },
    trackOf: (id) => claims.get(id)?.track || null,
    visible: (k) => !!k && !k.gone,
    biggest() {
      const k = tracks.filter(big).sort((a, b) => b.w - a.w)[0];
      return k && box(k);
    },
    next(again = 0) {
      const t = now();
      return tracks
        .filter((k) => big(k) && !k.phone && t - k.snapAt >= again)
        .sort((a, b) => a.snapAt - b.snapAt || b.w - a.w)[0];
    },
    box,
    stop() {
      stopped = true;
      worker.terminate();
    },
  };
}

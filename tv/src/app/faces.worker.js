import * as faceapi from "@vladmandic/face-api";

const tf = faceapi.tf;
let wide;

const tensorOf = (bitmap) => {
  const { width: w, height: h } = bitmap;
  const canvas = new OffscreenCanvas(w, h);
  const g = canvas.getContext("2d", { willReadFrequently: true });
  g.drawImage(bitmap, 0, 0);
  bitmap.close();
  const { data } = g.getImageData(0, 0, w, h);
  const rgb = new Int32Array(w * h * 3);
  for (let i = 0, j = 0; i < data.length; i += 4) {
    rgb[j++] = data[i];
    rgb[j++] = data[i + 1];
    rgb[j++] = data[i + 2];
  }
  return tf.tensor3d(rgb, [h, w, 3], "int32");
};

const jobs = {
  async init({ scan, backend, models }) {
    const nope = () => {
      throw new Error("not available in a worker");
    };
    faceapi.env.setEnv({
      Canvas: OffscreenCanvas,
      CanvasRenderingContext2D: OffscreenCanvasRenderingContext2D,
      Image: ImageBitmap,
      ImageData,
      Video: ImageBitmap,
      createCanvasElement: () => new OffscreenCanvas(1, 1),
      createImageElement: nope,
      createVideoElement: nope,
      fetch: (...args) => fetch(...args),
      readFile: nope,
    });
    let ok = false;
    try {
      ok = await tf.setBackend(backend);
    } catch {}
    if (!ok) await tf.setBackend("cpu");
    await tf.ready();
    await Promise.all([faceapi.nets.tinyFaceDetector.loadFromUri(models)]);
    wide = new faceapi.TinyFaceDetectorOptions({
      inputSize: scan,
      scoreThreshold: 0.45,
    });
    return { backend: tf.getBackend() };
  },

  async detect({ bitmap }) {
    const t = tensorOf(bitmap);
    try {
      const found = await faceapi.detectAllFaces(t, wide);
      return found.map((d) => ({
        score: d.score,
        box: {
          x: d.relativeBox.x,
          y: d.relativeBox.y,
          width: d.relativeBox.width,
          height: d.relativeBox.height,
        },
      }));
    } finally {
      t.dispose();
    }
  },
};

self.onmessage = async ({ data }) => {
  const { id, type, ...input } = data;
  try {
    self.postMessage({ id, result: await jobs[type](input) });
  } catch (error) {
    self.postMessage({ id, error: String(error?.message || error) });
  }
};

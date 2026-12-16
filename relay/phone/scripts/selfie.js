function levels(g, n) {
  const image = g.getImageData(0, 0, n, n);
  const d = image.data;
  const count = new Array(256).fill(0);
  for (let i = 0; i < d.length; i += 4)
    count[Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2])]++;
  const cut = n * n * 0.01;
  let lo = 0;
  let hi = 255;
  for (let k = 0, sum = 0; k < 256; k++)
    if ((sum += count[k]) >= cut) {
      lo = k;
      break;
    }
  for (let k = 255, sum = 0; k >= 0; k--)
    if ((sum += count[k]) >= cut) {
      hi = k;
      break;
    }
  if (hi - lo < 30) hi = Math.min(255, lo + 30);
  const map = Array.from({ length: 256 }, (_, k) =>
    Math.round(255 * Math.min(1, Math.max(0, (k - lo) / (hi - lo))) ** 0.7),
  );
  for (let i = 0; i < d.length; i += 4) {
    d[i] = map[d[i]];
    d[i + 1] = map[d[i + 1]];
    d[i + 2] = map[d[i + 2]];
  }
  g.putImageData(image, 0, 0);
}

export async function selfie() {
  if (!navigator.mediaDevices?.getUserMedia) return { state: "na" };
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" },
      audio: false,
    });
  } catch (e) {
    const missing = [
      "NotFoundError",
      "NotReadableError",
      "OverconstrainedError",
      "AbortError",
      "TypeError",
    ];
    return { state: missing.includes(e?.name) ? "na" : "no" };
  }
  try {
    const video = document.createElement("video");
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    await video.play();
    await new Promise((r) => setTimeout(r, 900));
    const size = 360;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const side = Math.min(video.videoWidth, video.videoHeight);
    const g = canvas.getContext("2d", { willReadFrequently: true });
    g.drawImage(
      video,
      (video.videoWidth - side) / 2,
      (video.videoHeight - side) / 2,
      side,
      side,
      0,
      0,
      size,
      size,
    );
    levels(g, size);
    return { state: "yes", img: canvas.toDataURL("image/jpeg", 0.8) };
  } catch {
    return { state: "na" };
  } finally {
    stream.getTracks().forEach((t) => t.stop());
  }
}

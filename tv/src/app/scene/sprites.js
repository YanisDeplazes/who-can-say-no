export function sprite(w, h, k) {
  const cv = document.createElement("canvas");
  cv.width = Math.ceil(w * k);
  cv.height = Math.ceil(h * k);
  const c = cv.getContext("2d");
  c.scale(k, k);
  return [cv, c];
}

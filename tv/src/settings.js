export const SHOW = { fps: 30 };

export const FACE_SETTINGS = {
  on: true,

  scan: 416,
  camera: { width: 1280, height: 720 },
  minFace: 36,
  every: 220,
  backend: "webgl",

  claimClear: 1.25,
  claimSeconds: 10,

  snapGap: 45,
  snapAgain: 240,
};

export const STAY = { tagSeconds: 120, noSeconds: 300 };

for (const [name, value] of new URLSearchParams(location.search))
  if (name === "fps" && Number(value) > 0) SHOW.fps = Number(value);

for (const [name, value] of new URLSearchParams(location.search))
  for (const set of [FACE_SETTINGS, STAY]) {
    const old = set[name];
    if (typeof old === "number" && value !== "" && !Number.isNaN(Number(value)))
      set[name] = Number(value);
    else if (typeof old === "boolean") set[name] = value !== "false";
    else if (typeof old === "string" && value) set[name] = value;
  }

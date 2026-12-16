import { createScene } from "./scene/scene.js";
import { openCamera } from "./camera.js";
import { connect } from "./relay.js";
import { openFaces } from "./faces.js";
import { readConfig } from "./config.js";
import { createPhones } from "./phones.js";
import { watchStrangers } from "./strangers.js";
import { runDemo } from "./demo.js";
import { FACE_SETTINGS, SHOW } from "../settings.js";
import { T } from "./stage.js";
import { EXPLORE } from "../text.js";

async function main() {
  const { q, relay, relayKey, room, key, demo, fake: asked } = readConfig();
  let fake = asked;

  await Promise.all([
    document.fonts.load('400 30px "IBM Plex Mono"'),
    document.fonts.load(`${T.weight} 100px ${T.font}`),
  ]);
  let camera = await openCamera({ fake });
  // The demo page (?explore) must still work when the camera is blocked or missing: use the drawn picture.
  if (!camera.live && !fake && q.has("explore")) {
    fake = true;
    camera = await openCamera({ fake });
  }
  const canvas = document.getElementById("c");
  const joinUrl = `${relay}/?room=${room}`;
  const scene = createScene(canvas, {
    joinUrl,
    button: q.has("explore") ? EXPLORE : "",
  });
  scene.st.motion = camera.motion;

  canvas.addEventListener("mousemove", (e) => {
    const over = scene.overQr(e.clientX, e.clientY);
    scene.setHover(over);
    canvas.style.cursor = over ? "pointer" : "none";
  });
  canvas.addEventListener("click", (e) => {
    if (!scene.overQr(e.clientX, e.clientY)) return;
    // In the demo the page around the screen opens the phone story; otherwise the phone page opens in a new tab.
    if (q.has("explore") && parent !== window)
      parent.postMessage({ whocansayno: "explore" }, location.origin);
    else window.open(joinUrl, "_blank");
  });

  let faces = null;
  const getFaces = () => faces;
  let link = null;
  const phones = createPhones({
    scene,
    camera,
    faces: getFaces,
    demo,
    fake,
    send: (message) => link?.send(message),
  });

  if (FACE_SETTINGS.on && !q.has("nofaces") && (camera.live || fake))
    openFaces({
      source: camera.faceSource,
      on: { linked: phones.linked },
    })
      .then((f) => {
        faces = f;
        scene.st.faces = f;
      })
      .catch((error) => console.warn("no faces:", error));

  if (!demo)
    link = connect({
      relay,
      room,
      key,
      relayKey,
      onStatus(on) {
        scene.st.offline = !on;
        if (on) phones.lineOpened();
      },
      onMessage(m) {
        if (m.t === "hello") phones.hello(m.id);
        else if (m.t === "progress") phones.progress(m.id, m.i, m.of);
        else if (m.t === "tap") phones.tap(m.id, m.key, m.action);
      },
    });

  watchStrangers({
    scene,
    camera,
    faces: getFaces,
    waiting: () => phones.queue.length,
  });
  if (demo) runDemo(phones);

  if (q.has("debug"))
    window.tv = {
      T,
      scene,
      people: phones.people,
      hello: phones.hello,
      progress: phones.progress,
      tap: phones.tap,
      get faces() {
        return faces;
      },
    };

  const cap = SHOW.fps;
  let last = performance.now();
  requestAnimationFrame(function loop(now) {
    requestAnimationFrame(loop);
    const dt = now - last;
    if (dt < 1000 / cap - 3) return;
    last = now;
    phones.next();
    scene.frame(Math.min(0.1, dt / 1000));
  });
}

main();

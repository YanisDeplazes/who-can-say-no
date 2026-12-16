import { Take } from "./take.js";
import { FACE_SETTINGS } from "../settings.js";

export function watchStrangers({ scene, camera, faces, waiting }) {
  let lastSnap = performance.now() / 1000 - FACE_SETTINGS.snapGap / 2;
  setInterval(() => {
    const f = faces();
    if (!f || scene.st.take || waiting()) return;
    const t = performance.now() / 1000;
    if (t - lastSnap < FACE_SETTINGS.snapGap) return;
    const track = f.next(FACE_SETTINGS.snapAgain);
    if (!track) return;
    lastSnap = t;
    track.snapAt = t;
    scene.st.take = new Take(null, {
      flash() {
        scene.st.flash = 1;
      },
      grab: () => camera.grab(f.box(track)),
      done() {},
    });
  }, 1000);
}

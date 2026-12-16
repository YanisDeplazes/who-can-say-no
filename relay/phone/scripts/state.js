const params = new URLSearchParams(location.search);

let id;
try {
  id = sessionStorage.getItem("id");
} catch {}
if (!id) {
  id = Math.random().toString(36).slice(2, 8);
  try {
    sessionStorage.setItem("id", id);
  } catch {}
}

export const state = {
  id,
  room: (params.get("room") || "").toUpperCase(),
  solo: params.has("solo") || (import.meta.env.DEV && !params.get("room")),
  you: null,
  mine: { state: "na", img: null, device: null },
  link: null,
  answers: {},
};

const bus = new EventTarget();
export const on = (type, fn, options) =>
  bus.addEventListener(type, fn, options);
export const emit = (type) => bus.dispatchEvent(new Event(type));

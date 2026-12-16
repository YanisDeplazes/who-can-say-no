(() => {
  const NativeSocket = window.WebSocket;
  const tidy = (v, n) =>
    String(v ?? "")
      .replace(/[^a-z0-9_-]/gi, "")
      .slice(0, n);
  const small = (v) => Math.max(0, Math.min(99, Math.trunc(Number(v)) || 0));

  const script = document.currentScript;
  if (script?.dataset.soloWhenAlone !== undefined && window.top === window.self) {
    const url = new URL(location.href);
    if (!url.searchParams.has("solo")) {
      url.searchParams.set("solo", "");
      history.replaceState(null, "", url);
    }
  }

  class DemoSocket {
    constructor(url) {
      const target = new URL(url, location.href);
      this.role = target.searchParams.get("role") === "wall" ? "wall" : "phone";
      this.room = tidy(target.searchParams.get("room"), 12).toUpperCase();
      this.id =
        tidy(target.searchParams.get("id"), 16) ||
        Math.random().toString(36).slice(2, 10);
      this.readyState = 0;
      this.wallSeen = false;
      this.channel = new BroadcastChannel("whocansayno-demo-" + this.room);
      this.channel.onmessage = (event) => this.heard(event.data);
      setTimeout(() => this.open(), 0);
    }

    open() {
      this.readyState = 1;
      this.onopen?.({});
      if (this.role === "wall") {
        this.channel.postMessage({ k: "wall-up" });
        return;
      }
      this.channel.postMessage({ k: "phone-up", id: this.id });
      setTimeout(() => !this.wallSeen && this.give({ t: "nowall" }), 600);
    }

    give(message) {
      if (this.readyState === 1)
        this.onmessage?.({ data: JSON.stringify(message) });
    }

    heard(m) {
      if (this.role === "wall") {
        if (m.k === "phone-up") {
          this.channel.postMessage({ k: "wall-here" });
          this.give({ t: "hello", id: m.id });
        } else if (m.k === "to-wall") {
          this.give(m.message);
        }
        return;
      }
      if (m.k === "wall-up") {
        this.wallSeen = true;
        this.channel.postMessage({ k: "phone-up", id: this.id });
      } else if (m.k === "wall-here") {
        this.wallSeen = true;
      } else if (m.k === "view" && (m.to === "*" || m.to === this.id)) {
        this.give({ t: "view", view: m.view, you: m.you });
      }
    }

    send(data) {
      if (this.readyState !== 1 || typeof data !== "string") return;
      let message;
      try {
        message = JSON.parse(data);
      } catch {
        return;
      }
      if (this.role === "wall") {
        if (message.t !== "view") return;
        this.channel.postMessage({
          k: "view",
          to: message.to === "*" ? "*" : tidy(message.to, 16),
          view: message.view,
          you: message.you,
        });
        return;
      }
      if (!this.wallSeen) return this.give({ t: "nowall" });
      const id = this.id;
      let out = null;
      if (message.t === "join")
        out = { t: "join", id, camera: tidy(message.camera, 4), geo: {} };
      else if (message.t === "progress")
        out = {
          t: "progress",
          id,
          at: tidy(message.at, 12),
          i: small(message.i),
          of: small(message.of),
        };
      else if (message.t === "tap")
        out = {
          t: "tap",
          id,
          key: tidy(message.key, 12),
          action: tidy(message.action, 16),
        };
      if (out) this.channel.postMessage({ k: "to-wall", message: out });
    }

    close() {
      if (this.readyState === 3) return;
      this.readyState = 3;
      this.channel.close();
      this.onclose?.({ code: 1000 });
    }
  }

  window.WebSocket = function (url, protocols) {
    const path = new URL(url, location.href).pathname;
    return /\/ws$/.test(path)
      ? new DemoSocket(url)
      : new NativeSocket(url, protocols);
  };
  Object.assign(window.WebSocket, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 });

  const nativeFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const path = new URL(input?.url || input, location.href).pathname;
    return /\/whoami$/.test(path)
      ? Promise.resolve(new Response("{}", { status: 404 }))
      : nativeFetch(input, init);
  };
})();

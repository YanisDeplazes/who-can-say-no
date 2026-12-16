// It only passes short text messages along and stores nothing: no database, no log of messages.
// Every message is limited to 3 KB, so a picture cannot go through it even by mistake.
import { DurableObject } from "cloudflare:workers";

const MAX_BYTES = 3000;

const clean = (o) => {
  const out = {};
  if (!o || typeof o !== "object") return out;
  for (const [k, v] of Object.entries(o).slice(0, 32)) {
    if (v != null && typeof v !== "object")
      out[
        String(k)
          .replace(/[^a-z_]/gi, "")
          .slice(0, 16)
      ] = String(v).slice(0, 56);
  }
  return out;
};

const tidy = (text, max) =>
  String(text ?? "")
    .replace(/[^a-z0-9_-]/gi, "")
    .slice(0, max);

const small = (v) => Math.max(0, Math.min(99, Math.trunc(Number(v)) || 0));

async function sameKey(given, secret) {
  const bytes = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", bytes.encode(given)),
    crypto.subtle.digest("SHA-256", bytes.encode(secret)),
  ]);
  return crypto.subtle.timingSafeEqual(a, b);
}

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair("ping", "pong"),
    );
  }

  async fetch(request) {
    const url = new URL(request.url);
    const isScreen = url.searchParams.get("role") === "wall";
    const { 0: client, 1: server } = new WebSocketPair();

    if (isScreen) {
      const key = tidy(url.searchParams.get("key"), 40);
      const current = this.ctx.getWebSockets("wall")[0];
      if (current && current.deserializeAttachment()?.key !== key) {
        return new Response("this room already has a screen", { status: 409 });
      }
      current?.close(4000, "replaced");
      this.ctx.acceptWebSocket(server, ["wall"]);
      server.serializeAttachment({ role: "wall", key });
      for (const phone of this.ctx.getWebSockets("phone")) {
        server.send(
          JSON.stringify({ t: "hello", id: phone.deserializeAttachment().id }),
        );
      }
    } else {
      const id =
        tidy(url.searchParams.get("id"), 16) || crypto.randomUUID().slice(0, 8);
      for (const old of this.ctx.getWebSockets("id:" + id))
        old.close(4001, "replaced");
      const cf = request.cf || {};
      this.ctx.acceptWebSocket(server, ["phone", "id:" + id]);
      server.serializeAttachment({
        role: "phone",
        id,
        geo: clean({ network: cf.asOrganization }),
      });
      const screen = this.ctx.getWebSockets("wall")[0];
      if (screen) screen.send(JSON.stringify({ t: "hello", id }));
      else server.send(JSON.stringify({ t: "nowall" }));
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, data) {
    if (typeof data !== "string" || data.length > MAX_BYTES) return;
    let message;
    try {
      message = JSON.parse(data);
    } catch {
      return;
    }
    const me = ws.deserializeAttachment() || {};

    if (me.role === "wall") {
      if (message.t !== "view") return;
      const phones =
        message.to === "*"
          ? this.ctx.getWebSockets("phone")
          : this.ctx.getWebSockets("id:" + tidy(message.to, 16));
      const out = JSON.stringify({
        t: "view",
        view: message.view,
        you: message.you,
      });
      for (const phone of phones) phone.send(out);
      return;
    }

    const screen = this.ctx.getWebSockets("wall")[0];
    if (!screen) return ws.send(JSON.stringify({ t: "nowall" }));
    if (message.t === "join") {
      screen.send(
        JSON.stringify({
          t: "join",
          id: me.id,
          camera: tidy(message.camera, 4),
          geo: me.geo,
        }),
      );
    } else if (message.t === "progress") {
      screen.send(
        JSON.stringify({
          t: "progress",
          id: me.id,
          at: tidy(message.at, 12),
          i: small(message.i),
          of: small(message.of),
        }),
      );
    } else if (message.t === "tap") {
      screen.send(
        JSON.stringify({
          t: "tap",
          id: me.id,
          key: tidy(message.key, 12),
          action: tidy(message.action, 16),
        }),
      );
    }
  }

  webSocketClose(ws, code, reason) {
    try {
      ws.close(code === 1005 || code === 1006 ? 1000 : code, reason);
    } catch {}
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // /whoami: tells a phone what any website sees of its connection (screen 03). The answer goes to that phone only:
    // it is not stored, not logged and not passed on to a screen.
    if (url.pathname === "/whoami") {
      const cf = request.cf || {};
      return Response.json(
        {
          ip: request.headers.get("cf-connecting-ip") || "",
          city: cf.city || "",
          country: cf.country || "",
        },
        { headers: { "cache-control": "no-store" } },
      );
    }
    if (url.pathname !== "/ws")
      return new Response("not found", { status: 404 });
    const room = tidy(url.searchParams.get("room"), 12).toUpperCase();
    if (room.length < 4) return new Response("missing room", { status: 400 });

    // RELAY_KEY: only the screen may open a room. It is a secret on this worker (see README).
    // Phones don't need it: they can only join a room that a screen has opened.
    if (url.searchParams.get("role") === "wall") {
      const onYourComputer = ["localhost", "127.0.0.1"].includes(url.hostname);
      if (!env.RELAY_KEY) {
        if (!onYourComputer)
          return new Response("RELAY_KEY is not set on this worker", {
            status: 503,
          });
      } else if (
        !(await sameKey(url.searchParams.get("relay_key") || "", env.RELAY_KEY))
      ) {
        return new Response("wrong relay key", { status: 401 });
      }
    }
    if (request.headers.get("Upgrade") !== "websocket")
      return new Response("expected a websocket", { status: 426 });
    return env.ROOM.get(env.ROOM.idFromName(room)).fetch(request);
  },
};

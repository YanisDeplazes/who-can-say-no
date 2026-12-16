export function connect({ relay, room, key, relayKey, onMessage, onStatus }) {
  const base = relay.replace(/^http/, "ws").replace(/\/$/, "");
  const url = `${base}/ws?role=wall&room=${room}&key=${key}&relay_key=${encodeURIComponent(relayKey)}`;
  let socket;
  let wait = 500;
  let ping;

  function open() {
    socket = new WebSocket(url);
    socket.onopen = () => {
      wait = 500;
      ping = setInterval(
        () => socket.readyState === 1 && socket.send("ping"),
        20000,
      );
      onStatus(true);
    };
    socket.onmessage = (e) => {
      if (e.data === "pong") return;
      try {
        onMessage(JSON.parse(e.data));
      } catch {}
    };
    socket.onclose = () => {
      clearInterval(ping);
      onStatus(false);
      setTimeout(open, wait);
      wait = Math.min(wait * 2, 5000);
    };
  }
  open();

  return {
    send(message) {
      if (socket.readyState === 1) socket.send(JSON.stringify(message));
    },
  };
}

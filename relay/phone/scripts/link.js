export function connect({ room, id, onMessage, onStatus }) {
  const url = `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws?role=phone&room=${room}&id=${id}`;
  let socket;
  let wait = 500;
  let ping;

  function open() {
    if (socket && socket.readyState <= 1) return;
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
      if (e.data !== "pong") onMessage(JSON.parse(e.data));
    };
    socket.onclose = () => {
      clearInterval(ping);
      onStatus(false);
      setTimeout(open, wait);
      wait = Math.min(wait * 2, 5000);
    };
  }
  open();
  document.addEventListener(
    "visibilitychange",
    () => !document.hidden && open(),
  );

  return {
    send(message) {
      if (socket.readyState === 1) socket.send(JSON.stringify(message));
    },
  };
}

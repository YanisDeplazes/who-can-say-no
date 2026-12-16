const languages = () =>
  (navigator.languages?.length
    ? navigator.languages
    : [navigator.language]
  ).join(", ");

async function fingerprint(gpu) {
  const canvas = document.createElement("canvas");
  canvas.width = 220;
  canvas.height = 40;
  const ctx = canvas.getContext("2d");
  ctx.textBaseline = "top";
  ctx.font = "16px Arial";
  ctx.fillStyle = "#c1261c";
  ctx.fillRect(4, 4, 90, 24);
  ctx.fillStyle = "#15130f";
  ctx.fillText("Who can say no? 🙂 ÅÖ", 8, 8);
  const text = [
    navigator.userAgent,
    languages(),
    screen.width,
    screen.height,
    screen.colorDepth,
    devicePixelRatio,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    navigator.hardwareConcurrency,
    navigator.deviceMemory,
    navigator.maxTouchPoints,
    gpu,
    canvas.toDataURL(),
  ].join("|");
  let hex = "";
  if (crypto.subtle) {
    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(text),
    );
    hex = [...new Uint8Array(hash)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } else {
    let h = 5381;
    for (const ch of text) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
    hex = h.toString(16).padStart(8, "0").repeat(2);
  }
  return hex.slice(0, 16).match(/.{4}/g).join(" ");
}

async function connection() {
  try {
    const response = await fetch("/whoami", { cache: "no-store" });
    return response.ok ? await response.json() : {};
  } catch {
    return {};
  }
}

const tryOr = async (fn) => {
  try {
    return (await fn()) ?? "";
  } catch {
    return "";
  }
};

export async function device() {
  const ua = navigator.userAgent;
  const os = /iPhone|iPad/.test(ua)
    ? "iOS " + ((ua.match(/OS (\d+)[_\d]*/) || [])[1] || "")
    : /Android/.test(ua)
      ? "Android " + ((ua.match(/Android (\d+)/) || [])[1] || "")
      : /Mac OS X/.test(ua)
        ? "macOS"
        : /Windows/.test(ua)
          ? "Windows"
          : "";
  const model = /iPhone/.test(ua)
    ? "iPhone"
    : /iPad/.test(ua)
      ? "iPad"
      : (ua.match(/;\s([^;)]+)\sBuild/) || [])[1] || "phone";
  let gpu = "";
  try {
    const gl = document.createElement("canvas").getContext("webgl");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    gpu = (info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "") || "";
  } catch {}
  let ref = "";
  try {
    ref = document.referrer ? new URL(document.referrer).hostname : "";
  } catch {}
  const bat = await tryOr(async () => {
    const b = await navigator.getBattery();
    return Math.round(b.level * 100) + "%" + (b.charging ? " charging" : "");
  });
  const cams = await tryOr(
    async () =>
      (await navigator.mediaDevices.enumerateDevices()).filter(
        (d) => d.kind === "videoinput",
      ).length,
  );
  const store = await tryOr(
    async () =>
      Math.round((await navigator.storage.estimate()).quota / 1e9) + " GB",
  );
  const c = navigator.connection;
  const conn = await connection();
  return {
    device: model,
    os: os.trim(),
    browser: /CriOS|Chrome/.test(ua)
      ? "Chrome"
      : /FxiOS|Firefox/.test(ua)
        ? "Firefox"
        : /Safari/.test(ua)
          ? "Safari"
          : "",
    lang: navigator.language,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    time: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
    screen: `${screen.width}x${screen.height}`,
    win: `${innerWidth}x${innerHeight}`,
    ratio: devicePixelRatio,
    touch: navigator.maxTouchPoints,
    cores: navigator.hardwareConcurrency || "",
    mem: navigator.deviceMemory ? navigator.deviceMemory + " GB" : "",
    gpu: String(gpu).replace(/^ANGLE \(|\)$/g, ""),
    bat,
    net: c
      ? [c.effectiveType, c.downlink ? c.downlink + " Mb/s" : ""]
          .filter(Boolean)
          .join(" · ")
      : "",
    dark: matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
    cookies: navigator.cookieEnabled ? "on" : "off",
    cams,
    store,
    ref,
    langs: languages(),
    fp: await fingerprint(gpu),
    city: [conn.city, conn.country].filter(Boolean).join(", "),
    ip: conn.ip,
  };
}

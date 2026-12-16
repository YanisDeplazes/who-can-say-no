// Builds the demo site: the real phone page and the real TV, with the relay swapped for demo-relay.js.
//
//   npm run demo            (from the repository root)
//
// Output: demo-site/  (open it, or publish it on GitHub Pages: see README.md)
//
// Nothing in the story is written twice. The phone and the TV come from relay/ and tv/ as they are;
// the only demo-only files are index.html (the landing page) and demo-relay.js.

import { spawnSync } from "node:child_process";
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const work = join(here, ".build");
const out = join(root, "demo-site");

function build(name, extraEnv) {
  const result = spawnSync("npm", ["run", "build", "--prefix", join(root, name)], {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, ...extraEnv },
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

// Own output folders, so the real relay/dist and tv/dist are never touched.
rmSync(work, { recursive: true, force: true });
build("relay", { BUILD_OUT: join(work, "phone") });
// The TV is built with an empty relay address and key. Otherwise the key from tv/.env would end up in the published files.
build("tv", { BUILD_OUT: join(work, "tv"), PUBLIC_RELAY_URL: "", PUBLIC_RELAY_KEY: "" });

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(work, "phone"), join(out, "phone"), { recursive: true });
cpSync(join(work, "tv"), join(out, "tv"), { recursive: true });
cpSync(join(here, "index.html"), join(out, "index.html"));
cpSync(join(here, "demo-relay.js"), join(out, "demo-relay.js"));
writeFileSync(join(out, ".nojekyll"), "");

// Make the root-absolute paths relative, so the site also works under /repo-name/ on GitHub Pages.
const roots = "(_astro|fonts|photos|models)";
const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
const ours = new Set([join(out, "index.html"), join(out, "demo-relay.js")]);

for (const file of walk(out)) {
  if (!/\.(html|css|js)$/.test(file) || ours.has(file)) continue;
  let text = readFileSync(file, "utf8");
  const up = file.endsWith(".css") ? "../" : "./";
  if (file.endsWith(".js")) {
    text = text.replace(/(["'`])\/_astro\//g, "$1./");
    text = text.replace(/(["'`])\/models\1/g, "$1./models$1");
  } else {
    text = text.replace(new RegExp(`(["'(=])/${roots}/`, "g"), (_, a, b) => `${a}${up}${b}/`);
  }
  if (file === join(out, "phone", "index.html"))
    text = text.replace("<head>", '<head><script src="../demo-relay.js" data-solo-when-alone></script>');
  if (file === join(out, "tv", "index.html"))
    text = text.replace("<head>", '<head><script src="../demo-relay.js"></script>');
  writeFileSync(file, text);
}
rmSync(work, { recursive: true, force: true });

// Checks before anything is published.
const files = walk(out).filter((f) => /\.(html|css|js)$/.test(f));
const leftovers = files.filter((f) => new RegExp(`["'(=\`]/${roots}[/"\`]`).test(readFileSync(f, "utf8")));
if (leftovers.length) {
  console.error("root-absolute paths left in:", leftovers);
  process.exit(1);
}
for (const name of [".env", ".env.local", ".env.production"]) {
  const envFile = join(root, "tv", name);
  if (!existsSync(envFile)) continue;
  const key = /^PUBLIC_RELAY_KEY=(.+)$/m.exec(readFileSync(envFile, "utf8"))?.[1]?.trim();
  if (key && files.some((f) => readFileSync(f, "utf8").includes(key))) {
    rmSync(out, { recursive: true, force: true });
    console.error("The relay key is inside the demo build. Deleted demo-site/. Check tv/" + name);
    process.exit(1);
  }
}
console.log("Demo site written to demo-site/");

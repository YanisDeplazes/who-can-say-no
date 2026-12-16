import { defineConfig } from "astro/config";

// BUILD_OUT lets the demo build write somewhere else, so it never touches the real dist.
export default defineConfig({
  outDir: process.env.BUILD_OUT || "./dist",
  srcDir: "./phone",
  publicDir: "./phone/public",
  devToolbar: { enabled: false },
  server: { port: 8787 },
  vite: {
    server: {
      allowedHosts: true,
      proxy: {
        "/ws": { target: "ws://localhost:8788", ws: true },
        "/whoami": { target: "http://localhost:8788" },
      },
    },
  },
});

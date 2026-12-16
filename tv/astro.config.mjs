import { defineConfig } from "astro/config";

// BUILD_OUT lets the demo build write somewhere else, so it never touches the real dist.
export default defineConfig({
  outDir: process.env.BUILD_OUT || "./dist",
  devToolbar: { enabled: false },
  server: { port: 4321, host: true },
});

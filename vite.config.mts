import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";

const studioRoot = path.dirname(fileURLToPath(import.meta.url));
const firmwareRoot = path.resolve(process.env.PEEPSHOW_FIRMWARE_ROOT || path.join(studioRoot, "..", "PeepOS"));

export default defineConfig({
  plugins: [react()],
  base: "./",
  resolve: { alias: { "@peepos": firmwareRoot } },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    fs: { allow: [studioRoot, firmwareRoot] },
  },
  build: {
    outDir: "dist",
  },
});

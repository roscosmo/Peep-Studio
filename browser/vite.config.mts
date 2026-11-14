import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { stat } from "node:fs/promises";
import path from "node:path";
const root = fileURLToPath(new URL(".", import.meta.url));
export default defineConfig({
  root,
  // Keep browser development dependencies separate from desktop and test servers.
  cacheDir: path.join(root, "node_modules/.vite-studio"),
  base: "./",
  plugins: [
    react(),
    {
      name: "runtime-missing-files-are-404",
      configureServer(server) {
        server.middlewares.use(async (request, response, next) => {
          if (!request.url?.startsWith("/peepos/")) return next();
          const directory = path.resolve(root, "public/peepos");
          try {
            const filename = path.resolve(
              directory,
              decodeURIComponent(
                request.url.split("?")[0].slice("/peepos/".length),
              ),
            );
            const relative = path.relative(directory, filename);
            if (
              relative.startsWith("..") ||
              path.isAbsolute(relative) ||
              !(await stat(filename)).isFile()
            )
              throw Error("Missing runtime file");
            next();
          } catch {
            response.statusCode = 404;
            response.end("Runtime resource not found");
          }
        });
      },
    },
  ],
  server: {
    host: "127.0.0.1",
    port: 5174,
    strictPort: true,
    // Editors may truncate a file before writing its replacement. Invalidate
    // transformed modules only once the complete write has settled.
    watch: {
      atomic: true,
      awaitWriteFinish: { stabilityThreshold: 300, pollInterval: 50 },
    },
    fs: { allow: [fileURLToPath(new URL("..", import.meta.url))] },
  },
  build: { outDir: "../dist-browser", emptyOutDir: true },
});

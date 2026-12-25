import { defineConfig, type Plugin } from "vite";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();

/** `<!-- @include partials/nav.html -->` pastes a shared piece of HTML into each page at build time. */
function htmlIncludes(): Plugin {
  const re = /<!--\s*@include\s+([\w./-]+)\s*-->/g;
  return {
    name: "brisq-html-includes",
    transformIndexHtml: {
      order: "pre",
      handler: (html) => html.replace(re, (_m, file: string) => readFileSync(resolve(root, file), "utf8")),
    },
    handleHotUpdate({ file, server }) {
      if (file.replace(/\\/g, "/").includes("/partials/")) server.ws.send({ type: "full-reload" });
    },
  };
}

/** /realtor-engine (no slash) redirects to /realtor-engine/ in `vite` and `vite preview`, as a static host does. */
function slashRedirect(): Plugin {
  const fix = (req: { url?: string }, res: { statusCode: number; setHeader(k: string, v: string): void; end(): void }, next: () => void) => {
    const [path, query] = (req.url || "").split("?");
    if (path === "/realtor-engine") {
      res.statusCode = 301;
      res.setHeader("Location", "/realtor-engine/" + (query ? "?" + query : ""));
      return res.end();
    }
    next();
  };
  return {
    name: "brisq-slash-redirect",
    configureServer: (server) => void server.middlewares.use(fix),
    configurePreviewServer: (server) => void server.middlewares.use(fix),
  };
}

export default defineConfig({
  plugins: [htmlIncludes(), slashRedirect()],
  build: {
    target: "es2022",
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: {
        home: resolve(root, "index.html"),
        realtor: resolve(root, "realtor-engine/index.html"),
      },
    },
  },
});

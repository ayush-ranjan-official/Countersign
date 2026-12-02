import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type HtmlTagDescriptor, type Plugin } from "vite";

function socialPreview(): Plugin {
  let pageUrl: URL | undefined;
  let imageUrl = "/countersign-preview.jpg";

  return {
    name: "countersign-social-preview",
    configResolved({ mode, envDir, base }) {
      const env = loadEnv(mode, envDir, ["VITE_", "VERCEL_"]);
      const vercelHost = env.VITE_VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_PROJECT_PRODUCTION_URL;
      const siteUrl = env.VITE_SITE_URL?.trim() || (vercelHost ? `https://${vercelHost}` : undefined);
      if (siteUrl) {
        pageUrl = new URL(siteUrl);
        pageUrl.pathname = pageUrl.pathname.replace(/\/?$/, "/");
        pageUrl.search = "";
        pageUrl.hash = "";
        imageUrl = new URL("countersign-preview.jpg", pageUrl).href;
      } else {
        imageUrl = `${base}countersign-preview.jpg`;
      }
    },
    transformIndexHtml() {
      const alt = "Countersign’s landing page showing the digital bond trade walkthrough.";
      const tags: HtmlTagDescriptor[] = [
        ...(pageUrl ? [{ tag: "meta", attrs: { property: "og:url", content: pageUrl.href } }] : []),
        { tag: "meta", attrs: { property: "og:image", content: imageUrl } },
        { tag: "meta", attrs: { property: "og:image:type", content: "image/jpeg" } },
        { tag: "meta", attrs: { property: "og:image:width", content: "1200" } },
        { tag: "meta", attrs: { property: "og:image:height", content: "630" } },
        { tag: "meta", attrs: { property: "og:image:alt", content: alt } },
        { tag: "meta", attrs: { name: "twitter:image", content: imageUrl } },
        { tag: "meta", attrs: { name: "twitter:image:alt", content: alt } },
      ];
      return tags.map((tag) => ({ ...tag, injectTo: "head" }));
    },
  };
}

// The public REST APIs send no CORS headers, so the browser reaches them
// through the dev (and preview) server: /lcd-testnet and /lcd-mainnet are
// forwarded to each network's REST endpoint (see REST_PROXY in src/App.tsx).
// In production, serve the app behind a proxy that does the same.
const rest = (target: string) => ({
  target,
  changeOrigin: true,
  rewrite: (p: string) => p.replace(/^\/lcd-(testnet|mainnet)/, ""),
});
const proxy = {
  "/lcd-testnet": rest("https://api-testnet.qore.host"),
  "/lcd-mainnet": rest("https://api.qore.host"),
};

export default defineConfig({
  plugins: [react(), tailwindcss(), socialPreview()],
  server: { port: 5173, proxy },
  preview: { proxy },
  build: {
    rollupOptions: {
      // The app, plus the intro slides for the demo video (/intro.html, see docs/video/INTRO_SCRIPT.md).
      input: {
        main: "index.html",
        intro: "intro.html",
      },
    },
  },
});

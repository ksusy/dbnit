import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // server/src schemas import zod too: use the client copy so the build needs no server/node_modules
  resolve: { dedupe: ["zod"] },
  // each lab version lives in its own folder on GitHub Pages
  base: "/dbnit/lab-10/",
  // Dev only: the API looks same-origin, so the session cookie works without CORS
  server: { proxy: { "/api": process.env.VITE_PROXY_TARGET ?? "http://localhost:3000" } },
});

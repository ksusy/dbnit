import { defineConfig } from "vite";

export default defineConfig({
  // each lab version lives in its own folder on GitHub Pages
  base: "/dbnit/lab-06/",
  build: {
    rollupOptions: {
      input: {
        index: "index.html",
        catalog: "catalog.html",
        platforms: "platforms.html",
      },
    },
  },
});

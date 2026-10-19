import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // each lab version lives in its own folder on GitHub Pages
  base: "/dbnit/lab-07/",
});

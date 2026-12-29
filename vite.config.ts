import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Production is served from https://anveshas.github.io/Startify/ (GitHub Pages);
// local `npm run dev` stays at http://localhost:5173/
export default defineConfig(({ command }) => ({
  base: command === "build" ? "/Startify/" : "/",
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));

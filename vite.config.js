import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // Deux pages : l'application (index.html) et la page d'essai gratuit (essai.html)
      input: {
        main: resolve(__dirname, "index.html"),
        essai: resolve(__dirname, "essai.html"),
      },
    },
  },
});

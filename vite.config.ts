import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig(async () => ({
  plugins: [react()],

  // Prevent Vite from obscuring Rust errors
  clearScreen: false,

  server: {
    port: 5173,
    strictPort: true,   // fail fast if port is taken
    host: "0.0.0.0",   // required for Tauri mobile + dev
    watch: {
      // Watch for Tauri config changes
      ignored: ["**/src-tauri/**"],
    },
  },

  // Expose VITE_ and TAURI_ env vars to the frontend
  envPrefix: ["VITE_", "TAURI_"],

  build: {
    // Tauri v2 targets Chromium 105+ on all platforms
    target: "chrome105",
    // Don't minify for easier debugging in Tauri devtools (set true for prod)
    minify: "esbuild",
    // Avoid source maps in release builds (saves ~2MB)
    sourcemap: false,
    rollupOptions: {
      output: {
        // Manual code-splitting: split vendor chunks at route boundaries
        // This ensures each page only loads what it needs
        manualChunks: {
          react:   ["react", "react-dom"],
          router:  ["react-router-dom"],
          zustand: ["zustand"],
          motion:  ["framer-motion"],
          icons:   ["lucide-react"],
        },
      },
    },
  },
}));

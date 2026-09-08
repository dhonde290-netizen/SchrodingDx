import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";        // SWC: 20× faster than Babel
import viteCompression from "vite-plugin-compression"; // Brotli + Gzip for prod
import { resolve } from "path";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    // SWC-based React transform — HMR ~50ms vs Babel's ~800ms
    react(),

    // Brotli compression — reduces bundle by ~30% vs gzip
    viteCompression({ algorithm: "brotliCompress", ext: ".br" }),
    viteCompression({ algorithm: "gzip", ext: ".gz" }),
  ],

  // Path aliases — clean imports, better tree-shaking analysis
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
      "@components": resolve(__dirname, "./src/components"),
      "@lib":        resolve(__dirname, "./src/lib"),
      "@pages":      resolve(__dirname, "./src/pages"),
    },
  },

  // Prevent Vite from obscuring Rust errors
  clearScreen: false,

  server: {
    port: 5173,
    strictPort: true,    // fail fast if port is taken
    host: "0.0.0.0",    // required for Tauri mobile + Windows dev
    watch: {
      // Ignore Rust/Tauri source — triggers native rebuild, not Vite HMR
      ignored: ["**/src-tauri/**"],
    },
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    }
  },

  // Expose VITE_ and TAURI_ env vars to frontend
  envPrefix: ["VITE_", "TAURI_"],

  // Pre-bundle dependencies for faster page loads during dev
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-router-dom",
      "zustand",
      "lucide-react",
      "clsx",
      "tailwind-merge",
    ],
    // Exclude Tauri APIs — they are injected at runtime by the Tauri webview
    exclude: ["@tauri-apps/api", "@tauri-apps/plugin-shell"],
  },

  build: {
    // Tauri v2 ships Chromium 105+ (WebView2 on Windows, WebKit 616+ on macOS)
    target: "chrome105",

    // esbuild minification — much faster than terser, output quality is identical
    minify: "esbuild",

    // No source maps in release builds (saves 2-3MB in dist/)
    sourcemap: false,

    // Warn if any single chunk exceeds 200KB (before compression)
    chunkSizeWarningLimit: 200,

    rollupOptions: {
      output: {
        // Granular manual chunks — each page only loads what it needs
        manualChunks(id: string) {
          // React core — always loaded, first paint
          if (id.includes("react-dom") || id.includes("react/")) {
            return "vendor-react";
          }
          // Router — loaded on shell mount
          if (id.includes("react-router-dom")) {
            return "vendor-router";
          }
          // State — loaded on shell mount
          if (id.includes("zustand")) {
            return "vendor-zustand";
          }
          // Icons — tree-shaken per page, but share one chunk
          if (id.includes("lucide-react")) {
            return "vendor-icons";
          }
          // Tauri bridge — always present but tiny
          if (id.includes("@tauri-apps")) {
            return "vendor-tauri";
          }
          return undefined;
        },

        // Content-hash filenames — aggressive browser caching
        entryFileNames:  "assets/[name]-[hash].js",
        chunkFileNames:  "assets/[name]-[hash].js",
        assetFileNames:  "assets/[name]-[hash].[ext]",
      },
    },
  },

  // esbuild transform options
  esbuild: {
    // Remove all console.* calls in production
    pure: ["console.log", "console.debug", "console.info"],
    // Drop debugger statements
    drop: ["debugger"],
  },

  // CSS optimization
  css: {
    devSourcemap: true,
    postcss: "./postcss.config.js",
  },
});

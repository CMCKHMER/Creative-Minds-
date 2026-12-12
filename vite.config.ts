import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
// Note: vite-plugin-singlefile was removed so that React.lazy() can split
// heavy modals and the games route into separate chunks. A relative base
// keeps asset URLs correct on a GitHub Pages project subpath.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  // Live-preview hosts (Arena sandboxes and their derived subdomains) must be
  // allowed by name, or Vite answers 403 "Blocked request" and the preview
  // never loads. Allowing the e2b.app suffix keeps the dev server usable from
  // the preview pane without opening it to arbitrary hosts.
  server: {
    allowedHosts: [".e2b.app", "localhost", "127.0.0.1"],
  },
  preview: {
    allowedHosts: [".e2b.app", "localhost", "127.0.0.1"],
  },
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          // Keep feature-only SDKs OUT of the eager vendor chunk: Firebase
          // and PDF.js are dynamically imported by their routes/readers, while
          // confetti is only used by the student-demo modal. Rollup otherwise
          // honors manualChunks by pulling them into the always-loaded vendor
          // bundle, along with Firebase's transitive regex and IndexedDB libs.
          // Same for the 3D chess family (three.js + react-three-fiber + drei
          // + chess.js + helper packages): only the Brain Lounge cartridge
          // imports them, so they stay inside its lazy chunk.
          if (/[\\/](firebase|@firebase|@grpc|protobufjs|@protobufjs|@google|faye-websocket|pdfjs-dist|canvas-confetti|re2js|idb|three|@react-three|chess\.js|troika|maath|camera-controls|@use-gesture|its-fine|suspend-react|react-use-measure|zustand|stats-gl|stats\.js|meshline|bidi-js|glsl-noise|glsl-tokenizer|@monogrid|detect-gpu|three-mesh-bvh|tunnel-rat|fflate|draco3d|potpack|webgl-sdf|hls\.js|@mediapipe|use-sync-external-store|utility-types)/.test(id)) {
            return undefined;
          }
          return "vendor";
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});

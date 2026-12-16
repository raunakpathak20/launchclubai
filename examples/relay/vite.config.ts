import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Run from the LaunchCut root (uses its node_modules): npx vite --config examples/relay/vite.config.ts
export default defineConfig({ root: import.meta.dirname, plugins: [react()], server: { port: 5199 } });

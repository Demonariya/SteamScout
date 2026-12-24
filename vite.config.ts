import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
export default defineConfig({plugins:[react()],build:{outDir:"dist",emptyOutDir:true,rollupOptions:{input:{dashboard:resolve(__dirname,"index.html"),popup:resolve(__dirname,"popup.html"),"service-worker":resolve(__dirname,"src/background/service-worker.ts")},output:{entryFileNames:"[name].js"}}}});

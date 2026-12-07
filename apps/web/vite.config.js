import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vite";
export default defineConfig({
    plugins: [react(), tailwindcss()],
    resolve: {
        alias: {
            "@": path.resolve(import.meta.dirname, "./src"),
        },
        dedupe: ["react", "react-dom"],
    },
    server: {
        host: "0.0.0.0",
        port: 8080,
        strictPort: true,
        allowedHosts: true,
        proxy: {
            "/trpc": {
                target: "http://127.0.0.1:3000",
                changeOrigin: true,
            },
            "/api": {
                target: "http://127.0.0.1:3000",
                changeOrigin: true,
            },
        },
    },
    preview: {
        host: "0.0.0.0",
        port: 8080,
        strictPort: true,
        allowedHosts: true,
        proxy: {
            "/trpc": {
                target: "http://127.0.0.1:3000",
                changeOrigin: true,
            },
            "/api": {
                target: "http://127.0.0.1:3000",
                changeOrigin: true,
            },
        },
    },
});

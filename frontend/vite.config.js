import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development the frontend talks to the backend on port 8000 through this proxy.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": { target: "http://localhost:8000", ws: true, changeOrigin: true } } },
});

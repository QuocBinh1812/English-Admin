import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Lets VITE_API_URL=/api/v1 work here as well as behind nginx.
    proxy: { "/api/v1": "http://localhost:4000" },
  },
});

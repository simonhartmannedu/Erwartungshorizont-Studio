import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => ({
  base: mode === "development" ? "/" : "./",
  define: {
    __EWH_APP_MODE__: JSON.stringify(mode),
  },
  plugins: [react(), {
    name: "ewh-local-resource-policy",
    // Keep development HMR working. Script restrictions need a separate print-popup migration.
    transformIndexHtml: mode === "development" ? undefined : () => [{
      tag: "meta",
      attrs: {
        "http-equiv": "Content-Security-Policy",
        content: "object-src 'none'; base-uri 'self'; connect-src 'self'; font-src 'self'; img-src 'self' data: blob:; form-action 'none'",
      },
      injectTo: "head-prepend" as const,
    }],
  }],
  server: {
    watch: {
      ignored: [
        "**/.flatpak-builder/**",
        "**/dist/**",
      ],
    },
  },
}));

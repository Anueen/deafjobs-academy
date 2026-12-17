import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "backend",
    compatibilityDate: "2026-12-10",
    entrypoint,
    env: {
      FIREBASE_PROJECT_ID: bindings.text("deafjobs-academy"),
      FRONTEND_URL: bindings.text("http://localhost:5174"),

      FIREBASE_CLIENT_EMAIL: bindings.secret(),
      FIREBASE_PRIVATE_KEY: bindings.secret(),
    },
  },
});

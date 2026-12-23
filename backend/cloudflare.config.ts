import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "deafjobs-academy-api",
    compatibilityDate: "2026-12-10",
    entrypoint,

    env: {
      FIREBASE_PROJECT_ID: bindings.text("deafjobs-academy"),

      FRONTEND_URL: bindings.text(
        "https://academy.deafjobs.in,https://deafjobs-academy.web.app,https://deafjobs-academy.firebaseapp.com",
      ),
      FIREBASE_CLIENT_EMAIL: bindings.secret(),
      FIREBASE_PRIVATE_KEY: bindings.secret(),

      HOMEWORK_BUCKET: bindings.r2({
        name: "deafjobs-academy-homework",
      }),
    },
  },
});

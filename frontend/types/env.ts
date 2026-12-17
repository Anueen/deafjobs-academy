import type { JWTPayload } from "jose";

export type Env = {
  Bindings: {
    FIREBASE_PROJECT_ID: string;
    FRONTEND_URL: string;
  };

  Variables: {
    uid: string;
    token: JWTPayload;
  };
};

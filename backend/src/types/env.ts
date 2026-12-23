import type { JWTPayload } from "jose";

export type UserRole = "teacher" | "student";
export type UserProfile = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  sessionRevokedAt?: number;
};

export type Env = {
  Bindings: {
    FIREBASE_PROJECT_ID: string;
    FRONTEND_URL: string;
    FIREBASE_CLIENT_EMAIL: string;
    FIREBASE_PRIVATE_KEY: string;
    HOMEWORK_BUCKET: R2Bucket;

  };
  Variables: {
    uid: string;
    token: JWTPayload;
    idToken: string;
    profile: UserProfile;
  };
};

import { createMiddleware } from "hono/factory";
import { getUserProfile } from "../services/firestore";
import type { Env, UserRole } from "../types/env";

export const requireRole = (...allowedRoles: UserRole[]) =>
  createMiddleware<Env>(async (c, next) => {
    try {
      const profile = await getUserProfile(
        c.env.FIREBASE_PROJECT_ID,
        c.get("uid"),
        c.get("idToken"),
      );

      if (!profile || !profile.active) {
        return c.json({ message: "Account unavailable or disabled" }, 403);
      }

      if (!allowedRoles.includes(profile.role)) {
        return c.json({ message: "Access denied" }, 403);
      }
      const token = c.get("token");

      const authTime = Number(token.auth_time ?? 0);

      if (profile.sessionRevokedAt && authTime <= profile.sessionRevokedAt) {
        return c.json(
          {
            success: false,
            code: "SESSION_REVOKED",
            message: "Your session has expired. Please log in again.",
          },
          401,
        );
      }
      c.set("profile", profile);
    } catch (error) {
      console.error("Authorization error:", error);

      return c.json({ message: "Unable to verify user permissions" }, 500);
    }

    await next();
  });

import { createMiddleware } from "hono/factory";
import { createRemoteJWKSet, jwtVerify } from "jose";
import type { Env } from "../types/env";

const JWKS = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);

export const authMiddleware = createMiddleware<Env>(async (c, next) => {
  const authorization = c.req.header("Authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return c.json({ message: "Authentication required" }, 401);
  }

  const token = authorization.slice(7);
  const projectId = c.env.FIREBASE_PROJECT_ID;

  if (!projectId) {
    console.error("FIREBASE_PROJECT_ID is missing");

    return c.json({ message: "Server configuration error" }, 500);
  }

  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
      algorithms: ["RS256"],
      requiredClaims: ["exp", "iat", "sub", "auth_time"],
    });

    const now = Math.floor(Date.now() / 1000);

    if (
      !payload.sub ||
      payload.sub.length > 128 ||
      typeof payload.iat !== "number" ||
      payload.iat > now ||
      typeof payload.auth_time !== "number" ||
      payload.auth_time > now
    ) {
      return c.json({ message: "Invalid token" }, 401);
    }

    c.set("uid", payload.sub);
    c.set("token", payload);
    c.set("idToken", token);
  } catch {
    return c.json({ message: "Invalid or expired token" }, 401);
  }

  await next();
});

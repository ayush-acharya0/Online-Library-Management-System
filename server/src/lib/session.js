import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export function signSessionToken(userId) {
  return jwt.sign({ sub: userId }, env.JWT_SECRET, {
    expiresIn: env.SESSION_TTL_HOURS * 60 * 60,
  });
}

export function verifySessionToken(token) {
  return jwt.verify(token, env.JWT_SECRET);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: "lax",
    path: "/",
    maxAge: env.sessionTtlMs,
  };
}

export function clearSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: "lax",
    path: "/",
  };
}

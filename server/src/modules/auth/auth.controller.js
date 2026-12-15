import { env } from "../../config/env.js";
import {
  clearSessionCookieOptions,
  sessionCookieOptions,
  signSessionToken,
} from "../../lib/session.js";
import { toUserDto } from "../../utils/dto.js";
import { authenticateUser, registerStudent } from "./auth.service.js";

export async function register(req, res) {
  const user = await registerStudent(req.validated.body);
  res.status(201).json({ data: { user } });
}

export async function login(req, res) {
  const user = await authenticateUser(req.validated.body);
  const token = signSessionToken(user.id);
  res.cookie(env.COOKIE_NAME, token, sessionCookieOptions());
  res.json({ data: { user: toUserDto(user) } });
}

export async function logout(_req, res) {
  res.clearCookie(env.COOKIE_NAME, clearSessionCookieOptions());
  res.json({ data: { message: "Logged out successfully." } });
}

export async function me(req, res) {
  res.json({ data: { user: req.user } });
}

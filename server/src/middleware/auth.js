import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import { verifySessionToken } from "../lib/session.js";
import { ApiError } from "../utils/api-error.js";

export async function authenticate(req, _res, next) {
  try {
    const token = req.cookies?.[env.COOKIE_NAME];
    if (!token) {
      throw ApiError.unauthorized();
    }

    let payload;
    try {
      payload = verifySessionToken(token);
    } catch {
      throw ApiError.unauthorized("Your session has expired. Please log in again.");
    }

    if (!payload?.sub) {
      throw ApiError.unauthorized();
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, name: true, email: true, role: true },
    });

    if (!user) {
      throw ApiError.unauthorized("Your account could not be found.");
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

export function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden());
    }
    return next();
  };
}

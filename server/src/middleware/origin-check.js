import { env } from "../config/env.js";
import { ApiError } from "../utils/api-error.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function originCheck(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.get("origin");
  if (origin && origin !== env.CLIENT_ORIGIN) {
    return next(ApiError.forbidden("Request origin is not allowed."));
  }

  return next();
}

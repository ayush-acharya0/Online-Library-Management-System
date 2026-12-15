import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { env } from "../config/env.js";
import { ApiError } from "../utils/api-error.js";

function sendError(res, status, code, message, details) {
  return res.status(status).json({
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  });
}

export function notFoundHandler(req, _res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}

export function errorHandler(error, _req, res, _next) {
  if (error instanceof ApiError) {
    return sendError(res, error.status, error.code, error.message, error.details);
  }

  if (error instanceof ZodError) {
    return sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "The submitted data is invalid",
      error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    );
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return sendError(
        res,
        409,
        "DUPLICATE_RESOURCE",
        "A record with this value already exists.",
      );
    }
    if (error.code === "P2003") {
      return sendError(
        res,
        409,
        "REFERENCED_RECORD",
        "This operation conflicts with related records.",
      );
    }
    if (error.code === "P2025") {
      return sendError(res, 404, "NOT_FOUND", "The requested record was not found.");
    }
  }

  if (error?.type === "entity.parse.failed") {
    return sendError(res, 400, "INVALID_JSON", "The request body is not valid JSON.");
  }

  if (!env.isTest) {
    console.error("Unhandled error:", error);
  }

  return sendError(
    res,
    500,
    "INTERNAL_ERROR",
    "An unexpected error occurred. Please try again.",
  );
}

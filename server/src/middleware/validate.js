import { ApiError } from "../utils/api-error.js";

export function validate(schemas = {}) {
  return (req, _res, next) => {
    const validated = {};

    for (const key of ["body", "query", "params"]) {
      if (!schemas[key]) continue;

      const result = schemas[key].safeParse(req[key]);
      if (!result.success) {
        const details = result.error.issues.map((issue) => ({
          field: issue.path.join(".") || key,
          message: issue.message,
        }));
        return next(
          ApiError.badRequest("The submitted data is invalid", details),
        );
      }
      validated[key] = result.data;
    }

    req.validated = { ...req.validated, ...validated };
    return next();
  };
}

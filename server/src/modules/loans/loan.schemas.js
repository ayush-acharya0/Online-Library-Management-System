import { z } from "zod";
import { dateOnlySchema, paginationSchema, uuidSchema } from "../../utils/schemas.js";

export const issueLoanSchema = z.object({
  requestId: uuidSchema,
  dueDate: dateOnlySchema.optional(),
});

export const loanParamsSchema = z.object({
  id: uuidSchema,
});

export const loanListQuerySchema = paginationSchema.extend({
  status: z.enum(["ACTIVE", "RETURNED"]).optional(),
  studentId: uuidSchema.optional(),
});

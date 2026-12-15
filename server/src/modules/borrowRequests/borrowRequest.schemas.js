import { z } from "zod";
import { paginationSchema, uuidSchema } from "../../utils/schemas.js";

export const createBorrowRequestSchema = z.object({
  bookId: uuidSchema,
});

export const borrowRequestParamsSchema = z.object({
  id: uuidSchema,
});

export const borrowRequestListQuerySchema = paginationSchema.extend({
  status: z
    .enum(["PENDING", "APPROVED", "REJECTED", "CANCELLED", "FULFILLED"])
    .optional(),
  studentId: uuidSchema.optional(),
  bookId: uuidSchema.optional(),
});

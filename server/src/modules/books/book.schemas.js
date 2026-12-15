import { z } from "zod";
import { paginationSchema, uuidSchema } from "../../utils/schemas.js";

const bookFields = {
  title: z.string().trim().min(1, "Title is required").max(255),
  author: z.string().trim().min(1, "Author is required").max(255),
  isbn: z.string().trim().min(1, "ISBN is required").max(32),
  publisher: z.string().trim().min(1, "Publisher is required").max(255),
  category: z.string().trim().min(1, "Category is required").max(100),
  quantity: z.coerce
    .number()
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .max(1000),
};

export const createBookSchema = z.object(bookFields);

export const updateBookSchema = z
  .object(bookFields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required",
  });

export const bookParamsSchema = z.object({ id: uuidSchema });

export const bookListQuerySchema = paginationSchema.extend({
  search: z.preprocess(
    (value) => (value === "" || value === null ? undefined : value),
    z.string().trim().max(200).optional(),
  ),
  category: z.preprocess(
    (value) => (value === "" || value === null ? undefined : value),
    z.string().trim().max(100).optional(),
  ),
  availability: z.enum(["all", "available", "unavailable"]).default("all"),
});

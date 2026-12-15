import { z } from "zod";
import { paginationSchema, uuidSchema } from "../../utils/schemas.js";

export const studentListQuerySchema = paginationSchema.extend({
  search: z.preprocess(
    (value) => (value === "" || value === null ? undefined : value),
    z.string().trim().max(200).optional(),
  ),
});

export const studentParamsSchema = z.object({ id: uuidSchema });

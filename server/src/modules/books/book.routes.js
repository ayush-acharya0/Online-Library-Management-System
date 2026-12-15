import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import {
  getBookById,
  getBooks,
  getCategories,
  postBook,
  putBook,
  removeBook,
} from "./book.controller.js";
import {
  bookListQuerySchema,
  bookParamsSchema,
  createBookSchema,
  updateBookSchema,
} from "./book.schemas.js";

const router = Router();

router.use(authenticate);

router.get("/", validate({ query: bookListQuerySchema }), getBooks);
router.get("/categories", getCategories);
router.get("/:id", validate({ params: bookParamsSchema }), getBookById);

router.post(
  "/",
  authorize("LIBRARIAN"),
  validate({ body: createBookSchema }),
  postBook,
);
router.put(
  "/:id",
  authorize("LIBRARIAN"),
  validate({ params: bookParamsSchema, body: updateBookSchema }),
  putBook,
);
router.delete(
  "/:id",
  authorize("LIBRARIAN"),
  validate({ params: bookParamsSchema }),
  removeBook,
);

export default router;

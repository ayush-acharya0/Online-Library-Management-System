import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { getStudentById, getStudents } from "./student.controller.js";
import {
  studentListQuerySchema,
  studentParamsSchema,
} from "./student.schemas.js";

const router = Router();

router.use(authenticate, authorize("LIBRARIAN"));

router.get("/", validate({ query: studentListQuerySchema }), getStudents);
router.get(
  "/:id",
  validate({ params: studentParamsSchema }),
  getStudentById,
);

export default router;

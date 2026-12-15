import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.js";
import {
  getLibrarianDashboardData,
  getStudentDashboardData,
} from "./dashboard.controller.js";

const router = Router();

router.use(authenticate);

router.get("/student", authorize("STUDENT"), getStudentDashboardData);
router.get("/librarian", authorize("LIBRARIAN"), getLibrarianDashboardData);

export default router;

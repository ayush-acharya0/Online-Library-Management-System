import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import {
  getLoans,
  getOverdueLoans,
  postIssueLoan,
  postReturnLoan,
} from "./loan.controller.js";
import {
  issueLoanSchema,
  loanListQuerySchema,
  loanParamsSchema,
} from "./loan.schemas.js";
import { paginationSchema } from "../../utils/schemas.js";

const router = Router();

router.use(authenticate);

router.get("/", validate({ query: loanListQuerySchema }), getLoans);
router.get(
  "/overdue",
  authorize("LIBRARIAN"),
  validate({ query: paginationSchema }),
  getOverdueLoans,
);

router.post(
  "/issue",
  authorize("LIBRARIAN"),
  validate({ body: issueLoanSchema }),
  postIssueLoan,
);

router.post(
  "/:id/return",
  authorize("LIBRARIAN"),
  validate({ params: loanParamsSchema }),
  postReturnLoan,
);

export default router;

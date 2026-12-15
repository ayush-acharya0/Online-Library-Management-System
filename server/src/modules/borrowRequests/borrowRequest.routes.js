import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import {
  approveRequest,
  cancelRequest,
  getBorrowRequests,
  postBorrowRequest,
  rejectRequest,
} from "./borrowRequest.controller.js";
import {
  borrowRequestListQuerySchema,
  borrowRequestParamsSchema,
  createBorrowRequestSchema,
} from "./borrowRequest.schemas.js";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  validate({ query: borrowRequestListQuerySchema }),
  getBorrowRequests,
);

router.post(
  "/",
  authorize("STUDENT"),
  validate({ body: createBorrowRequestSchema }),
  postBorrowRequest,
);

router.patch(
  "/:id/approve",
  authorize("LIBRARIAN"),
  validate({ params: borrowRequestParamsSchema }),
  approveRequest,
);

router.patch(
  "/:id/reject",
  authorize("LIBRARIAN"),
  validate({ params: borrowRequestParamsSchema }),
  rejectRequest,
);

router.patch(
  "/:id/cancel",
  authorize("STUDENT"),
  validate({ params: borrowRequestParamsSchema }),
  cancelRequest,
);

export default router;

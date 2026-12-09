import { Router } from "express";

import {
  createEnrollment,
  getMyEnrollments,
  getEnrollmentById,
  getAllEnrollments,
  updateEnrollmentStatus,
} from "../controllers/enrollment.controller.js";

import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  authorize("STUDENT"),
  createEnrollment
);

router.get(
  "/my",
  authorize("STUDENT"),
  getMyEnrollments
);

router.get(
  "/",
  authorize("ADMIN"),
  getAllEnrollments
);

router.get(
  "/:id",
  authorize("STUDENT", "ADMIN"),
  getEnrollmentById
);

router.patch(
  "/:id/status",
  authorize("ADMIN"),
  updateEnrollmentStatus
);

export default router;
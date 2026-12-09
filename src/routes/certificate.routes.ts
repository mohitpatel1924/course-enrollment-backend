import { Router } from "express";

import {
  createCertificate,
  getMyCertificates,
  getAllCertificates,
  getCertificateById,
  downloadCertificate,
} from "../controllers/certificate.controller.js";

import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  authorize("STUDENT", "ADMIN"),
  createCertificate
);

router.get(
  "/my",
  authorize("STUDENT"),
  getMyCertificates
);

router.get(
  "/",
  authorize("ADMIN"),
  getAllCertificates
);

router.get(
  "/:id/download",
  authorize("STUDENT", "ADMIN"),
  downloadCertificate
);

router.get(
  "/:id",
  authorize("STUDENT", "ADMIN"),
  getCertificateById
);

export default router;
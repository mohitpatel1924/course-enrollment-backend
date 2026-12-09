import { Router } from "express";

import {
  createService,
  getAllServices,
  getServiceById,
  updateService,
  deleteService,
} from "../controllers/service.controller.js";

import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";

const router = Router();

router.get("/", getAllServices);
router.get("/:id", getServiceById);

router.post("/", authenticate, authorize("ADMIN"), createService);

router.patch("/:id", authenticate, authorize("ADMIN"), updateService);

router.delete("/:id", authenticate, authorize("ADMIN"), deleteService);

export default router;
import { Router } from "express";

import {
  createCoupon,
  getAllCoupons,
  getCouponById,
  updateCoupon,
  deleteCoupon,
  validateCoupon,
} from "../controllers/coupon.controller.js";

import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";

const router = Router();

router.use(authenticate);

router.post(
  "/validate",
  authorize("STUDENT"),
  validateCoupon
);

router.post(
  "/",
  authorize("ADMIN"),
  createCoupon
);

router.get(
  "/",
  authorize("ADMIN"),
  getAllCoupons
);

router.get(
  "/:id",
  authorize("ADMIN"),
  getCouponById
);

router.patch(
  "/:id",
  authorize("ADMIN"),
  updateCoupon
);

router.delete(
  "/:id",
  authorize("ADMIN"),
  deleteCoupon
);

export default router;
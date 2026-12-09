import type { Request, Response } from "express";
import * as couponService from "../services/coupon.service.js";

import {
  createCouponSchema,
  updateCouponSchema,
  couponIdSchema,
  couponQuerySchema,
  validateCouponSchema,
} from "../validators/coupon.validator.js";

export async function createCoupon(
  req: Request,
  res: Response
) {
  const data = createCouponSchema.parse(req.body);

  const coupon = await couponService.createCoupon(data);

  res.status(201).json({
    success: true,
    message: "Coupon created successfully",
    data: coupon,
  });
}

export async function getAllCoupons(
  req: Request,
  res: Response
) {
  const query = couponQuerySchema.parse(req.query);

  const result = await couponService.getAllCoupons(query);

  res.status(200).json({
    success: true,
    data: result.coupons,
    pagination: result.pagination,
  });
}

export async function getCouponById(
  req: Request,
  res: Response
) {
  const { id } = couponIdSchema.parse(req.params);

  const coupon = await couponService.getCouponById(id);

  res.status(200).json({
    success: true,
    data: coupon,
  });
}

export async function updateCoupon(
  req: Request,
  res: Response
) {
  const { id } = couponIdSchema.parse(req.params);
  const data = updateCouponSchema.parse(req.body);

  const coupon = await couponService.updateCoupon(id, data);

  res.status(200).json({
    success: true,
    message: "Coupon updated successfully",
    data: coupon,
  });
}

export async function deleteCoupon(
  req: Request,
  res: Response
) {
  const { id } = couponIdSchema.parse(req.params);

  const result = await couponService.deleteCoupon(id);

  res.status(200).json({
    success: true,
    message: result.message,
  });
}

export async function validateCoupon(
  req: Request,
  res: Response
) {
  const data = validateCouponSchema.parse(req.body);

  const result = await couponService.validateCoupon(data);

  res.status(200).json({
    success: true,
    message: "Coupon is valid",
    data: result,
  });
}
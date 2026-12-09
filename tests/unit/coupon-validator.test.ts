import { describe, it, expect } from "vitest";
import {
  createCouponSchema,
  updateCouponSchema,
  validateCouponSchema,
} from "../../src/validators/coupon.validator.js";

describe("Coupon validation", () => {
  const validCoupon = {
    code: "WELCOME10",
    discountType: "PERCENTAGE",
    discountValue: 10,
    startsAt: "2026-12-01T00:00:00Z",
    expiresAt: "2027-12-31T23:59:59Z",
  };

  it("accepts a valid coupon", () => {
    expect(
      createCouponSchema.safeParse(validCoupon).success
    ).toBe(true);
  });

  it("rejects a percentage greater than 100", () => {
    const result = createCouponSchema.safeParse({
      ...validCoupon,
      discountValue: 150,
    });

    expect(result.success).toBe(false);
  });

  it("rejects negative discount values", () => {
    const result = createCouponSchema.safeParse({
      ...validCoupon,
      discountValue: -10,
    });

    expect(result.success).toBe(false);
  });

  it("rejects a zero discount value", () => {
    const result = createCouponSchema.safeParse({
      ...validCoupon,
      discountValue: 0,
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid coupon dates", () => {
    const result = createCouponSchema.safeParse({
      ...validCoupon,
      expiresAt: "2025-01-01T00:00:00Z",
    });

    expect(result.success).toBe(false);
  });

  it("rejects a zero usage limit", () => {
    const result = createCouponSchema.safeParse({
      ...validCoupon,
      usageLimit: 0,
    });

    expect(result.success).toBe(false);
  });

  it("normalizes coupon codes to uppercase", () => {
    const result = createCouponSchema.parse({
      ...validCoupon,
      code: "welcome10",
    });

    expect(result.code).toBe("WELCOME10");
  });

  it("rejects an empty update request", () => {
    expect(updateCouponSchema.safeParse({}).success).toBe(false);
  });

  it("accepts a valid partial update", () => {
    expect(
      updateCouponSchema.safeParse({
        discountValue: 20,
      }).success
    ).toBe(true);
  });

  it("rejects invalid course IDs", () => {
    const result = validateCouponSchema.safeParse({
      code: "WELCOME10",
      courseId: "invalid-id",
    });

    expect(result.success).toBe(false);
  });
});
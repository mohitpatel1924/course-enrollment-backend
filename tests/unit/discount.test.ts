import { describe, it, expect } from "vitest";
import { Prisma } from "../../src/generated/prisma/client.js";
import { calculateDiscount } from "../../src/utils/discount.js";

const decimal = (value: number) => new Prisma.Decimal(value);

describe("Discount calculation", () => {
  it("calculates a percentage discount", () => {
    const result = calculateDiscount({
      originalPrice: decimal(5000),
      discountType: "PERCENTAGE",
      discountValue: decimal(10),
    });

    expect(result.discount.toNumber()).toBe(500);
    expect(result.finalPrice.toNumber()).toBe(4500);
  });

  it("calculates a fixed discount", () => {
    const result = calculateDiscount({
      originalPrice: decimal(3000),
      discountType: "FIXED",
      discountValue: decimal(500),
    });

    expect(result.discount.toNumber()).toBe(500);
    expect(result.finalPrice.toNumber()).toBe(2500);
  });

  it("applies the maximum discount limit", () => {
    const result = calculateDiscount({
      originalPrice: decimal(5000),
      discountType: "PERCENTAGE",
      discountValue: decimal(50),
      maxDiscount: decimal(300),
    });

    expect(result.discount.toNumber()).toBe(300);
    expect(result.finalPrice.toNumber()).toBe(4700);
  });

  it("prevents the final price from becoming negative", () => {
    const result = calculateDiscount({
      originalPrice: decimal(500),
      discountType: "FIXED",
      discountValue: decimal(1000),
    });

    expect(result.discount.toNumber()).toBe(500);
    expect(result.finalPrice.toNumber()).toBe(0);
  });

  it("supports a 100 percent discount", () => {
    const result = calculateDiscount({
      originalPrice: decimal(2000),
      discountType: "PERCENTAGE",
      discountValue: decimal(100),
    });

    expect(result.finalPrice.toNumber()).toBe(0);
  });

  it("rejects percentages greater than 100", () => {
    expect(() =>
      calculateDiscount({
        originalPrice: decimal(1000),
        discountType: "PERCENTAGE",
        discountValue: decimal(150),
      })
    ).toThrow();
  });

  it("rejects negative discount values", () => {
    expect(() =>
      calculateDiscount({
        originalPrice: decimal(1000),
        discountType: "FIXED",
        discountValue: decimal(-100),
      })
    ).toThrow();
  });

  it("rejects negative original prices", () => {
    expect(() =>
      calculateDiscount({
        originalPrice: decimal(-1000),
        discountType: "FIXED",
        discountValue: decimal(100),
      })
    ).toThrow();
  });

  it("rounds discount amounts to two decimal places", () => {
    const result = calculateDiscount({
      originalPrice: decimal(999),
      discountType: "PERCENTAGE",
      discountValue: decimal(12.5),
    });

    expect(result.discount.toFixed(2)).toBe("124.88");
    expect(result.finalPrice.toFixed(2)).toBe("874.12");
  });

  it("handles free courses", () => {
    const result = calculateDiscount({
      originalPrice: decimal(0),
      discountType: "FIXED",
      discountValue: decimal(100),
    });

    expect(result.discount.toNumber()).toBe(0);
    expect(result.finalPrice.toNumber()).toBe(0);
  });
});
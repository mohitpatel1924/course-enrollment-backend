import { Prisma } from "../generated/prisma/client.js";
import type { DiscountType } from "../generated/prisma/enums.js";
import { ApiError } from "./api-error.js";

interface DiscountInput {
  originalPrice: Prisma.Decimal;
  discountType: DiscountType;
  discountValue: Prisma.Decimal;
  maxDiscount?: Prisma.Decimal | null;
}

export function calculateDiscount(input: DiscountInput) {
  const {
    originalPrice,
    discountType,
    discountValue,
    maxDiscount,
  } = input;

  if (!originalPrice.isFinite() || originalPrice.lessThan(0)) {
    throw new ApiError(400, "Invalid original price");
  }

  if (
    !discountValue.isFinite() ||
    discountValue.lessThanOrEqualTo(0)
  ) {
    throw new ApiError(400, "Invalid discount value");
  }

  if (
    maxDiscount != null &&
    (!maxDiscount.isFinite() || maxDiscount.lessThan(0))
  ) {
    throw new ApiError(400, "Invalid maximum discount");
  }

  let discount: Prisma.Decimal;

  if (discountType === "PERCENTAGE") {
    if (discountValue.greaterThan(100)) {
      throw new ApiError(
        400,
        "Percentage discount cannot exceed 100"
      );
    }

    discount = originalPrice
      .mul(discountValue)
      .div(100);
  } else {
    discount = discountValue;
  }

  if (
    maxDiscount != null &&
    discount.greaterThan(maxDiscount)
  ) {
    discount = maxDiscount;
  }

  if (discount.greaterThan(originalPrice)) {
    discount = originalPrice;
  }

  discount = discount.toDecimalPlaces(
    2,
    Prisma.Decimal.ROUND_HALF_UP
  );

  const finalPrice = originalPrice
    .minus(discount)
    .toDecimalPlaces(2);

  return {
    originalPrice,
    discount,
    finalPrice,
  };
}
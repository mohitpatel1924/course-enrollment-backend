import { prisma } from "../config/database.js";
import { Prisma } from "../generated/prisma/client.js";
import { ApiError } from "../utils/api-error.js";
import { calculateDiscount } from "../utils/discount.js";

import type {
  CreateCouponInput,
  UpdateCouponInput,
  CouponQueryInput,
  ValidateCouponInput,
} from "../validators/coupon.validator.js";

async function checkCourse(courseId: string) {
  const course = await prisma.course.findFirst({
    where: {
      id: courseId,
      isActive: true,
    },
    select: {
      id: true,
    },
  });

  if (!course) {
    throw new ApiError(404, "Active course not found");
  }
}

function toDecimal(value: number | null | undefined) {
  return value == null
    ? null
    : new Prisma.Decimal(value);
}

const courseDetails = {
  select: {
    id: true,
    title: true,
    slug: true,
    price: true,
    isActive: true,
  },
} as const;
export async function createCoupon(data: CreateCouponInput) {
  const existingCoupon = await prisma.coupon.findUnique({
    where: {
      code: data.code,
    },
  });

  if (existingCoupon) {
    throw new ApiError(409, "Coupon code already exists");
  }

  if (data.courseId) {
    await checkCourse(data.courseId);
  }

  try {
    return await prisma.coupon.create({
      data: {
        code: data.code,
        discountType: data.discountType,
        discountValue: new Prisma.Decimal(data.discountValue),

        minPurchase: toDecimal(data.minPurchase),
        maxDiscount: toDecimal(data.maxDiscount),

        usageLimit: data.usageLimit ?? null,
        usedCount: 0,

        startsAt: new Date(data.startsAt),
        expiresAt: new Date(data.expiresAt),

        courseId: data.courseId ?? null,
        isActive: data.isActive ?? true,
      },

      include: {
        course: courseDetails,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ApiError(409, "Coupon code already exists");
    }

    throw error;
  }
}
export async function getAllCoupons(query: CouponQueryInput) {
  const {
    page,
    limit,
    search,
    isActive,
    discountType,
    courseId,
  } = query;

  const where: Prisma.CouponWhereInput = {};

  if (search) {
    where.code = {
      contains: search,
      mode: "insensitive",
    };
  }

  if (isActive !== undefined) {
    where.isActive = isActive;
  }

  if (discountType) {
    where.discountType = discountType;
  }

  if (courseId) {
    where.courseId = courseId;
  }

  const [coupons, total] = await prisma.$transaction([
    prisma.coupon.findMany({
      where,

      skip: (page - 1) * limit,
      take: limit,

      orderBy: [
        { createdAt: "desc" },
        { id: "asc" },
      ],

      include: {
        course: courseDetails,
      },
    }),

    prisma.coupon.count({ where }),
  ]);

  return {
    coupons,

    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
}
export async function getCouponById(id: string) {
  const coupon = await prisma.coupon.findUnique({
    where: { id },

    include: {
      course: courseDetails,

      _count: {
        select: {
          redemptions: true,
        },
      },
    },
  });

  if (!coupon) {
    throw new ApiError(404, "Coupon not found");
  }

  return coupon;
}
export async function updateCoupon(
  id: string,
  data: UpdateCouponInput
) {
  if (data.courseId) {
    await checkCourse(data.courseId);
  }

  try {
    return await prisma.$transaction(
      async (tx) => {
        const coupon = await tx.coupon.findUnique({
          where: { id },
        });

        if (!coupon) {
          throw new ApiError(404, "Coupon not found");
        }

        const discountType =
          data.discountType ?? coupon.discountType;

        const discountValue =
          data.discountValue !== undefined
            ? new Prisma.Decimal(data.discountValue)
            : coupon.discountValue;

        const startsAt =
          data.startsAt !== undefined
            ? new Date(data.startsAt)
            : coupon.startsAt;

        const expiresAt =
          data.expiresAt !== undefined
            ? new Date(data.expiresAt)
            : coupon.expiresAt;

        const usageLimit =
          data.usageLimit !== undefined
            ? data.usageLimit
            : coupon.usageLimit;

        if (
          discountType === "PERCENTAGE" &&
          discountValue.greaterThan(100)
        ) {
          throw new ApiError(
            400,
            "Percentage discount cannot exceed 100"
          );
        }

        if (expiresAt <= startsAt) {
          throw new ApiError(
            400,
            "Expiration date must be after the start date"
          );
        }

        if (
          usageLimit !== null &&
          usageLimit < coupon.usedCount
        ) {
          throw new ApiError(
            400,
            "Usage limit cannot be less than existing usage count"
          );
        }

        if (data.code && data.code !== coupon.code) {
          const existingCoupon = await tx.coupon.findUnique({
            where: {
              code: data.code,
            },
          });

          if (existingCoupon) {
            throw new ApiError(
              409,
              "Coupon code already exists"
            );
          }
        }

        const updates: Prisma.CouponUncheckedUpdateInput = {
          code: data.code,
          discountType,
          discountValue,
          startsAt,
          expiresAt,
          usageLimit,
          isActive: data.isActive,
        };

        if (data.minPurchase !== undefined) {
          updates.minPurchase = toDecimal(data.minPurchase);
        }

        if (data.maxDiscount !== undefined) {
          updates.maxDiscount = toDecimal(data.maxDiscount);
        }

        if (data.courseId !== undefined) {
          updates.courseId = data.courseId;
        }

        return tx.coupon.update({
          where: { id },
          data: updates,

          include: {
            course: courseDetails,
          },
        });
      },
      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.Serializable,
      }
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        throw new ApiError(409, "Coupon code already exists");
      }

      if (error.code === "P2034") {
        throw new ApiError(
          409,
          "Coupon was modified by another request. Please retry."
        );
      }
    }

    throw error;
  }
}
export async function deleteCoupon(id: string) {
  const result = await prisma.coupon.updateMany({
    where: {
      id,
      isActive: true,
    },

    data: {
      isActive: false,
    },
  });

  if (result.count === 0) {
    throw new ApiError(404, "Active coupon not found");
  }

  return {
    message: "Coupon deactivated successfully",
  };
}
export async function getEligibleCoupon(
  db: Prisma.TransactionClient,
  code: string,
  courseId: string,
  originalPrice: Prisma.Decimal
) {
  const coupon = await db.coupon.findUnique({
    where: {
      code: code.trim().toUpperCase(),
    },
  });

  if (!coupon) {
    throw new ApiError(404, "Coupon not found");
  }

  if (!coupon.isActive) {
    throw new ApiError(400, "Coupon is inactive");
  }

  const now = new Date();

  if (now < coupon.startsAt) {
    throw new ApiError(400, "Coupon is not active yet");
  }

  if (now >= coupon.expiresAt) {
    throw new ApiError(400, "Coupon has expired");
  }

  if (
    coupon.usageLimit !== null &&
    coupon.usedCount >= coupon.usageLimit
  ) {
    throw new ApiError(409, "Coupon usage limit reached");
  }

  if (
    coupon.courseId !== null &&
    coupon.courseId !== courseId
  ) {
    throw new ApiError(
      400,
      "Coupon is not applicable to this course"
    );
  }

  if (
    coupon.minPurchase !== null &&
    originalPrice.lessThan(coupon.minPurchase)
  ) {
    throw new ApiError(
      400,
      `Minimum purchase of ${coupon.minPurchase.toFixed(2)} is required`
    );
  }

  const pricing = calculateDiscount({
    originalPrice,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    maxDiscount: coupon.maxDiscount,
  });

  return {
    coupon,
    ...pricing,
  };
}
export async function validateCoupon(
  data: ValidateCouponInput
) {
  return prisma.$transaction(
    async (tx) => {
      const course = await tx.course.findFirst({
        where: {
          id: data.courseId,
          isActive: true,
        },

        select: {
          id: true,
          title: true,
          price: true,
        },
      });

      if (!course) {
        throw new ApiError(
          404,
          "Course not found or unavailable"
        );
      }

      const result = await getEligibleCoupon(
        tx,
        data.code,
        course.id,
        course.price
      );

      return {
        valid: true,

        coupon: {
          code: result.coupon.code,
          discountType: result.coupon.discountType,
          discountValue: result.coupon.discountValue,
          expiresAt: result.coupon.expiresAt,
        },

        course: {
          id: course.id,
          title: course.title,
        },

        originalPrice: result.originalPrice,
        discount: result.discount,
        finalPrice: result.finalPrice,
      };
    },
    {
      isolationLevel:
        Prisma.TransactionIsolationLevel.RepeatableRead,
    }
  );
}
export async function redeemCoupon(
  tx: Prisma.TransactionClient,
  couponId: string,
  enrollmentId: string,
  discountAmount: Prisma.Decimal
) {
  const coupon = await tx.coupon.findUnique({
    where: {
      id: couponId,
    },
  });

  if (!coupon) {
    throw new ApiError(404, "Coupon not found");
  }

  const now = new Date();

  const result = await tx.coupon.updateMany({
    where: {
      id: couponId,
      isActive: true,

      startsAt: {
        lte: now,
      },

      expiresAt: {
        gt: now,
      },

      usedCount: {
        lt: coupon.usageLimit ?? 2147483647,
      },
    },

    data: {
      usedCount: {
        increment: 1,
      },
    },
  });

  if (result.count === 0) {
    throw new ApiError(
      409,
      "Coupon is no longer available"
    );
  }

  return tx.couponRedemption.create({
    data: {
      couponId,
      enrollmentId,
      discountAmount,
    },
  });
}
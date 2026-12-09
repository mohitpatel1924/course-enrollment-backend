import { z } from "zod";

const moneySchema = z
  .number()
  .finite()
  .min(0)
  .max(9999999999.99)
  .multipleOf(0.01);

const couponCodeSchema = z
  .string()
  .trim()
  .min(3, "Coupon code must contain at least 3 characters")
  .max(50)
  .toUpperCase()
  .regex(
    /^[A-Z0-9_-]+$/,
    "Coupon code contains invalid characters"
  );

const couponFields = z.object({
  code: couponCodeSchema,

  discountType: z.enum(["PERCENTAGE", "FIXED"]),

  discountValue: moneySchema.refine(
    (value) => value > 0,
    "Discount must be greater than zero"
  ),

  minPurchase: moneySchema.nullable().optional(),

  maxDiscount: moneySchema.nullable().optional(),

  usageLimit: z
    .number()
    .int()
    .min(1)
    .max(2147483647)
    .nullable()
    .optional(),

  startsAt: z.string().datetime({ offset: true }),

  expiresAt: z.string().datetime({ offset: true }),

  courseId: z
    .string()
    .uuid("Invalid course ID")
    .nullable()
    .optional(),

  isActive: z.boolean().optional(),
}).strict();

export const createCouponSchema = couponFields
  .superRefine((data, ctx) => {
    if (
      data.discountType === "PERCENTAGE" &&
      data.discountValue > 100
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["discountValue"],
        message: "Percentage discount cannot exceed 100",
      });
    }

    if (
      new Date(data.expiresAt) <= new Date(data.startsAt)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["expiresAt"],
        message: "Expiration date must be after the start date",
      });
    }
  });

export const updateCouponSchema = couponFields
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one field to update"
  );

export const couponIdSchema = z.object({
  id: z.string().uuid("Invalid coupon ID"),
});

export const validateCouponSchema = z.object({
  code: couponCodeSchema,
  courseId: z.string().uuid("Invalid course ID"),
}).strict();

export const couponQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  search: z.string().trim().max(50).optional(),

  isActive: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),

  discountType: z.enum(["PERCENTAGE", "FIXED"]).optional(),

  courseId: z.string().uuid().optional(),
}).strict();

export type CreateCouponInput =
  z.infer<typeof createCouponSchema>;

export type UpdateCouponInput =
  z.infer<typeof updateCouponSchema>;

export type ValidateCouponInput =
  z.infer<typeof validateCouponSchema>;

export type CouponQueryInput =
  z.infer<typeof couponQuerySchema>;
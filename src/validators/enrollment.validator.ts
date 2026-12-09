import { z } from "zod";

const enrollmentStatuses = [
  "PENDING",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
] as const;

export const createEnrollmentSchema = z.object({
  courseId: z.string().uuid("Invalid course ID"),

  couponCode: z.string()
    .trim()
    .min(1)
    .max(50)
    .toUpperCase()
    .optional(),
}).strict();

export const enrollmentIdSchema = z.object({
  id: z.string().uuid("Invalid enrollment ID"),
});

export const updateEnrollmentStatusSchema = z.object({
  status: z.enum(enrollmentStatuses),

  remarks: z.string()
    .trim()
    .min(1)
    .max(500)
    .optional(),
}).strict();

export const enrollmentQuerySchema = z.object({
  page: z.coerce.number()
    .int()
    .min(1)
    .max(100000)
    .default(1),

  limit: z.coerce.number()
    .int()
    .min(1)
    .max(100)
    .default(10),

  status: z.enum(enrollmentStatuses).optional(),

  courseId: z.string()
    .uuid("Invalid course ID")
    .optional(),
}).strict();

export type CreateEnrollmentInput =
  z.infer<typeof createEnrollmentSchema>;

export type UpdateEnrollmentStatusInput =
  z.infer<typeof updateEnrollmentStatusSchema>;

export type EnrollmentQueryInput =
  z.infer<typeof enrollmentQuerySchema>;
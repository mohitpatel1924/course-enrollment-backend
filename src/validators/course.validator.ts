import { z } from "zod";

// Course creation validation
export const createCourseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must contain at least 3 characters")
    .max(150, "Title cannot exceed 150 characters"),

  description: z
    .string()
    .trim()
    .min(10, "Description must contain at least 10 characters")
    .max(5000, "Description is too long"),

  price: z
    .number()
    .finite()
    .min(0, "Price cannot be negative")
    .max(9999999999.99)
    .multipleOf(0.01, "Price can have at most two decimal places"),

  duration: z
    .number()
    .int("Duration must be a whole number")
    .min(1, "Duration must be at least 1 day")
    .max(3650, "Duration is too long"),

  isActive: z.boolean().default(true),

}).strict();

// Course update validation
export const updateCourseSchema = createCourseSchema
  .partial()
  .extend({
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided"
  );

// Course ID validation
export const courseIdSchema = z.object({
  id: z.string().uuid("Invalid course ID"),
});

// Course listing and filtering validation
export const courseQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1)
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(10),

  search: z.string().trim().max(150).optional(),

  minPrice: z.coerce.number().min(0).optional(),

  maxPrice: z.coerce.number().min(0).optional(),

  sortBy: z
    .enum(["title", "price", "duration", "createdAt"])
    .default("createdAt"),

  sortOrder: z
    .enum(["asc", "desc"])
    .default("desc"),

}).strict().refine(
  (data) =>
    data.minPrice === undefined ||
    data.maxPrice === undefined ||
    data.minPrice <= data.maxPrice,
  "Minimum price cannot exceed maximum price"
);

// TypeScript types
export type CreateCourseInput = z.infer<
  typeof createCourseSchema
>;

export type UpdateCourseInput = z.infer<
  typeof updateCourseSchema
>;

export type CourseQueryInput = z.infer<
  typeof courseQuerySchema
>;
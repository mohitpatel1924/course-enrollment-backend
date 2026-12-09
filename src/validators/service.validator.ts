import { z } from "zod";

export const createServiceSchema = z.object({
  title: z.string().trim().min(3).max(150),

  description: z.string().trim().min(10).max(5000),

  price: z.number()
    .finite()
    .min(0)
    .max(9999999999.99)
    .multipleOf(0.01)
    .nullable()
    .optional(),

  isActive: z.boolean().optional(),
}).strict();

export const updateServiceSchema = createServiceSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one field to update"
  );

export const serviceIdSchema = z.object({
  id: z.string().uuid("Invalid service ID"),
});

export const serviceQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  search: z.string().trim().max(150).optional(),
}).strict();

export type CreateServiceInput = z.infer<typeof createServiceSchema>;

export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;

export type ServiceQueryInput = z.infer<typeof serviceQuerySchema>;
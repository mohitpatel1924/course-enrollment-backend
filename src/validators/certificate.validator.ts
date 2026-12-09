import { z } from "zod";

export const generateCertificateSchema = z
  .object({
    enrollmentId: z.string().uuid("Invalid enrollment ID"),
  })
  .strict();

export const certificateIdSchema = z.string().uuid(
  "Invalid certificate ID"
);

export const certificateNumberSchema = z
  .string()
  .trim()
  .min(1, "Certificate number is required")
  .max(100)
  .toUpperCase();

export type GenerateCertificateInput = z.infer<
  typeof generateCertificateSchema
>;
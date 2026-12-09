import { randomUUID } from "node:crypto";

export function generateCertificateNumber(): string {
  const year = new Date().getUTCFullYear();
  const uniqueCode = randomUUID()
    .replace(/-/g, "")
    .toUpperCase();

  return `CERT-${year}-${uniqueCode}`;
}
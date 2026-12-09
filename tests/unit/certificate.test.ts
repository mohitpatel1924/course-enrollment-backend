import { describe, it, expect } from "vitest";
import {
  generateCertificateNumber,
} from "../../src/utils/certificate-number.js";
import {
  generateCertificatePDF,
} from "../../src/utils/certificate-pdf.js";

describe("Certificate generation", () => {
  it("generates a correctly formatted certificate number", () => {
    const number = generateCertificateNumber();

    expect(number).toMatch(
      /^CERT-\d{4}-[A-F0-9]{32}$/
    );
  });

  it("generates unique certificate numbers", () => {
    const numbers = Array.from(
      { length: 100 },
      () => generateCertificateNumber()
    );

    expect(new Set(numbers).size).toBe(100);
  });

  it("includes the current year", () => {
    const year = new Date().getUTCFullYear();

    expect(generateCertificateNumber()).toContain(
      `CERT-${year}-`
    );
  });

  it("generates a PDF buffer", async () => {
    const pdf = await generateCertificatePDF({
      certificateNumber: generateCertificateNumber(),
      studentName: "Test Student",
      courseTitle: "Full Stack Web Development",
      duration: 90,
      completedAt: new Date(),
      issuedAt: new Date(),
    });

    expect(Buffer.isBuffer(pdf)).toBe(true);
    expect(pdf.length).toBeGreaterThan(0);
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  });
});
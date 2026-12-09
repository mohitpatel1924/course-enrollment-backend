import type { Request, Response } from "express";
import * as certificateService from "../services/certificate.service.js";
import {
  generateCertificateSchema,
  certificateIdSchema,
} from "../validators/certificate.validator.js";
import { ApiError } from "../utils/api-error.js";

function getAuthenticatedUser(req: Request) {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  return req.user;
}

export async function createCertificate(
  req: Request,
  res: Response
) {
  const user = getAuthenticatedUser(req);
  const data = generateCertificateSchema.parse(req.body);

  const result = await certificateService.createCertificate(
    data.enrollmentId,
    user.userId,
    user.role
  );

  res.status(result.created ? 201 : 200).json({
    success: true,
    message: result.created
      ? "Certificate generated successfully"
      : "Certificate already exists",
    data: result.certificate,
  });
}

export async function getMyCertificates(
  req: Request,
  res: Response
) {
  const user = getAuthenticatedUser(req);

  const certificates =
    await certificateService.getMyCertificates(user.userId);

  res.status(200).json({
    success: true,
    data: certificates,
  });
}

export async function getAllCertificates(
  _req: Request,
  res: Response
) {
  const certificates =
    await certificateService.getAllCertificates();

  res.status(200).json({
    success: true,
    data: certificates,
  });
}

export async function getCertificateById(
  req: Request,
  res: Response
) {
  const user = getAuthenticatedUser(req);
  const certificateId = certificateIdSchema.parse(req.params.id);

  const certificate =
    await certificateService.getCertificateById(
      certificateId,
      user.userId,
      user.role
    );

  res.status(200).json({
    success: true,
    data: certificate,
  });
}

export async function downloadCertificate(
  req: Request,
  res: Response
) {
  const user = getAuthenticatedUser(req);
  const certificateId = certificateIdSchema.parse(req.params.id);

  const result = await certificateService.downloadCertificate(
    certificateId,
    user.userId,
    user.role
  );

  res.setHeader("Content-Type", "application/pdf");

  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${result.fileName}"`
  );

  res.setHeader("Content-Length", result.pdf.length);
  res.setHeader("Cache-Control", "private, no-store");

  res.status(200).send(result.pdf);
}
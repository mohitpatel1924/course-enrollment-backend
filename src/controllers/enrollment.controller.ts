import type { Request, Response } from "express";
import * as enrollmentService from "../services/enrollment.service.js";
import { ApiError } from "../utils/api-error.js";

import {
  createEnrollmentSchema,
  enrollmentIdSchema,
  enrollmentQuerySchema,
  updateEnrollmentStatusSchema,
} from "../validators/enrollment.validator.js";

function getAuthenticatedUser(req: Request) {
  if (!req.user) {
    throw new ApiError(401, "Authentication is required");
  }

  return req.user;
}

export async function createEnrollment(
  req: Request,
  res: Response
) {
  const user = getAuthenticatedUser(req);
  const data = createEnrollmentSchema.parse(req.body);

  const enrollment = await enrollmentService.createEnrollment(
    user.userId,
    data
  );

  res.status(201).json({
    success: true,
    message: "Enrollment created successfully",
    data: enrollment,
  });
}

export async function getMyEnrollments(
  req: Request,
  res: Response
) {
  const user = getAuthenticatedUser(req);
  const query = enrollmentQuerySchema.parse(req.query);

  const result = await enrollmentService.getMyEnrollments(
    user.userId,
    query
  );

  res.status(200).json({
    success: true,
    data: result.enrollments,
    pagination: result.pagination,
  });
}

export async function getEnrollmentById(
  req: Request,
  res: Response
) {
  const user = getAuthenticatedUser(req);
  const { id } = enrollmentIdSchema.parse(req.params);

  const enrollment = await enrollmentService.getEnrollmentById(
    id,
    user.userId,
    user.role
  );

  res.status(200).json({
    success: true,
    data: enrollment,
  });
}

export async function getAllEnrollments(
  req: Request,
  res: Response
) {
  const query = enrollmentQuerySchema.parse(req.query);

  const result = await enrollmentService.getAllEnrollments(query);

  res.status(200).json({
    success: true,
    data: result.enrollments,
    pagination: result.pagination,
  });
}

export async function updateEnrollmentStatus(
  req: Request,
  res: Response
) {
  const user = getAuthenticatedUser(req);
  const { id } = enrollmentIdSchema.parse(req.params);
  const data = updateEnrollmentStatusSchema.parse(req.body);

  const enrollment =
    await enrollmentService.updateEnrollmentStatus(
      id,
      user.userId,
      data
    );

  res.status(200).json({
    success: true,
    message: "Enrollment status updated successfully",
    data: enrollment,
  });
}
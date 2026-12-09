import type { EnrollmentStatus } from "../generated/prisma/enums.js";
import { ApiError } from "./api-error.js";

const allowedTransitions: Record<
  EnrollmentStatus,
  readonly EnrollmentStatus[]
> = {
  PENDING: ["CONFIRMED", "CANCELLED"],

  CONFIRMED: ["IN_PROGRESS", "CANCELLED"],

  IN_PROGRESS: ["COMPLETED", "CANCELLED"],

  COMPLETED: [],

  CANCELLED: [],
};

export function getAllowedTransitions(
  currentStatus: EnrollmentStatus
): readonly EnrollmentStatus[] {
  return allowedTransitions[currentStatus];
}

export function canTransition(
  currentStatus: EnrollmentStatus,
  nextStatus: EnrollmentStatus
): boolean {
  return allowedTransitions[currentStatus].includes(nextStatus);
}

export function validateTransition(
  currentStatus: EnrollmentStatus,
  nextStatus: EnrollmentStatus
): void {
  if (!canTransition(currentStatus, nextStatus)) {
    throw new ApiError(
      409,
      `Cannot change enrollment status from ${currentStatus} to ${nextStatus}`
    );
  }
}

export function isTerminalStatus(
  status: EnrollmentStatus
): boolean {
  return allowedTransitions[status].length === 0;
}
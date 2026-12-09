import { prisma } from "../config/database.js";
import { Prisma } from "../generated/prisma/client.js";
import { ApiError } from "../utils/api-error.js";
import { validateTransition } from "../utils/enrollment-state.js";
import type {
  CreateEnrollmentInput,
  EnrollmentQueryInput,
  UpdateEnrollmentStatusInput,
} from "../validators/enrollment.validator.js";
import {
  getEligibleCoupon,
  redeemCoupon,
} from "./coupon.service.js";

import type {
  Role,
} from "../generated/prisma/enums.js";
export async function createEnrollment(
  userId: string,
  data: CreateEnrollmentInput
) {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const course = await tx.course.findFirst({
          where: {
            id: data.courseId,
            isActive: true,
          },
        });

        if (!course) {
          throw new ApiError(
            404,
            "Course not found or unavailable"
          );
        }

        const existingEnrollment =
          await tx.enrollment.findUnique({
            where: {
              userId_courseId: {
                userId,
                courseId: course.id,
              },
            },
          });

        if (existingEnrollment) {
          throw new ApiError(
            409,
            "You are already enrolled in this course"
          );
        }

        const originalPrice = course.price;

        let discount = new Prisma.Decimal(0);
        let finalPrice = originalPrice;
        let couponId: string | null = null;

        if (data.couponCode) {
          const result = await getEligibleCoupon(
            tx,
            data.couponCode,
            course.id,
            originalPrice
          );

          discount = result.discount;
          finalPrice = result.finalPrice;
          couponId = result.coupon.id;
        }

        const enrollment = await tx.enrollment.create({
          data: {
            userId,
            courseId: course.id,
            status: "PENDING",
            originalPrice,
            discount,
            finalPrice,
          },

          include: {
            course: {
              select: {
                id: true,
                title: true,
                slug: true,
                duration: true,
              },
            },
          },
        });

        let redemption = null;

        if (couponId !== null) {
          redemption = await redeemCoupon(
            tx,
            couponId,
            enrollment.id,
            discount
          );
        }

        await tx.enrollmentHistory.create({
          data: {
            enrollmentId: enrollment.id,
            previousStatus: null,
            newStatus: "PENDING",
            changedBy: userId,

            remarks: couponId
              ? "Enrollment created with coupon"
              : "Enrollment created",
          },
        });

        return {
          ...enrollment,
          redemption,
        };
      },
      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.Serializable,
      }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError
    ) {
      if (error.code === "P2002") {
        throw new ApiError(
          409,
          "Enrollment or redemption already exists"
        );
      }

      if (error.code === "P2034") {
        throw new ApiError(
          409,
          "Enrollment request conflicted with another operation. Please retry."
        );
      }
    }

    throw error;
  }
}

function buildPagination(
  page: number,
  limit: number,
  total: number
) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    hasNextPage: page * limit < total,
    hasPreviousPage: page > 1,
  };
}
export async function getMyEnrollments(
  userId: string,
  query: EnrollmentQueryInput
) {
  const { page, limit, status, courseId } = query;

  const where: Prisma.EnrollmentWhereInput = {
    userId,
  };

  if (status) {
    where.status = status;
  }

  if (courseId) {
    where.courseId = courseId;
  }

  const [enrollments, total] = await prisma.$transaction([
    prisma.enrollment.findMany({
      where,

      skip: (page - 1) * limit,
      take: limit,

      orderBy: [
        { enrolledAt: "desc" },
        { id: "asc" },
      ],

      include: {
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
            description: true,
            duration: true,
            isActive: true,
          },
        },

        certificate: {
          select: {
            id: true,
            certificateNumber: true,
            issuedAt: true,
          },
        },
      },
    }),

    prisma.enrollment.count({ where }),
  ]);

  return {
    enrollments,
    pagination: buildPagination(page, limit, total),
  };
}
export async function getEnrollmentById(
  id: string,
  userId: string,
  role: Role
) {
  const where: Prisma.EnrollmentWhereInput = {
    id,
  };

  if (role !== "ADMIN") {
    where.userId = userId;
  }

  const enrollment = await prisma.enrollment.findFirst({
    where,

    include: {
      course: {
        select: {
          id: true,
          title: true,
          slug: true,
          description: true,
          duration: true,
          isActive: true,
        },
      },

      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },

      history: {
        orderBy: [
          { changedAt: "asc" },
          { id: "asc" },
        ],

        select: {
          id: true,
          previousStatus: true,
          newStatus: true,
          remarks: true,
          changedAt: true,
        },
      },

      certificate: {
        select: {
          id: true,
          certificateNumber: true,
          issuedAt: true,
        },
      },

      redemption: {
        select: {
          discountAmount: true,
          redeemedAt: true,

          coupon: {
            select: {
              code: true,
              discountType: true,
            },
          },
        },
      },
    },
  });

  if (!enrollment) {
    throw new ApiError(404, "Enrollment not found");
  }

  return enrollment;
}
export async function getAllEnrollments(
  query: EnrollmentQueryInput
) {
  const { page, limit, status, courseId } = query;

  const where: Prisma.EnrollmentWhereInput = {};

  if (status) {
    where.status = status;
  }

  if (courseId) {
    where.courseId = courseId;
  }

  const [enrollments, total] = await prisma.$transaction([
    prisma.enrollment.findMany({
      where,

      skip: (page - 1) * limit,
      take: limit,

      orderBy: [
        { enrolledAt: "desc" },
        { id: "asc" },
      ],

      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },

        course: {
          select: {
            id: true,
            title: true,
            slug: true,
            duration: true,
            isActive: true,
          },
        },

        certificate: {
          select: {
            id: true,
            certificateNumber: true,
            issuedAt: true,
          },
        },
      },
    }),

    prisma.enrollment.count({ where }),
  ]);

  return {
    enrollments,
    pagination: buildPagination(page, limit, total),
  };
}
export async function updateEnrollmentStatus(
  id: string,
  adminId: string,
  data: UpdateEnrollmentStatusInput
) {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const enrollment = await tx.enrollment.findUnique({
          where: { id },
        });

        if (!enrollment) {
          throw new ApiError(404, "Enrollment not found");
        }

        validateTransition(enrollment.status, data.status);

        const updatedEnrollment = await tx.enrollment.update({
          where: { id },

          data: {
            status: data.status,

            completedAt:
              data.status === "COMPLETED"
                ? new Date()
                : enrollment.completedAt,
          },

          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },

            course: {
              select: {
                id: true,
                title: true,
                duration: true,
              },
            },
          },
        });

        await tx.enrollmentHistory.create({
          data: {
            enrollmentId: id,
            previousStatus: enrollment.status,
            newStatus: data.status,
            changedBy: adminId,
            remarks: data.remarks ?? null,
          },
        });

        return updatedEnrollment;
      },
      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.Serializable,
      }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      throw new ApiError(
        409,
        "Enrollment was modified by another request. Please retry."
      );
    }

    throw error;
  }
}
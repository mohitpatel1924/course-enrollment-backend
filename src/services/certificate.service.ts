import { prisma } from "../config/database.js";
import { Prisma } from "../generated/prisma/client.js";
import type { Role } from "../generated/prisma/enums.js";
import { ApiError } from "../utils/api-error.js";
import { generateCertificateNumber } from "../utils/certificate-number.js";
import { generateCertificatePDF } from "../utils/certificate-pdf.js";

const certificateDetails = {
  enrollment: {
    select: {
      id: true,
      userId: true,
      status: true,
      completedAt: true,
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
  },
} as const;

export async function createCertificate(
  enrollmentId: string,
  userId: string,
  role: Role
) {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const enrollment = await tx.enrollment.findFirst({
          where: {
            id: enrollmentId,
            ...(role === "STUDENT" ? { userId } : {}),
          },
        });

        if (!enrollment) {
          throw new ApiError(404, "Enrollment not found");
        }

        if (
          enrollment.status !== "COMPLETED" ||
          !enrollment.completedAt
        ) {
          throw new ApiError(
            409,
            "Certificate is available only after course completion"
          );
        }

        const existingCertificate = await tx.certificate.findUnique({
          where: { enrollmentId },
          include: certificateDetails,
        });

        if (existingCertificate) {
          return {
            certificate: existingCertificate,
            created: false,
          };
        }

        const certificate = await tx.certificate.create({
          data: {
            enrollmentId,
            certificateNumber: generateCertificateNumber(),
          },
          include: certificateDetails,
        });

        return {
          certificate,
          created: true,
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      }
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002" || error.code === "P2034") {
        throw new ApiError(
          409,
          "Certificate generation conflicted with another request. Please retry."
        );
      }
    }

    throw error;
  }
}

export async function getMyCertificates(userId: string) {
  return prisma.certificate.findMany({
    where: {
      enrollment: {
        userId,
      },
    },
    include: certificateDetails,
    orderBy: {
      issuedAt: "desc",
    },
  });
}

export async function getAllCertificates() {
  return prisma.certificate.findMany({
    include: certificateDetails,
    orderBy: {
      issuedAt: "desc",
    },
  });
}

export async function getCertificateById(
  certificateId: string,
  userId: string,
  role: Role
) {
  const certificate = await prisma.certificate.findFirst({
    where: {
      id: certificateId,
      ...(role === "STUDENT"
        ? {
            enrollment: {
              userId,
            },
          }
        : {}),
    },
    include: certificateDetails,
  });

  if (!certificate) {
    throw new ApiError(404, "Certificate not found");
  }

  return certificate;
}

export async function downloadCertificate(
  certificateId: string,
  userId: string,
  role: Role
) {
  const certificate = await getCertificateById(
    certificateId,
    userId,
    role
  );

  const enrollment = certificate.enrollment;

  if (
    enrollment.status !== "COMPLETED" ||
    !enrollment.completedAt
  ) {
    throw new ApiError(409, "Course has not been completed");
  }

  const pdf = await generateCertificatePDF({
    certificateNumber: certificate.certificateNumber,
    studentName: enrollment.user.name,
    courseTitle: enrollment.course.title,
    duration: enrollment.course.duration,
    completedAt: enrollment.completedAt,
    issuedAt: certificate.issuedAt,
  });

  return {
    pdf,
    fileName: `${certificate.certificateNumber}.pdf`,
  };
}
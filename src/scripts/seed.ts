import "dotenv/config";
import { prisma } from "../config/database.js";
import { Prisma } from "../generated/prisma/client.js";
import type { User, Course } from "../generated/prisma/client.js";
import { hashPassword } from "../utils/password.js";
import { generateCertificateNumber } from "../utils/certificate-number.js";
import { calculateDiscount } from "../utils/discount.js";


async function seed() {
  console.log("Starting database seeding...");

  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminPassword) {
    throw new Error("ADMIN_PASSWORD is missing from .env");
  }

  const admin = await prisma.user.upsert({
    where: {
      email: process.env.ADMIN_EMAIL || "admin@example.com",
    },
    update: {},
    create: {
      name: process.env.ADMIN_NAME || "System Admin",
      email: process.env.ADMIN_EMAIL || "admin@example.com",
      passwordHash: await hashPassword(adminPassword),
      role: "ADMIN",
    },
  });

  if (admin.role !== "ADMIN") {
    throw new Error("Configured admin account is not an administrator");
  }

  const students: User[] = [];

  const studentData = [
    {
      name: "Aarav Sharma",
      email: "aarav.seed@example.com",
    },
    {
      name: "Priya Patel",
      email: "priya.seed@example.com",
    },
    {
      name: "Rahul Mehta",
      email: "rahul.seed@example.com",
    },
  ];

  const studentPassword = await hashPassword("Student@123");

  for (const student of studentData) {
    const user = await prisma.user.upsert({
      where: { email: student.email },
      update: {},
      create: {
        ...student,
        passwordHash: studentPassword,
        role: "STUDENT",
      },
    });

    if (user.role !== "STUDENT") {
      throw new Error(`Invalid role for ${student.email}`);
    }

    students.push(user);
  }

  console.log("Users seeded successfully");

  const courseData = [
    {
      title: "Full Stack Web Development",
      slug: "full-stack-web-development",
      description:
        "Learn React, Node.js, Express and PostgreSQL through practical projects.",
      price: 4499,
      duration: 90,
    },
    {
      title: "Java Backend Development",
      slug: "java-backend-development",
      description:
        "Build backend applications using Java, Spring Boot and REST APIs.",
      price: 3999,
      duration: 60,
    },
    {
      title: "Python Programming",
      slug: "python-programming",
      description:
        "Learn Python programming and practical problem-solving skills.",
      price: 2499,
      duration: 45,
    },
    {
      title: "Cloud Computing Fundamentals",
      slug: "cloud-computing-fundamentals",
      description:
        "Understand cloud computing, AWS services and deployment fundamentals.",
      price: 2999,
      duration: 45,
    },
    {
      title: "Database Management",
      slug: "database-management",
      description:
        "Learn SQL, database design, relationships and query optimization.",
      price: 1999,
      duration: 30,
    },
  ];

  const courses: Course[] = [];

  for (const course of courseData) {
    const record = await prisma.course.upsert({
      where: { slug: course.slug },
      update: {},
      create: {
        ...course,
        price: new Prisma.Decimal(course.price),
        isActive: true,
      },
    });

    courses.push(record);
  }

  console.log("Courses seeded successfully");

  const serviceData = [
    {
      title: "IT Recruitment and Staffing",
      slug: "it-recruitment-and-staffing",
      description:
        "Recruitment and staffing solutions for technology companies.",
      price: null,
    },
    {
      title: "Technical Interview Preparation",
      slug: "technical-interview-preparation",
      description:
        "Practical interview preparation for software development roles.",
      price: 999,
    },
    {
      title: "Career Development Consultation",
      slug: "career-development-consultation",
      description:
        "Career guidance and professional development consultation.",
      price: 499,
    },
  ];

  for (const service of serviceData) {
    await prisma.service.upsert({
      where: { slug: service.slug },
      update: {},
      create: {
        ...service,
        price:
          service.price === null
            ? null
            : new Prisma.Decimal(service.price),
        isActive: true,
      },
    });
  }

  console.log("Staffing services seeded successfully");

  const startsAt = new Date();
  startsAt.setDate(startsAt.getDate() - 1);

  const expiresAt = new Date();
  expiresAt.setFullYear(expiresAt.getFullYear() + 1);

  const percentageCoupon = await prisma.coupon.upsert({
    where: { code: "SEEDWELCOME10" },
    update: {},
    create: {
      code: "SEEDWELCOME10",
      discountType: "PERCENTAGE",
      discountValue: new Prisma.Decimal(10),
      minPurchase: new Prisma.Decimal(1000),
      maxDiscount: new Prisma.Decimal(500),
      usageLimit: 100,
      startsAt,
      expiresAt,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: "SEEDSAVE500" },
    update: {},
    create: {
      code: "SEEDSAVE500",
      discountType: "FIXED",
      discountValue: new Prisma.Decimal(500),
      usageLimit: 50,
      startsAt,
      expiresAt,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: "SEEDJAVA20" },
    update: {},
    create: {
      code: "SEEDJAVA20",
      discountType: "PERCENTAGE",
      discountValue: new Prisma.Decimal(20),
      courseId: courses[1].id,
      usageLimit: 50,
      startsAt,
      expiresAt,
      isActive: true,
    },
  });

  console.log("Coupons seeded successfully");

  await prisma.$transaction(
    async (tx) => {
      const student = students[0];
      const course = courses[0];

      const existing = await tx.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId: student.id,
            courseId: course.id,
          },
        },
      });

      if (existing) {
        return;
      }

      if (!course.isActive) {
        throw new Error("Seed course is inactive");
      }

      const coupon = await tx.coupon.findUniqueOrThrow({
        where: { id: percentageCoupon.id },
      });

      const now = new Date();

      if (
        !coupon.isActive ||
        now < coupon.startsAt ||
        now >= coupon.expiresAt ||
        (coupon.courseId !== null &&
          coupon.courseId !== course.id) ||
        (coupon.minPurchase !== null &&
          course.price.lessThan(coupon.minPurchase))
      ) {
        throw new Error("Seed coupon is not eligible");
      }

      const pricing = calculateDiscount({
        originalPrice: course.price,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        maxDiscount: coupon.maxDiscount,
      });

      const enrollment = await tx.enrollment.create({
        data: {
          userId: student.id,
          courseId: course.id,
          status: "COMPLETED",
          originalPrice: pricing.originalPrice,
          discount: pricing.discount,
          finalPrice: pricing.finalPrice,
          completedAt: now,
        },
      });

      const updated = await tx.coupon.updateMany({
        where: {
          id: coupon.id,
          usedCount: {
            lt: coupon.usageLimit ?? 2147483647,
          },
        },
        data: {
          usedCount: { increment: 1 },
        },
      });

      if (updated.count !== 1) {
        throw new Error("Seed coupon usage limit reached");
      }

      await tx.couponRedemption.create({
        data: {
          couponId: coupon.id,
          enrollmentId: enrollment.id,
          discountAmount: pricing.discount,
        },
      });

      await tx.enrollmentHistory.createMany({
        data: [
          {
            enrollmentId: enrollment.id,
            previousStatus: null,
            newStatus: "PENDING",
            changedBy: student.id,
            remarks: "Enrollment created",
          },
          {
            enrollmentId: enrollment.id,
            previousStatus: "PENDING",
            newStatus: "CONFIRMED",
            changedBy: admin.id,
            remarks: "Enrollment confirmed",
          },
          {
            enrollmentId: enrollment.id,
            previousStatus: "CONFIRMED",
            newStatus: "IN_PROGRESS",
            changedBy: admin.id,
            remarks: "Course started",
          },
          {
            enrollmentId: enrollment.id,
            previousStatus: "IN_PROGRESS",
            newStatus: "COMPLETED",
            changedBy: admin.id,
            remarks: "Course completed",
          },
        ],
      });

      await tx.certificate.create({
        data: {
          enrollmentId: enrollment.id,
          certificateNumber: generateCertificateNumber(),
        },
      });
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    }
  );

  const enrollmentData = [
    {
      student: students[1],
      course: courses[1],
      status: "IN_PROGRESS" as const,
    },
    {
      student: students[2],
      course: courses[2],
      status: "PENDING" as const,
    },
  ];

  for (const item of enrollmentData) {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId: item.student.id,
            courseId: item.course.id,
          },
        },
      });

      if (existing) {
        return;
      }

      if (!item.course.isActive) {
        throw new Error("Seed course is inactive");
      }

      const enrollment = await tx.enrollment.create({
        data: {
          userId: item.student.id,
          courseId: item.course.id,
          status: item.status,
          originalPrice: item.course.price,
          discount: new Prisma.Decimal(0),
          finalPrice: item.course.price,
        },
      });

      await tx.enrollmentHistory.create({
        data: {
          enrollmentId: enrollment.id,
          newStatus: "PENDING",
          changedBy: item.student.id,
          remarks: "Enrollment created",
        },
      });

      if (item.status === "IN_PROGRESS") {
        await tx.enrollmentHistory.createMany({
          data: [
            {
              enrollmentId: enrollment.id,
              previousStatus: "PENDING",
              newStatus: "CONFIRMED",
              changedBy: admin.id,
            },
            {
              enrollmentId: enrollment.id,
              previousStatus: "CONFIRMED",
              newStatus: "IN_PROGRESS",
              changedBy: admin.id,
            },
          ],
        });
      }
    });
  }

  console.log("Enrollments seeded successfully");
  console.log("Certificate and redemption records seeded successfully");
  console.log("Database seeding completed");
}

seed()
  .catch((error) => {
    console.error("Database seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
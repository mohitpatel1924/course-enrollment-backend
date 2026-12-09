import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
} from "vitest";

import request from "supertest";
import app from "../../src/app.js";
import { prisma } from "../../src/config/database.js";
import { hashPassword } from "../../src/utils/password.js";

const api = request(app);

const password = "Testing@123";

let adminToken: string;
let studentToken: string;
let otherStudentToken: string;

let courseId: string;
let serviceId: string;
let couponId: string;
let enrollmentId: string;
let certificateId: string;

const testId = Date.now().toString();

const adminEmail = `admin-${testId}@example.com`;
const studentEmail = `student-${testId}@example.com`;
const otherEmail = `other-${testId}@example.com`;

const couponCode = `TEST${testId}`;

beforeAll(async () => {
  const databaseUrl = process.env.DATABASE_URL;

  if (
    !databaseUrl ||
    new URL(databaseUrl).pathname !== "/course_enrollment_test_db"
  ) {
    throw new Error(
      "Integration tests must use the test database"
    );
  }

  await prisma.$connect();

  await prisma.user.create({
    data: {
      name: "Integration Test Admin",
      email: adminEmail,
      passwordHash: await hashPassword(password),
      role: "ADMIN",
    },
  });

  const adminLogin = await api
    .post("/api/auth/login")
    .send({
      email: adminEmail,
      password,
    });

  expect(adminLogin.status).toBe(200);

  adminToken = adminLogin.body.data.token;

  const student = await api
    .post("/api/auth/register")
    .send({
      name: "Integration Test Student",
      email: studentEmail,
      password,
    });

  expect(student.status).toBe(201);

  studentToken = student.body.data.token;

  const otherStudent = await api
    .post("/api/auth/register")
    .send({
      name: "Another Test Student",
      email: otherEmail,
      password,
    });

  expect(otherStudent.status).toBe(201);

  otherStudentToken = otherStudent.body.data.token;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("Course Enrollment Backend API", () => {
  describe("Health API", () => {
    it("returns server and database health", async () => {
      const response = await api.get("/api/health");

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.database).toBe("Connected");
    });
  });

  describe("Authentication API", () => {
    it("logs in a registered student", async () => {
      const response = await api
        .post("/api/auth/login")
        .send({
          email: studentEmail,
          password,
        });

      expect(response.status).toBe(200);
      expect(response.body.data.token).toBeDefined();
    });

    it("rejects duplicate registration", async () => {
      const response = await api
        .post("/api/auth/register")
        .send({
          name: "Duplicate Student",
          email: studentEmail,
          password,
        });

      expect(response.status).toBe(409);
    });

    it("rejects an incorrect password", async () => {
      const response = await api
        .post("/api/auth/login")
        .send({
          email: studentEmail,
          password: "WrongPassword123",
        });

      expect(response.status).toBe(401);
    });

    it("retrieves the authenticated user profile", async () => {
      const response = await api
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${studentToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.email).toBe(studentEmail);
      expect(response.body.data.passwordHash).toBeUndefined();
    });

    it("rejects requests without authentication", async () => {
      const response = await api.get("/api/auth/me");

      expect(response.status).toBe(401);
    });

    it("rejects invalid registration data", async () => {
      const response = await api
        .post("/api/auth/register")
        .send({
          name: "A",
          email: "invalid-email",
          password: "123",
        });

      expect(response.status).toBe(400);
    });
  });

  describe("Course API", () => {
    it("allows an admin to create a course", async () => {
      const response = await api
        .post("/api/courses")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          title: `Integration Course ${testId}`,
          description:
            "A course created for automated integration testing.",
          price: 5000,
          duration: 90,
        });

      expect(response.status).toBe(201);

      courseId = response.body.data.id;

      expect(courseId).toBeDefined();
    });

    it("retrieves public courses", async () => {
      const response = await api.get("/api/courses");

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it("retrieves a course by ID", async () => {
      const response = await api.get(
        `/api/courses/${courseId}`
      );

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(courseId);
    });

    it("allows an admin to update a course", async () => {
      const response = await api
        .patch(`/api/courses/${courseId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          duration: 120,
        });

      expect(response.status).toBe(200);
      expect(response.body.data.duration).toBe(120);
    });

    it("prevents students from creating courses", async () => {
      const response = await api
        .post("/api/courses")
        .set("Authorization", `Bearer ${studentToken}`)
        .send({
          title: "Unauthorized Course",
          description: "This request should not be accepted.",
          price: 1000,
          duration: 30,
        });

      expect(response.status).toBe(403);
    });

    it("rejects a negative course price", async () => {
      const response = await api
        .post("/api/courses")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          title: "Invalid Course",
          description: "A course with an invalid price.",
          price: -100,
          duration: 30,
        });

      expect(response.status).toBe(400);
    });
  });

  describe("Staffing Service API", () => {
    it("allows an admin to create a staffing service", async () => {
      const response = await api
        .post("/api/services")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          title: `Staffing Service ${testId}`,
          description:
            "Technical recruitment and staffing support.",
          price: 999,
        });

      expect(response.status).toBe(201);

      serviceId = response.body.data.id;
    });

    it("retrieves public staffing services", async () => {
      const response = await api.get("/api/services");

      expect(response.status).toBe(200);
    });

    it("updates a staffing service", async () => {
      const response = await api
        .patch(`/api/services/${serviceId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          price: 799,
        });

      expect(response.status).toBe(200);
      expect(Number(response.body.data.price)).toBe(799);
    });

    it("prevents unauthorized service deletion", async () => {
      const response = await api
        .delete(`/api/services/${serviceId}`)
        .set("Authorization", `Bearer ${studentToken}`);

      expect(response.status).toBe(403);
    });

    it("allows an admin to deactivate a service", async () => {
      const response = await api
        .delete(`/api/services/${serviceId}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);

      const detail = await api.get(
        `/api/services/${serviceId}`
      );

      expect(detail.status).toBe(404);
    });
  });

  describe("Coupon API", () => {
    it("creates a percentage discount coupon", async () => {
      const response = await api
        .post("/api/coupons")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          code: couponCode,
          discountType: "PERCENTAGE",
          discountValue: 10,
          usageLimit: 1,
          startsAt: new Date(
            Date.now() - 86400000
          ).toISOString(),
          expiresAt: new Date(
            Date.now() + 86400000
          ).toISOString(),
        });

      expect(response.status).toBe(201);

      couponId = response.body.data.id;
    });

    it("validates a coupon and calculates the final price", async () => {
      const response = await api
        .post("/api/coupons/validate")
        .set("Authorization", `Bearer ${studentToken}`)
        .send({
          code: couponCode,
          courseId,
        });

      expect(response.status).toBe(200);
      expect(Number(response.body.data.discount)).toBe(500);
      expect(Number(response.body.data.finalPrice)).toBe(4500);
    });

    it("does not consume coupon usage during validation", async () => {
      const coupon = await prisma.coupon.findUniqueOrThrow({
        where: { id: couponId },
      });

      expect(coupon.usedCount).toBe(0);
    });

    it("rejects an unknown coupon", async () => {
      const response = await api
        .post("/api/coupons/validate")
        .set("Authorization", `Bearer ${studentToken}`)
        .send({
          code: "UNKNOWN999",
          courseId,
        });

      expect(response.status).toBe(404);
    });
  });

  describe("Enrollment API", () => {
    it("creates an enrollment with a coupon", async () => {
      const response = await api
        .post("/api/enrollments")
        .set("Authorization", `Bearer ${studentToken}`)
        .send({
          courseId,
          couponCode,
        });

      expect(response.status).toBe(201);

      enrollmentId = response.body.data.id;

      expect(response.body.data.status).toBe("PENDING");
      expect(Number(response.body.data.discount)).toBe(500);
      expect(Number(response.body.data.finalPrice)).toBe(4500);
    });

    it("records coupon redemption correctly", async () => {
      const coupon = await prisma.coupon.findUniqueOrThrow({
        where: { id: couponId },
      });

      const redemptions = await prisma.couponRedemption.count({
        where: { couponId },
      });

      expect(coupon.usedCount).toBe(1);
      expect(redemptions).toBe(1);
    });

    it("rejects duplicate enrollment", async () => {
      const response = await api
        .post("/api/enrollments")
        .set("Authorization", `Bearer ${studentToken}`)
        .send({ courseId });

      expect(response.status).toBe(409);
    });

    it("rejects enrollment with an exhausted coupon", async () => {
      const response = await api
        .post("/api/enrollments")
        .set("Authorization", `Bearer ${otherStudentToken}`)
        .send({
          courseId,
          couponCode,
        });

      expect(response.status).toBe(409);

      const count = await prisma.enrollment.count({
        where: { courseId },
      });

      expect(count).toBe(1);
    });

    it("retrieves the student's enrollments", async () => {
      const response = await api
        .get("/api/enrollments/my")
        .set("Authorization", `Bearer ${studentToken}`);

      expect(response.status).toBe(200);

      expect(
        response.body.data.some(
          (item: { id: string }) => item.id === enrollmentId
        )
      ).toBe(true);
    });

    it("prevents access to another student's enrollment", async () => {
      const response = await api
        .get(`/api/enrollments/${enrollmentId}`)
        .set("Authorization", `Bearer ${otherStudentToken}`);

      expect(response.status).toBe(404);
    });

    it("rejects invalid enrollment status transitions", async () => {
      const response = await api
        .patch(`/api/enrollments/${enrollmentId}/status`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          status: "COMPLETED",
        });

      expect(response.status).toBe(409);
    });

    it("prevents certificate generation before completion", async () => {
      const response = await api
        .post("/api/certificates")
        .set("Authorization", `Bearer ${studentToken}`)
        .send({
          enrollmentId,
        });

      expect(response.status).toBe(409);
    });

    it("allows valid enrollment status transitions", async () => {
      const statuses = [
        "CONFIRMED",
        "IN_PROGRESS",
        "COMPLETED",
      ];

      for (const status of statuses) {
        const response = await api
          .patch(`/api/enrollments/${enrollmentId}/status`)
          .set("Authorization", `Bearer ${adminToken}`)
          .send({ status });

        expect(response.status).toBe(200);
        expect(response.body.data.status).toBe(status);
      }
    });

    it("maintains complete enrollment history", async () => {
      const history = await prisma.enrollmentHistory.count({
        where: { enrollmentId },
      });

      expect(history).toBe(4);

      const enrollment =
        await prisma.enrollment.findUniqueOrThrow({
          where: { id: enrollmentId },
        });

      expect(enrollment.status).toBe("COMPLETED");
      expect(enrollment.completedAt).not.toBeNull();
    });
  });

  describe("Certificate API", () => {
    it("generates a certificate for a completed enrollment", async () => {
      const response = await api
        .post("/api/certificates")
        .set("Authorization", `Bearer ${studentToken}`)
        .send({ enrollmentId });

      expect(response.status).toBe(201);

      certificateId = response.body.data.id;

      expect(response.body.data.certificateNumber).toBeDefined();
    });

    it("prevents duplicate certificate creation", async () => {
      const response = await api
        .post("/api/certificates")
        .set("Authorization", `Bearer ${studentToken}`)
        .send({ enrollmentId });

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(certificateId);
    });

    it("retrieves certificate details", async () => {
      const response = await api
        .get(`/api/certificates/${certificateId}`)
        .set("Authorization", `Bearer ${studentToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(certificateId);
    });

    it("downloads a valid PDF certificate", async () => {
      const response = await api
        .get(`/api/certificates/${certificateId}/download`)
        .set("Authorization", `Bearer ${studentToken}`)
        .buffer(true)
        .parse((res, callback) => {
          const chunks: Buffer[] = [];

          res.on("data", (chunk) => {
            chunks.push(Buffer.from(chunk));
          });

          res.on("end", () => {
            callback(null, Buffer.concat(chunks));
          });

          res.on("error", callback);
        });

      expect(response.status).toBe(200);
      expect(response.headers["content-type"]).toContain(
        "application/pdf"
      );

      expect(Buffer.isBuffer(response.body)).toBe(true);

      expect(
        response.body.subarray(0, 5).toString()
      ).toBe("%PDF-");
    });

    it("prevents another student from downloading the certificate", async () => {
      const response = await api
        .get(`/api/certificates/${certificateId}/download`)
        .set("Authorization", `Bearer ${otherStudentToken}`);

      expect(response.status).toBe(404);
    });

    it("allows administrators to retrieve certificates", async () => {
      const response = await api
        .get("/api/certificates")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
    });
  });

  describe("Unknown routes", () => {
    it("returns 404 for an unknown endpoint", async () => {
      const response = await api.get("/api/unknown");

      expect(response.status).toBe(404);
    });
  });
});
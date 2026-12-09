import { test, expect } from "@playwright/test";
import { prisma } from "../../src/config/database.js";
import { hashPassword } from "../../src/utils/password.js";

const password = "Playwright@123";

test.afterAll(async () => {
  await prisma.$disconnect();
});

test("Complete student enrollment and certificate journey", async ({
  request,
}) => {
  const testId = Date.now().toString();

  const adminEmail = `e2e-admin-${testId}@example.com`;
  const studentEmail = `e2e-student-${testId}@example.com`;
  const couponCode = `E2E${testId}`;

  let adminToken: string;
  let studentToken: string;
  let courseId: string;
  let enrollmentId: string;
  let certificateId: string;

  await test.step("Create administrator account", async () => {
    const admin = await prisma.user.create({
      data: {
        name: "E2E Test Admin",
        email: adminEmail,
        passwordHash: await hashPassword(password),
        role: "ADMIN",
      },
    });

    expect(admin.role).toBe("ADMIN");
  });

  await test.step("Login as administrator", async () => {
    const response = await request.post("/api/auth/login", {
      data: {
        email: adminEmail,
        password,
      },
    });

    expect(response.status()).toBe(200);

    const body = await response.json();

    adminToken = body.data.token;

    expect(adminToken).toBeTruthy();
  });

  await test.step("Create a new course", async () => {
    const response = await request.post("/api/courses", {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },

      data: {
        title: `E2E Web Development ${testId}`,
        description:
          "A web development course for end-to-end testing.",
        price: 5000,
        duration: 90,
      },
    });

    expect(response.status()).toBe(201);

    const body = await response.json();

    courseId = body.data.id;

    expect(courseId).toBeTruthy();
  });

  await test.step("Create discount coupon", async () => {
    const response = await request.post("/api/coupons", {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },

      data: {
        code: couponCode,
        discountType: "PERCENTAGE",
        discountValue: 20,
        usageLimit: 1,
        courseId,

        startsAt: new Date(
          Date.now() - 86400000
        ).toISOString(),

        expiresAt: new Date(
          Date.now() + 86400000
        ).toISOString(),
      },
    });

    expect(response.status()).toBe(201);
  });

  await test.step("Register a new student", async () => {
    const response = await request.post("/api/auth/register", {
      data: {
        name: "E2E Test Student",
        email: studentEmail,
        password,
      },
    });

    expect(response.status()).toBe(201);

    const body = await response.json();

    expect(body.data.user.role).toBe("STUDENT");
  });

  await test.step("Login as student", async () => {
    const response = await request.post("/api/auth/login", {
      data: {
        email: studentEmail,
        password,
      },
    });

    expect(response.status()).toBe(200);

    const body = await response.json();

    studentToken = body.data.token;

    expect(studentToken).toBeTruthy();
  });

  await test.step("Retrieve course details", async () => {
    const response = await request.get(
      `/api/courses/${courseId}`
    );

    expect(response.status()).toBe(200);

    const body = await response.json();

    expect(body.data.id).toBe(courseId);
    expect(Number(body.data.price)).toBe(5000);
  });

  await test.step("Validate the discount coupon", async () => {
    const response = await request.post(
      "/api/coupons/validate",
      {
        headers: {
          Authorization: `Bearer ${studentToken}`,
        },

        data: {
          code: couponCode,
          courseId,
        },
      }
    );

    expect(response.status()).toBe(200);

    const body = await response.json();

    expect(Number(body.data.originalPrice)).toBe(5000);
    expect(Number(body.data.discount)).toBe(1000);
    expect(Number(body.data.finalPrice)).toBe(4000);
  });

  await test.step("Create enrollment with coupon", async () => {
    const response = await request.post("/api/enrollments", {
      headers: {
        Authorization: `Bearer ${studentToken}`,
      },

      data: {
        courseId,
        couponCode,
      },
    });

    expect(response.status()).toBe(201);

    const body = await response.json();

    enrollmentId = body.data.id;

    expect(body.data.status).toBe("PENDING");
    expect(Number(body.data.discount)).toBe(1000);
    expect(Number(body.data.finalPrice)).toBe(4000);
  });

  await test.step("Reject duplicate enrollment", async () => {
    const response = await request.post("/api/enrollments", {
      headers: {
        Authorization: `Bearer ${studentToken}`,
      },

      data: {
        courseId,
        couponCode,
      },
    });

    expect(response.status()).toBe(409);
  });

  await test.step("Reject certificate before completion", async () => {
    const response = await request.post("/api/certificates", {
      headers: {
        Authorization: `Bearer ${studentToken}`,
      },

      data: {
        enrollmentId,
      },
    });

    expect(response.status()).toBe(409);
  });

  await test.step("Complete enrollment lifecycle", async () => {
    const statuses = [
      "CONFIRMED",
      "IN_PROGRESS",
      "COMPLETED",
    ];

    for (const status of statuses) {
      const response = await request.patch(
        `/api/enrollments/${enrollmentId}/status`,
        {
          headers: {
            Authorization: `Bearer ${adminToken}`,
          },

          data: {
            status,
          },
        }
      );

      expect(response.status()).toBe(200);

      const body = await response.json();

      expect(body.data.status).toBe(status);
    }
  });

  await test.step("Generate completion certificate", async () => {
    const response = await request.post("/api/certificates", {
      headers: {
        Authorization: `Bearer ${studentToken}`,
      },

      data: {
        enrollmentId,
      },
    });

    expect(response.status()).toBe(201);

    const body = await response.json();

    certificateId = body.data.id;

    expect(certificateId).toBeTruthy();
    expect(body.data.certificateNumber).toMatch(/^CERT-/);
  });

  await test.step("Prevent duplicate certificates", async () => {
    const response = await request.post("/api/certificates", {
      headers: {
        Authorization: `Bearer ${studentToken}`,
      },

      data: {
        enrollmentId,
      },
    });

    expect(response.status()).toBe(200);

    const body = await response.json();

    expect(body.data.id).toBe(certificateId);
  });

  await test.step("Download PDF certificate", async () => {
    const response = await request.get(
      `/api/certificates/${certificateId}/download`,
      {
        headers: {
          Authorization: `Bearer ${studentToken}`,
        },
      }
    );

    expect(response.status()).toBe(200);

    expect(response.headers()["content-type"]).toContain(
      "application/pdf"
    );

    const pdf = await response.body();

    expect(pdf.length).toBeGreaterThan(0);
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");

    await test.info().attach("Generated Certificate", {
      body: pdf,
      contentType: "application/pdf",
    });
  });

  await test.step("Verify final database consistency", async () => {
    const enrollment =
      await prisma.enrollment.findUniqueOrThrow({
        where: {
          id: enrollmentId,
        },

        include: {
          certificate: true,
          redemption: true,
          history: true,
        },
      });

    expect(enrollment.status).toBe("COMPLETED");
    expect(enrollment.completedAt).not.toBeNull();

    expect(enrollment.finalPrice.toNumber()).toBe(4000);
    expect(enrollment.discount.toNumber()).toBe(1000);

    expect(enrollment.history.length).toBe(4);

    expect(enrollment.certificate?.id).toBe(certificateId);
    expect(enrollment.redemption).not.toBeNull();

    const coupon = await prisma.coupon.findUniqueOrThrow({
      where: {
        code: couponCode,
      },
    });

    expect(coupon.usedCount).toBe(1);
  });
});
test("Protected APIs reject unauthenticated requests", async ({
  request,
}) => {
  const endpoints = [
    "/api/auth/me",
    "/api/enrollments/my",
    "/api/enrollments",
    "/api/coupons",
    "/api/certificates",
    "/api/certificates/my",
  ];

  for (const endpoint of endpoints) {
    const response = await request.get(endpoint);

    expect(response.status()).toBe(401);
  }
});

test("Public APIs are accessible without authentication", async ({
  request,
}) => {
  const endpoints = [
    "/api/health",
    "/api/courses",
    "/api/services",
  ];

  for (const endpoint of endpoints) {
    const response = await request.get(endpoint);

    expect(response.status()).toBe(200);
  }
});

test("Invalid authentication token is rejected", async ({
  request,
}) => {
  const response = await request.get("/api/auth/me", {
    headers: {
      Authorization: "Bearer invalid-token",
    },
  });

  expect(response.status()).toBe(401);
});

test("Unknown API routes return not found", async ({
  request,
}) => {
  const response = await request.get("/api/unknown");

  expect(response.status()).toBe(404);
});
import "dotenv/config";

import { prisma } from "../config/database.js";
import { hashPassword } from "../utils/password.js";
import { registerSchema } from "../validators/auth.validator.js";

async function createAdmin() {
  try {
    const data = registerSchema.parse({
      name: process.env.ADMIN_NAME,
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    });

    const existingAdmin = await prisma.user.findUnique({
      where: {
        email: data.email,
      },
    });

    if (existingAdmin) {
      if (existingAdmin.role !== "ADMIN") {
        throw new Error(
          "Email already belongs to a non-admin account"
        );
      }

      console.log("Admin account already exists");
      return;
    }

    const passwordHash = await hashPassword(data.password);

    const admin = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash,
        role: "ADMIN",
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    console.log("Admin created successfully");
    console.log(admin);

  } catch (error) {
    console.error("Failed to create admin:", error);
    process.exitCode = 1;

  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();
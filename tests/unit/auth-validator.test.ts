import { describe, it, expect } from "vitest";
import {
  registerSchema,
  loginSchema,
} from "../../src/validators/auth.validator.js";

describe("Authentication validation", () => {
  const validUser = {
    name: "Test Student",
    email: "student@example.com",
    password: "Student@123",
  };

  it("accepts valid registration data", () => {
    expect(registerSchema.safeParse(validUser).success).toBe(true);
  });

  it("rejects an invalid email", () => {
    const result = registerSchema.safeParse({
      ...validUser,
      email: "invalid-email",
    });

    expect(result.success).toBe(false);
  });

  it("rejects a short password", () => {
    const result = registerSchema.safeParse({
      ...validUser,
      password: "Ab12",
    });

    expect(result.success).toBe(false);
  });

  it("rejects a password without uppercase letters", () => {
    const result = registerSchema.safeParse({
      ...validUser,
      password: "student123",
    });

    expect(result.success).toBe(false);
  });

  it("rejects a password without numbers", () => {
    const result = registerSchema.safeParse({
      ...validUser,
      password: "StudentPassword",
    });

    expect(result.success).toBe(false);
  });

  it("rejects unauthorized role fields", () => {
    const result = registerSchema.safeParse({
      ...validUser,
      role: "ADMIN",
    });

    expect(result.success).toBe(false);
  });

  it("normalizes email addresses", () => {
    const result = registerSchema.parse({
      ...validUser,
      email: "STUDENT@EXAMPLE.COM",
    });

    expect(result.email).toBe("student@example.com");
  });

  it("accepts valid login credentials", () => {
    const result = loginSchema.safeParse({
      email: validUser.email,
      password: validUser.password,
    });

    expect(result.success).toBe(true);
  });

  it("rejects an empty login password", () => {
    const result = loginSchema.safeParse({
      email: validUser.email,
      password: "",
    });

    expect(result.success).toBe(false);
  });
});
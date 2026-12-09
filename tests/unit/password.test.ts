import { describe, it, expect } from "vitest";
import {
  hashPassword,
  comparePassword,
} from "../../src/utils/password.js";

describe("Password security", () => {
  const password = "Student@123";

  it("hashes passwords instead of storing plain text", async () => {
    const hash = await hashPassword(password);

    expect(hash).not.toBe(password);
    expect(hash.length).toBe(60);
  });

  it("accepts the correct password", async () => {
    const hash = await hashPassword(password);

    expect(
      await comparePassword(password, hash)
    ).toBe(true);
  });

  it("rejects an incorrect password", async () => {
    const hash = await hashPassword(password);

    expect(
      await comparePassword("WrongPassword123", hash)
    ).toBe(false);
  });

  it("generates different hashes for the same password", async () => {
    const firstHash = await hashPassword(password);
    const secondHash = await hashPassword(password);

    expect(firstHash).not.toBe(secondHash);
  });
});
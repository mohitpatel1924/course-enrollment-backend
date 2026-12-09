import { describe, it, expect } from "vitest";
import { generateSlug } from "../../src/utils/slug.js";

describe("Slug generation", () => {
  it("converts course titles into URL-friendly slugs", () => {
    expect(
      generateSlug("Full Stack Web Development")
    ).toBe("full-stack-web-development");
  });

  it("removes special characters", () => {
    expect(
      generateSlug("Java & Spring Boot!")
    ).toBe("java-spring-boot");
  });

  it("handles multiple spaces", () => {
    expect(
      generateSlug("Java    Backend   Development")
    ).toBe("java-backend-development");
  });

  it("removes leading and trailing spaces", () => {
    expect(
      generateSlug("  Python Programming  ")
    ).toBe("python-programming");
  });

  it("normalizes accented characters", () => {
    expect(generateSlug("Café Programming")).toBe(
      "cafe-programming"
    );
  });
});
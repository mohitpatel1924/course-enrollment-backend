import { describe, it, expect } from "vitest";
import {
  canTransition,
  validateTransition,
  isTerminalStatus,
  getAllowedTransitions,
} from "../../src/utils/enrollment-state.js";

describe("Enrollment state machine", () => {
  it("allows pending to confirmed", () => {
    expect(canTransition("PENDING", "CONFIRMED")).toBe(true);
  });

  it("allows confirmed to in progress", () => {
    expect(canTransition("CONFIRMED", "IN_PROGRESS")).toBe(true);
  });

  it("allows in progress to completed", () => {
    expect(canTransition("IN_PROGRESS", "COMPLETED")).toBe(true);
  });

  it("allows pending enrollment cancellation", () => {
    expect(canTransition("PENDING", "CANCELLED")).toBe(true);
  });

  it("allows confirmed enrollment cancellation", () => {
    expect(canTransition("CONFIRMED", "CANCELLED")).toBe(true);
  });

  it("allows in progress enrollment cancellation", () => {
    expect(canTransition("IN_PROGRESS", "CANCELLED")).toBe(true);
  });

  it("prevents skipping directly to completed", () => {
    expect(canTransition("PENDING", "COMPLETED")).toBe(false);
  });

  it("prevents completed enrollment cancellation", () => {
    expect(canTransition("COMPLETED", "CANCELLED")).toBe(false);
  });

  it("prevents reopening cancelled enrollments", () => {
    expect(canTransition("CANCELLED", "CONFIRMED")).toBe(false);
  });

  it("rejects transitions to the same status", () => {
    expect(canTransition("PENDING", "PENDING")).toBe(false);
  });

  it("throws an error for an invalid transition", () => {
    expect(() =>
      validateTransition("PENDING", "COMPLETED")
    ).toThrow();
  });

  it("accepts a valid transition", () => {
    expect(() =>
      validateTransition("PENDING", "CONFIRMED")
    ).not.toThrow();
  });

  it("identifies terminal enrollment statuses", () => {
    expect(isTerminalStatus("COMPLETED")).toBe(true);
    expect(isTerminalStatus("CANCELLED")).toBe(true);
    expect(isTerminalStatus("PENDING")).toBe(false);
  });

  it("returns allowed transitions for pending enrollments", () => {
    expect(getAllowedTransitions("PENDING")).toEqual([
      "CONFIRMED",
      "CANCELLED",
    ]);
  });
});
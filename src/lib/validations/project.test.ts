import { describe, it, expect } from "vitest";
import { createProjectSchema, updateProjectSchema } from "./project";

describe("Project Validation Schema", () => {
  it("should validate a correct project payload", () => {
    const validData = {
      name: "Main Arterial Road Repair",
      description: "Comprehensive resurfacing and drainage restructuring of 4.2km stretch.",
      category: "ROAD_INFRASTRUCTURE" as const,
      location: "Zone 3, North Corridor",
      startDate: "2026-03-01T00:00:00.000Z",
      deadline: "2026-10-31T00:00:00.000Z",
      allocatedBudget: 450000,
      spentBudget: 50000,
      status: "IN_PROGRESS" as const,
      completionPercentage: 25,
      priority: "HIGH" as const,
    };

    const parsed = createProjectSchema.safeParse(validData);
    expect(parsed.success).toBe(true);
  });

  it("should fail when deadline is earlier than start date", () => {
    const invalidDates = {
      name: "Water Filtration Plant",
      description: "Installation of tertiary filtration membrane system.",
      category: "WATER_FACILITIES" as const,
      location: "Sector 9 Water Treatment",
      startDate: "2026-06-01T00:00:00.000Z",
      deadline: "2026-05-01T00:00:00.000Z", // before start date!
      allocatedBudget: 200000,
      status: "PLANNED" as const,
      completionPercentage: 0,
      priority: "MEDIUM" as const,
    };

    const parsed = createProjectSchema.safeParse(invalidDates);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const messages = parsed.error.issues.map((i) => i.message);
      expect(messages.some((m) => m.includes("Deadline must be on or after"))).toBe(true);
    }
  });

  it("should reject negative budgets", () => {
    const negativeBudget = {
      name: "Solar Streetlight Grid",
      description: "Installing 200 high efficiency solar LED units.",
      category: "LIGHTING" as const,
      location: "Downtown Boulevard",
      startDate: "2026-01-01T00:00:00.000Z",
      deadline: "2026-04-01T00:00:00.000Z",
      allocatedBudget: -5000,
      status: "PLANNED" as const,
      completionPercentage: 0,
      priority: "MEDIUM" as const,
    };

    const parsed = createProjectSchema.safeParse(negativeBudget);
    expect(parsed.success).toBe(false);
  });

  it("should validate partial updates properly", () => {
    const validUpdate = {
      completionPercentage: 75,
      spentBudget: 120000,
      status: "IN_PROGRESS" as const,
    };

    const parsed = updateProjectSchema.safeParse(validUpdate);
    expect(parsed.success).toBe(true);
  });
});

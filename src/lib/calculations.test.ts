import { describe, it, expect } from "vitest";
import {
  calculateExpectedProgress,
  isProjectAtRisk,
  isProjectOverdue,
  calculateRemainingDays,
  calculateBudgetUtilization,
  analyzeProjectHealth,
} from "./calculations";

describe("Project Calculations", () => {
  describe("calculateExpectedProgress", () => {
    it("should calculate correct percentage midpoint", () => {
      const start = new Date("2026-01-01T00:00:00Z");
      const deadline = new Date("2026-01-11T00:00:00Z"); // 10 days total
      const current = new Date("2026-01-06T00:00:00Z"); // 5 days elapsed (50%)
      const progress = calculateExpectedProgress(start, deadline, current);
      expect(progress).toBe(50);
    });

    it("should clamp progress to 0 when current date is before start date", () => {
      const start = new Date("2026-02-01T00:00:00Z");
      const deadline = new Date("2026-03-01T00:00:00Z");
      const current = new Date("2026-01-15T00:00:00Z");
      const progress = calculateExpectedProgress(start, deadline, current);
      expect(progress).toBe(0);
    });

    it("should clamp progress to 100 when current date is past deadline", () => {
      const start = new Date("2026-01-01T00:00:00Z");
      const deadline = new Date("2026-02-01T00:00:00Z");
      const current = new Date("2026-03-01T00:00:00Z");
      const progress = calculateExpectedProgress(start, deadline, current);
      expect(progress).toBe(100);
    });

    it("should handle zero duration projects gracefully", () => {
      const start = new Date("2026-01-01T00:00:00Z");
      const deadline = new Date("2026-01-01T00:00:00Z");
      const before = new Date("2025-12-31T00:00:00Z");
      const after = new Date("2026-01-02T00:00:00Z");

      expect(calculateExpectedProgress(start, deadline, before)).toBe(0);
      expect(calculateExpectedProgress(start, deadline, after)).toBe(100);
    });

    it("should handle invalid dates by returning 0", () => {
      expect(calculateExpectedProgress("invalid-date", "2026-01-01")).toBe(0);
      expect(calculateExpectedProgress(null, "2026-01-01")).toBe(0);
      expect(calculateExpectedProgress("2026-01-01", undefined)).toBe(0);
    });
  });

  describe("isProjectAtRisk", () => {
    it("should detect at-risk project when actual progress is more than 10 percentage points behind expected", () => {
      // Expected 60%, Actual 49% -> difference is 11% (> 10%) -> At Risk
      expect(isProjectAtRisk(49, 60)).toBe(true);
      // Expected 60%, Actual 50% -> difference is 10% (not > 10%) -> Not at risk
      expect(isProjectAtRisk(50, 60)).toBe(false);
      // Expected 40%, Actual 50% -> ahead of schedule -> Not at risk
      expect(isProjectAtRisk(50, 40)).toBe(false);
    });
  });

  describe("isProjectOverdue", () => {
    it("should return true when deadline has passed and project is not completed", () => {
      const deadline = new Date("2026-01-01T00:00:00Z");
      const current = new Date("2026-01-02T00:00:00Z");
      expect(isProjectOverdue(deadline, "IN_PROGRESS", current)).toBe(true);
      expect(isProjectOverdue(deadline, "PLANNED", current)).toBe(true);
      expect(isProjectOverdue(deadline, "DELAYED", current)).toBe(true);
    });

    it("should return false when project is COMPLETED, even if deadline has passed", () => {
      const deadline = new Date("2026-01-01T00:00:00Z");
      const current = new Date("2026-01-02T00:00:00Z");
      expect(isProjectOverdue(deadline, "COMPLETED", current)).toBe(false);
    });

    it("should return false when deadline is in the future", () => {
      const deadline = new Date("2026-02-01T00:00:00Z");
      const current = new Date("2026-01-01T00:00:00Z");
      expect(isProjectOverdue(deadline, "IN_PROGRESS", current)).toBe(false);
    });
  });

  describe("calculateRemainingDays", () => {
    it("should return positive days for future deadlines", () => {
      const current = new Date("2026-01-01T00:00:00Z");
      const deadline = new Date("2026-01-06T00:00:00Z");
      expect(calculateRemainingDays(deadline, current)).toBe(5);
    });

    it("should return negative days for past deadlines", () => {
      const current = new Date("2026-01-10T00:00:00Z");
      const deadline = new Date("2026-01-06T00:00:00Z");
      expect(calculateRemainingDays(deadline, current)).toBe(-4);
    });
  });

  describe("calculateBudgetUtilization", () => {
    it("should return correct percentage", () => {
      expect(calculateBudgetUtilization(50000, 100000)).toBe(50);
      expect(calculateBudgetUtilization(25000, 100000)).toBe(25);
      expect(calculateBudgetUtilization(120000, 100000)).toBe(120);
    });

    it("should handle zero or missing allocated budget", () => {
      expect(calculateBudgetUtilization(50000, 0)).toBe(0);
      expect(calculateBudgetUtilization(0, 0)).toBe(0);
    });
  });

  describe("analyzeProjectHealth", () => {
    it("should categorize health correctly", () => {
      const current = new Date("2026-06-01T00:00:00Z");

      // On track project
      const onTrack = analyzeProjectHealth(
        {
          startDate: "2026-01-01",
          deadline: "2026-12-31",
          completionPercentage: 45,
          allocatedBudget: 100000,
          spentBudget: 40000,
          status: "IN_PROGRESS",
        },
        current
      );
      expect(onTrack.healthStatus).toBe("ON_TRACK");

      // At risk project (expected ~41.6%, actual 20% -> >10% gap)
      const atRisk = analyzeProjectHealth(
        {
          startDate: "2026-01-01",
          deadline: "2026-12-31",
          completionPercentage: 20,
          allocatedBudget: 100000,
          spentBudget: 35000,
          status: "IN_PROGRESS",
        },
        current
      );
      expect(atRisk.healthStatus).toBe("AT_RISK");
      expect(atRisk.isAtRisk).toBe(true);

      // Overdue project
      const overdue = analyzeProjectHealth(
        {
          startDate: "2025-01-01",
          deadline: "2026-01-01",
          completionPercentage: 80,
          allocatedBudget: 100000,
          spentBudget: 90000,
          status: "IN_PROGRESS",
        },
        current
      );
      expect(overdue.healthStatus).toBe("OVERDUE");
      expect(overdue.isOverdue).toBe(true);
    });
  });
});

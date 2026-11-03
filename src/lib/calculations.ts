export interface ProjectCalculationResult {
  expectedProgress: number;
  actualProgress: number;
  remainingDays: number;
  budgetUtilization: number;
  isOverdue: boolean;
  isAtRisk: boolean;
  healthStatus: "COMPLETED" | "OVERDUE" | "AT_RISK" | "ON_TRACK";
}

/**
 * Calculates the expected project progress based on timeline.
 * Formula: ((Current date - Start date) / (Deadline - Start date)) * 100
 * Clamped between 0 and 100.
 * Handles invalid dates and zero/negative duration projects gracefully.
 */
export function calculateExpectedProgress(
  startDate: string | Date | undefined | null,
  deadline: string | Date | undefined | null,
  currentDate: Date = new Date()
): number {
  if (!startDate || !deadline) return 0;

  const start = new Date(startDate);
  const end = new Date(deadline);
  const current = new Date(currentDate);

  if (isNaN(start.getTime()) || isNaN(end.getTime()) || isNaN(current.getTime())) {
    return 0;
  }

  const totalDuration = end.getTime() - start.getTime();

  // Zero or negative duration handling
  if (totalDuration <= 0) {
    return current.getTime() >= end.getTime() ? 100 : 0;
  }

  const elapsed = current.getTime() - start.getTime();
  const rawProgress = (elapsed / totalDuration) * 100;

  // Clamp between 0 and 100
  const clamped = Math.max(0, Math.min(100, rawProgress));
  return Math.round(clamped * 10) / 10;
}

/**
 * A project is at risk when actual completion is more than
 * 10 percentage points behind expected progress.
 */
export function isProjectAtRisk(
  actualProgress: number,
  expectedProgress: number
): boolean {
  if (typeof actualProgress !== "number" || typeof expectedProgress !== "number") {
    return false;
  }
  return expectedProgress - actualProgress > 10;
}

/**
 * A project is overdue when its deadline has passed and it is not completed.
 * Does NOT mark a project as completed merely because time passed.
 */
export function isProjectOverdue(
  deadline: string | Date | undefined | null,
  status: string,
  currentDate: Date = new Date()
): boolean {
  if (!deadline) return false;
  if (status === "COMPLETED") return false;

  const end = new Date(deadline);
  const current = new Date(currentDate);

  if (isNaN(end.getTime()) || isNaN(current.getTime())) {
    return false;
  }

  return current.getTime() > end.getTime();
}

/**
 * Calculates remaining days until deadline.
 * Positive number = days remaining.
 * Negative number = days overdue.
 */
export function calculateRemainingDays(
  deadline: string | Date | undefined | null,
  currentDate: Date = new Date()
): number {
  if (!deadline) return 0;

  const end = new Date(deadline);
  const current = new Date(currentDate);

  if (isNaN(end.getTime()) || isNaN(current.getTime())) {
    return 0;
  }

  const diffTime = end.getTime() - current.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Calculates budget utilization percentage.
 * Formula: (Spent / Allocated) * 100
 */
export function calculateBudgetUtilization(
  spentBudget: number = 0,
  allocatedBudget: number = 0
): number {
  if (!allocatedBudget || allocatedBudget <= 0) return 0;
  const percentage = (spentBudget / allocatedBudget) * 100;
  return Math.round(percentage * 10) / 10;
}

/**
 * Comprehensive project status analysis
 */
export function analyzeProjectHealth(project: {
  startDate: string | Date;
  deadline: string | Date;
  completionPercentage?: number;
  allocatedBudget?: number;
  spentBudget?: number;
  status: string;
}, currentDate: Date = new Date()): ProjectCalculationResult {
  const actualProgress = project.completionPercentage || 0;
  const expectedProgress = calculateExpectedProgress(
    project.startDate,
    project.deadline,
    currentDate
  );
  const remainingDays = calculateRemainingDays(project.deadline, currentDate);
  const budgetUtilization = calculateBudgetUtilization(
    project.spentBudget || 0,
    project.allocatedBudget || 0
  );
  const overdue = isProjectOverdue(project.deadline, project.status, currentDate);
  const atRisk = !overdue && project.status !== "COMPLETED" && isProjectAtRisk(actualProgress, expectedProgress);

  let healthStatus: "COMPLETED" | "OVERDUE" | "AT_RISK" | "ON_TRACK" = "ON_TRACK";
  if (project.status === "COMPLETED") {
    healthStatus = "COMPLETED";
  } else if (overdue || project.status === "DELAYED") {
    healthStatus = "OVERDUE";
  } else if (atRisk) {
    healthStatus = "AT_RISK";
  }

  return {
    expectedProgress,
    actualProgress,
    remainingDays,
    budgetUtilization,
    isOverdue: overdue,
    isAtRisk: atRisk,
    healthStatus,
  };
}

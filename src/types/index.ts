import { ProjectCalculationResult } from "@/lib/calculations";
import { ProjectCategory, ProjectPriority, ProjectStatus } from "@/models/Project";

export interface UserSession {
  userId: string;
  email: string;
  name: string;
  role: "ADMIN" | "OFFICIAL" | "FIELD_STAFF";
  department?: string;
}

export interface VendorSummary {
  _id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  licenseNumber: string;
  category: string;
  rating: number;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED";
}

export interface OfficialSummary {
  _id: string;
  name: string;
  email: string;
  department?: string;
  role: string;
}

export interface TaskItem {
  _id: string;
  title: string;
  description?: string;
  assignedTo?: {
    _id: string;
    name: string;
    email: string;
  };
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "BLOCKED";
  dueDate?: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  createdAt: string;
}

export interface ProgressUpdateItem {
  _id: string;
  percentage: number;
  notes: string;
  mediaUrls?: string[];
  recordedAt: string;
  submittedBy?: {
    _id: string;
    name: string;
    role: string;
  };
  projectId?: {
    _id: string;
    name: string;
  };
}

export interface AlertItem {
  _id: string;
  title: string;
  message: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  isResolved: boolean;
  createdAt: string;
  projectId?: {
    _id: string;
    name: string;
  };
}

export interface ProjectItem {
  _id: string;
  name: string;
  description: string;
  category: ProjectCategory;
  location: string;
  coordinates?: {
    latitude?: number;
    longitude?: number;
  };
  startDate: string;
  deadline: string;
  allocatedBudget: number;
  spentBudget: number;
  assignedVendor?: VendorSummary;
  responsibleOfficial?: OfficialSummary;
  status: ProjectStatus;
  completionPercentage: number;
  priority: ProjectPriority;
  isDeleted: boolean;
  isDemo: boolean;
  health: ProjectCalculationResult;
  tasks?: TaskItem[];
  progressUpdates?: ProgressUpdateItem[];
  alerts?: AlertItem[];
  createdAt: string;
  updatedAt: string;
}

export interface DashboardResponse {
  success: boolean;
  isEmpty: boolean;
  summary: {
    totalProjects: number;
    activeProjects: number;
    completedProjects: number;
    delayedProjects: number;
    totalAllocatedBudget: number;
    totalSpentBudget: number;
    overallCompletion: number;
  };
  statusOverview: { status: string; count: number; percentage: number }[];
  completionChartData: {
    name: string;
    actualProgress: number;
    expectedProgress: number;
  }[];
  budgetChartData: {
    category: string;
    allocated: number;
    spent: number;
    projectsCount: number;
  }[];
  recentProjects: ProjectItem[];
  upcomingDeadlines: ProjectItem[];
  criticalAlerts: AlertItem[];
  recentProgressUpdates: ProgressUpdateItem[];
}

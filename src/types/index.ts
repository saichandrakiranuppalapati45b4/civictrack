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
  assignedProjectsCount?: number;
  totalContractValue?: number;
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
  projectId?: {
    _id: string;
    name: string;
    projectCode?: string;
  };
  assignedTo?: {
    _id: string;
    name: string;
    email: string;
    role?: string;
  };
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "BLOCKED";
  startDate?: string;
  dueDate?: string;
  completionPercentage?: number;
  priority: "LOW" | "MEDIUM" | "HIGH";
  isDemo?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type AttachmentRecordType = "PROGRESS_UPDATE" | "ASSET" | "MAINTENANCE" | "PROJECT";
export type AttachmentCategory =
  | "SITE_PHOTO"
  | "INSPECTION_VIDEO"
  | "DAMAGE_REPORT"
  | "MAINTENANCE_RECORD"
  | "EQUIPMENT_PHOTO"
  | "EQUIPMENT_CONDITION"
  | "GENERAL";

export interface AttachmentItem {
  _id: string;
  projectId?: {
    _id: string;
    name: string;
    projectCode?: string;
  } | string;
  recordType: AttachmentRecordType;
  recordId: string;
  category: AttachmentCategory;
  originalFilename: string;
  s3Key: string;
  contentType: string;
  fileSize: number;
  caption?: string;
  uploadedBy?: {
    _id: string;
    name: string;
    email?: string;
    role?: string;
  };
  isVerified: boolean;
  isDemo?: boolean;
  createdAt: string;
  updatedAt?: string;
  url?: string; // Presigned view/download URL (generated dynamically)
}

export interface ProgressUpdateItem {
  _id: string;
  percentage: number;
  newPercentage?: number;
  previousPercentage?: number;
  workCompleted?: string;
  issues?: string;
  notes: string;
  mediaUrls?: string[];
  attachments?: AttachmentItem[];
  recordedAt: string;
  submittedBy?: {
    _id: string;
    name: string;
    role: string;
    email?: string;
  };
  projectId?: {
    _id: string;
    name: string;
    projectCode?: string;
    status?: string;
  };
  linkedTasks?: {
    _id: string;
    title: string;
    status?: string;
  }[];
  isDemo?: boolean;
  createdAt?: string;
}

export interface AssetItem {
  _id: string;
  name: string;
  assetTag: string;
  category: string;
  location: string;
  status: "OPERATIONAL" | "NEEDS_REPAIR" | "DECOMMISSIONED" | "MAINTENANCE" | "REPAIR" | "RETIRED";
  purchaseDate?: string;
  value: number;
  purchasePrice?: number;
  serialNumber?: string;
  attachments?: AttachmentItem[];
  attachmentCount?: number;
  projectId?: {
    _id: string;
    name: string;
    projectCode?: string;
  };
  maintenanceCount?: number;
  lastMaintenanceDate?: string;
  lastServicedDate?: string;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MaintenanceItem {
  _id: string;
  assetId: {
    _id: string;
    name: string;
    assetTag: string;
    category?: string;
    location?: string;
    status?: string;
  };
  type: "SCHEDULED" | "EMERGENCY" | "INSPECTION" | "PREVENTIVE" | "CORRECTIVE";
  description: string;
  scheduledDate: string;
  completedDate?: string;
  cost: number;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "SCHEDULED" | "CANCELLED";
  performedBy?: {
    _id: string;
    name: string;
    email: string;
    role?: string;
  };
  responsiblePerson?: string;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AlertItem {
  _id: string;
  title: string;
  message?: string;
  description?: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  isResolved: boolean;
  createdAt: string;
  projectId?: {
    _id: string;
    name: string;
    projectCode?: string;
  };
}

export interface ProjectItem {
  _id: string;
  name: string;
  projectCode?: string;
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
  attachments?: AttachmentItem[];
  alerts?: AlertItem[];
  createdAt: string;
  updatedAt: string;
}

export interface DashboardRoleStats {
  totalVendors?: number;
  totalAssets?: number;
  openTasks: number;
  inProgressTasks: number;
  completedTasks: number;
  blockedTasks: number;
  myAssignedTasks: number;
  myCompletedTasks: number;
  myProgressReports: number;
  pendingMaintenance: number;
}

export interface DashboardResponse {
  success: boolean;
  isEmpty: boolean;
  role?: UserSession["role"];
  roleStats?: DashboardRoleStats;
  assignedTasks?: TaskItem[];
  summary: {
    totalProjects: number;
    activeProjects: number;
    completedProjects: number;
    delayedProjects: number;
    totalAllocatedBudget: number;
    totalSpentBudget: number;
    totalRemainingBudget?: number;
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

export interface GeoJsonGeometry {
  type: "Point" | "Polygon" | "MultiPolygon";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  coordinates: any;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface GeoJsonFeature<P = Record<string, any>> {
  type: "Feature";
  id?: string;
  geometry: GeoJsonGeometry;
  properties: P;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface GeoJsonFeatureCollection<P = Record<string, any>> {
  type: "FeatureCollection";
  features: GeoJsonFeature<P>[];
}

export interface WardBoundaryItem {
  _id: string;
  name: string;
  code?: string;
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: number[][][] | number[][][][];
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  properties?: Record<string, any>;
  source?: string;
  isVerified: boolean;
  createdAt?: string;
}

export interface GisProjectsSummary {
  totalProjects: number;
  mappedProjects: number;
  unmappedProjects: number;
}


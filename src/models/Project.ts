import mongoose, { Document, Model, Schema, Types } from "mongoose";

export type ProjectStatus =
  | "PLANNED"
  | "IN_PROGRESS"
  | "ON_HOLD"
  | "COMPLETED"
  | "DELAYED";

export type ProjectCategory =
  | "ROAD_INFRASTRUCTURE"
  | "WATER_FACILITIES"
  | "SANITATION"
  | "LIGHTING"
  | "WASTE_MANAGEMENT"
  | "PUBLIC_BUILDINGS"
  | "OTHER";

export type ProjectPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface IProject extends Document {
  name: string;
  projectCode?: string;
  description: string;
  category: ProjectCategory;
  location: string;
  coordinates?: {
    latitude?: number;
    longitude?: number;
  };
  startDate: Date;
  deadline: Date;
  allocatedBudget: number;
  spentBudget: number;
  assignedVendor?: Types.ObjectId;
  responsibleOfficial?: Types.ObjectId;
  status: ProjectStatus;
  completionPercentage: number;
  priority: ProjectPriority;
  isDeleted: boolean;
  deletedAt?: Date;
  deletedBy?: Types.ObjectId;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>(
  {
    name: { type: String, required: true, trim: true, index: true },
    projectCode: { type: String, trim: true, index: true },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: [
        "ROAD_INFRASTRUCTURE",
        "WATER_FACILITIES",
        "SANITATION",
        "LIGHTING",
        "WASTE_MANAGEMENT",
        "PUBLIC_BUILDINGS",
        "OTHER",
      ],
      required: true,
      index: true,
    },
    location: { type: String, required: true, trim: true, index: true },
    coordinates: {
      latitude: { type: Number },
      longitude: { type: Number },
    },
    startDate: { type: Date, required: true },
    deadline: { type: Date, required: true, index: true },
    allocatedBudget: { type: Number, required: true, min: 0 },
    spentBudget: { type: Number, default: 0, min: 0 },
    assignedVendor: {
      type: Schema.Types.ObjectId,
      ref: "Vendor",
      index: true,
    },
    responsibleOfficial: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    status: {
      type: String,
      enum: ["PLANNED", "IN_PROGRESS", "ON_HOLD", "COMPLETED", "DELAYED"],
      default: "PLANNED",
      index: true,
    },
    completionPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    priority: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "URGENT"],
      default: "MEDIUM",
      index: true,
    },
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date },
    deletedBy: { type: Schema.Types.ObjectId, ref: "User" },
    isDemo: { type: Boolean, default: false, index: true },
  },
  {
    timestamps: true,
  }
);

// Helpful compound indexes
ProjectSchema.index({ isDeleted: 1, status: 1 });
ProjectSchema.index({ isDeleted: 1, category: 1 });
ProjectSchema.index({ isDeleted: 1, deadline: 1 });

export const Project: Model<IProject> =
  mongoose.models.Project || mongoose.model<IProject>("Project", ProjectSchema);

export default Project;

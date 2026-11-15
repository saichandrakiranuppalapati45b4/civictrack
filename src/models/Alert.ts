import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IAlert extends Document {
  projectId?: Types.ObjectId;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  title: string;
  message?: string;
  description?: string;
  isResolved: boolean;
  resolvedAt?: Date;
  resolvedBy?: Types.ObjectId;
  isDemo?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AlertSchema = new Schema<IAlert>(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      index: true,
    },
    severity: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
      default: "MEDIUM",
      index: true,
    },
    title: { type: String, required: true, trim: true },
    message: { type: String, trim: true },
    description: { type: String, trim: true },
    isResolved: { type: Boolean, default: false, index: true },
    resolvedAt: { type: Date },
    resolvedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    isDemo: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

export const Alert: Model<IAlert> =
  mongoose.models.Alert || mongoose.model<IAlert>("Alert", AlertSchema);

export default Alert;

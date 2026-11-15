import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface ITask extends Document {
  projectId: Types.ObjectId;
  title: string;
  description?: string;
  assignedTo?: Types.ObjectId;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "BLOCKED";
  startDate?: Date;
  dueDate?: Date;
  completionPercentage?: number;
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  isDemo?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const TaskSchema = new Schema<ITask>(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    status: {
      type: String,
      enum: ["PENDING", "IN_PROGRESS", "COMPLETED", "BLOCKED"],
      default: "PENDING",
      index: true,
    },
    startDate: { type: Date },
    dueDate: { type: Date },
    completionPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    priority: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
      default: "MEDIUM",
    },
    isDemo: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

export const Task: Model<ITask> =
  mongoose.models.Task || mongoose.model<ITask>("Task", TaskSchema);

export default Task;

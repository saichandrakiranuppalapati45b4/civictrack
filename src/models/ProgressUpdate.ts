import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IProgressUpdate extends Document {
  projectId: Types.ObjectId;
  submittedBy: Types.ObjectId;
  percentage: number;
  previousPercentage?: number;
  workCompleted?: string;
  issues?: string;
  linkedTasks?: Types.ObjectId[];
  notes: string;
  mediaUrls: string[];
  recordedAt: Date;
  isDemo?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ProgressUpdateSchema = new Schema<IProgressUpdate>(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    submittedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    percentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    previousPercentage: {
      type: Number,
      min: 0,
      max: 100,
    },
    workCompleted: { type: String, trim: true },
    issues: { type: String, trim: true },
    linkedTasks: [
      {
        type: Schema.Types.ObjectId,
        ref: "Task",
      },
    ],
    notes: { type: String, required: true, trim: true },
    mediaUrls: [{ type: String, trim: true }],
    recordedAt: { type: Date, default: Date.now },
    isDemo: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

export const ProgressUpdate: Model<IProgressUpdate> =
  mongoose.models.ProgressUpdate ||
  mongoose.model<IProgressUpdate>("ProgressUpdate", ProgressUpdateSchema);

export default ProgressUpdate;

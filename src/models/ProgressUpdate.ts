import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IProgressUpdate extends Document {
  projectId: Types.ObjectId;
  submittedBy: Types.ObjectId;
  percentage: number;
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

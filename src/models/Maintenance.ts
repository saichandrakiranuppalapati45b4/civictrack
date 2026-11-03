import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IMaintenance extends Document {
  assetId: Types.ObjectId;
  type: "SCHEDULED" | "EMERGENCY" | "INSPECTION";
  description: string;
  scheduledDate: Date;
  completedDate?: Date;
  cost: number;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED";
  isDemo?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const MaintenanceSchema = new Schema<IMaintenance>(
  {
    assetId: {
      type: Schema.Types.ObjectId,
      ref: "Asset",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["SCHEDULED", "EMERGENCY", "INSPECTION"],
      default: "SCHEDULED",
    },
    description: { type: String, required: true, trim: true },
    scheduledDate: { type: Date, required: true },
    completedDate: { type: Date },
    cost: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ["PENDING", "IN_PROGRESS", "COMPLETED"],
      default: "PENDING",
      index: true,
    },
    isDemo: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

export const Maintenance: Model<IMaintenance> =
  mongoose.models.Maintenance ||
  mongoose.model<IMaintenance>("Maintenance", MaintenanceSchema);

export default Maintenance;

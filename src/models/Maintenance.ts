import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IMaintenance extends Document {
  assetId: Types.ObjectId;
  type: "SCHEDULED" | "EMERGENCY" | "INSPECTION" | "PREVENTIVE" | "CORRECTIVE";
  description: string;
  scheduledDate: Date;
  completedDate?: Date;
  cost: number;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "SCHEDULED" | "CANCELLED";
  performedBy?: Types.ObjectId;
  responsiblePerson?: string;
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
      enum: ["SCHEDULED", "EMERGENCY", "INSPECTION", "PREVENTIVE", "CORRECTIVE"],
      default: "SCHEDULED",
    },
    description: { type: String, required: true, trim: true },
    scheduledDate: { type: Date, required: true },
    completedDate: { type: Date },
    cost: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ["PENDING", "IN_PROGRESS", "COMPLETED", "SCHEDULED", "CANCELLED"],
      default: "PENDING",
      index: true,
    },
    performedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    responsiblePerson: { type: String, trim: true },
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

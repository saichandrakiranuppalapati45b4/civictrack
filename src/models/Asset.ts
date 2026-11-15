import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IAsset extends Document {
  name: string;
  assetTag: string;
  category: string;
  location: string;
  status: "OPERATIONAL" | "NEEDS_REPAIR" | "DECOMMISSIONED" | "MAINTENANCE" | "REPAIR" | "RETIRED";
  purchaseDate?: Date;
  value: number;
  purchasePrice?: number;
  serialNumber?: string;
  projectId?: Types.ObjectId;
  isDemo?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AssetSchema = new Schema<IAsset>(
  {
    name: { type: String, required: true, trim: true },
    assetTag: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    category: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["OPERATIONAL", "NEEDS_REPAIR", "DECOMMISSIONED", "MAINTENANCE", "REPAIR", "RETIRED"],
      default: "OPERATIONAL",
      index: true,
    },
    purchaseDate: { type: Date },
    value: { type: Number, default: 0, min: 0 },
    purchasePrice: { type: Number, min: 0 },
    serialNumber: { type: String, trim: true },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      index: true,
    },
    isDemo: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

export const Asset: Model<IAsset> =
  mongoose.models.Asset || mongoose.model<IAsset>("Asset", AssetSchema);

export default Asset;

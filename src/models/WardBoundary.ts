import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IWardBoundary extends Document {
  name: string;
  code?: string;
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: number[][][] | number[][][][];
  };
  properties: Record<string, unknown>;
  importedBy: Types.ObjectId;
  source: string;
  isVerified: boolean;
  isDemo?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const WardBoundarySchema = new Schema<IWardBoundary>(
  {
    name: { type: String, required: true, trim: true, index: true },
    code: { type: String, trim: true, index: true },
    geometry: {
      type: {
        type: String,
        enum: ["Polygon", "MultiPolygon"],
        required: true,
      },
      coordinates: {
        type: Schema.Types.Mixed,
        required: true,
      },
    },
    properties: {
      type: Schema.Types.Mixed,
      default: {},
    },
    importedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    source: {
      type: String,
      default: "Official Verified GeoJSON Survey",
    },
    isVerified: {
      type: Boolean,
      default: true,
      index: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// 2dsphere index for spatial queries
WardBoundarySchema.index({ geometry: "2dsphere" });

export const WardBoundary: Model<IWardBoundary> =
  mongoose.models.WardBoundary ||
  mongoose.model<IWardBoundary>("WardBoundary", WardBoundarySchema);

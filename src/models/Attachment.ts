import mongoose, { Document, Model, Schema, Types } from "mongoose";

export type AttachmentRecordType = "PROGRESS_UPDATE" | "ASSET" | "MAINTENANCE" | "PROJECT";
export type AttachmentCategory =
  | "SITE_PHOTO"
  | "INSPECTION_VIDEO"
  | "DAMAGE_REPORT"
  | "MAINTENANCE_RECORD"
  | "EQUIPMENT_PHOTO"
  | "EQUIPMENT_CONDITION"
  | "GENERAL";

export interface IAttachment extends Document {
  projectId?: Types.ObjectId;
  recordType: AttachmentRecordType;
  recordId: Types.ObjectId;
  category: AttachmentCategory;
  originalFilename: string;
  s3Key: string;
  contentType: string;
  fileSize: number; // bytes
  caption?: string;
  uploadedBy: Types.ObjectId;
  isVerified: boolean;
  isDemo?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AttachmentSchema = new Schema<IAttachment>(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      index: true,
    },
    recordType: {
      type: String,
      enum: ["PROGRESS_UPDATE", "ASSET", "MAINTENANCE", "PROJECT"],
      required: true,
      index: true,
    },
    recordId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    category: {
      type: String,
      enum: [
        "SITE_PHOTO",
        "INSPECTION_VIDEO",
        "DAMAGE_REPORT",
        "MAINTENANCE_RECORD",
        "EQUIPMENT_PHOTO",
        "EQUIPMENT_CONDITION",
        "GENERAL",
      ],
      default: "SITE_PHOTO",
      index: true,
    },
    originalFilename: { type: String, required: true, trim: true },
    s3Key: { type: String, required: true, unique: true, trim: true, index: true },
    contentType: { type: String, required: true, trim: true },
    fileSize: { type: Number, required: true, min: 0 },
    caption: { type: String, trim: true },
    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    isVerified: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

AttachmentSchema.index({ recordType: 1, recordId: 1, createdAt: -1 });

export const Attachment: Model<IAttachment> =
  mongoose.models.Attachment ||
  mongoose.model<IAttachment>("Attachment", AttachmentSchema);

export default Attachment;

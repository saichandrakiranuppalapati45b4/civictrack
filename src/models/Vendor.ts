import mongoose, { Document, Model, Schema } from "mongoose";

export interface IVendor extends Document {
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  licenseNumber: string;
  category: string;
  rating: number;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  isDemo?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const VendorSchema = new Schema<IVendor>(
  {
    name: { type: String, required: true, trim: true, index: true },
    contactPerson: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    licenseNumber: { type: String, required: true, unique: true, trim: true },
    category: { type: String, required: true, trim: true },
    rating: { type: Number, default: 5.0, min: 0, max: 5 },
    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE", "SUSPENDED"],
      default: "ACTIVE",
      index: true,
    },
    isDemo: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

export const Vendor: Model<IVendor> =
  mongoose.models.Vendor || mongoose.model<IVendor>("Vendor", VendorSchema);

export default Vendor;

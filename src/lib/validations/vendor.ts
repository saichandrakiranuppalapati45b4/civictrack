import { z } from "zod";

export const VENDOR_STATUSES = ["ACTIVE", "INACTIVE", "SUSPENDED"] as const;

export const VENDOR_CATEGORIES = [
  "Civil Infrastructure & Roads",
  "Water Supply & Pipelines",
  "Sanitation & Public Works",
  "Electrical & Street Lighting",
  "Waste Management & Recycling",
  "Public Buildings & Architecture",
  "Equipment & Material Supply",
  "IT & Smart City Systems",
  "Maintenance & Repair Services",
  "General Contracting",
] as const;

export const createVendorSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Firm or contractor name must be at least 2 characters")
    .max(150, "Name cannot exceed 150 characters"),
  contactPerson: z
    .string()
    .trim()
    .min(2, "Contact person name must be at least 2 characters")
    .max(120, "Contact person name cannot exceed 120 characters"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address")
    .max(150, "Email cannot exceed 150 characters"),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid phone number")
    .max(25, "Phone number cannot exceed 25 characters"),
  licenseNumber: z
    .string()
    .trim()
    .min(2, "License number must be at least 2 characters")
    .max(80, "License number cannot exceed 80 characters"),
  category: z
    .string()
    .trim()
    .min(2, "Please select or enter a category")
    .max(100, "Category cannot exceed 100 characters"),
  rating: z
    .number({ error: "Rating must be a number between 0 and 5" })
    .min(0, "Rating cannot be less than 0")
    .max(5, "Rating cannot exceed 5")
    .default(5.0),
  status: z.enum(VENDOR_STATUSES).default("ACTIVE"),
});

export type CreateVendorInput = z.infer<typeof createVendorSchema>;

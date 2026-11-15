import { z } from "zod";

export const PROJECT_CATEGORIES = [
  "ROAD_INFRASTRUCTURE",
  "WATER_FACILITIES",
  "SANITATION",
  "LIGHTING",
  "WASTE_MANAGEMENT",
  "PUBLIC_BUILDINGS",
  "OTHER",
] as const;

export const PROJECT_STATUSES = [
  "PLANNED",
  "IN_PROGRESS",
  "ON_HOLD",
  "COMPLETED",
  "DELAYED",
] as const;

export const PROJECT_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const createProjectSchema = z
  .object({
    name: z
      .string()
      .min(3, "Project name must be at least 3 characters")
      .max(150, "Project name cannot exceed 150 characters")
      .trim(),
    projectCode: z.string().max(50).trim().optional(),
    description: z
      .string()
      .min(10, "Description must be at least 10 characters")
      .max(3000, "Description cannot exceed 3000 characters")
      .trim(),
    category: z.enum(PROJECT_CATEGORIES, {
      error: "Please select a valid project category",
    }),
    location: z
      .string()
      .min(2, "Location must be at least 2 characters")
      .max(200, "Location cannot exceed 200 characters")
      .trim(),
    coordinates: z
      .object({
        latitude: z.number().min(-90).max(90).optional(),
        longitude: z.number().min(-180).max(180).optional(),
      })
      .optional(),
    startDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
      message: "Please enter a valid start date",
    }),
    deadline: z.string().refine((val) => !isNaN(Date.parse(val)), {
      message: "Please enter a valid deadline date",
    }),
    allocatedBudget: z
      .number({
        error: "Allocated budget must be a positive number",
      })
      .min(0, "Allocated budget cannot be negative"),
    spentBudget: z.number().min(0, "Spent budget cannot be negative").optional(),
    assignedVendor: z
      .string()
      .refine((val) => !val || objectIdRegex.test(val), {
        message: "Invalid vendor ID format",
      })
      .optional()
      .nullable(),
    responsibleOfficial: z
      .string()
      .refine((val) => !val || objectIdRegex.test(val), {
        message: "Invalid official ID format",
      })
      .optional()
      .nullable(),
    status: z.enum(PROJECT_STATUSES),
    completionPercentage: z
      .number()
      .min(0, "Completion percentage cannot be less than 0%")
      .max(100, "Completion percentage cannot exceed 100%"),
    priority: z.enum(PROJECT_PRIORITIES),
  })
  .refine(
    (data) => {
      const start = new Date(data.startDate).getTime();
      const end = new Date(data.deadline).getTime();
      return end >= start;
    },
    {
      message: "Deadline must be on or after the start date",
      path: ["deadline"],
    }
  );

export const updateProjectSchema = z
  .object({
    name: z.string().min(3).max(150).trim().optional(),
    projectCode: z.string().max(50).trim().optional(),
    description: z.string().min(10).max(3000).trim().optional(),
    category: z.enum(PROJECT_CATEGORIES).optional(),
    location: z.string().min(2).max(200).trim().optional(),
    coordinates: z
      .object({
        latitude: z.number().min(-90).max(90).optional(),
        longitude: z.number().min(-180).max(180).optional(),
      })
      .optional(),
    startDate: z
      .string()
      .refine((val) => !isNaN(Date.parse(val)), {
        message: "Invalid start date",
      })
      .optional(),
    deadline: z
      .string()
      .refine((val) => !isNaN(Date.parse(val)), {
        message: "Invalid deadline",
      })
      .optional(),
    allocatedBudget: z.number().min(0).optional(),
    spentBudget: z.number().min(0).optional(),
    assignedVendor: z
      .string()
      .refine((val) => !val || objectIdRegex.test(val), {
        message: "Invalid vendor ID format",
      })
      .optional()
      .nullable(),
    responsibleOfficial: z
      .string()
      .refine((val) => !val || objectIdRegex.test(val), {
        message: "Invalid official ID format",
      })
      .optional()
      .nullable(),
    status: z.enum(PROJECT_STATUSES).optional(),
    completionPercentage: z.number().min(0).max(100).optional(),
    priority: z.enum(PROJECT_PRIORITIES).optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.deadline) {
        return (
          new Date(data.deadline).getTime() >= new Date(data.startDate).getTime()
        );
      }
      return true;
    },
    {
      message: "Deadline must be on or after start date",
      path: ["deadline"],
    }
  );

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

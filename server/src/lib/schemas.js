import { z } from "zod";

export const PLATFORM_TYPES = ["job_board", "government", "agency", "company_careers", "international"];

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .url("Enter a valid URL")
  .refine((u) => /^https?:\/\//i.test(u), "URL must start with http:// or https://");

const optionalUrl = z.preprocess(
  (v) => (v === "" || v == null ? null : v),
  httpUrl.nullable()
);

const optionalDate = z.preprocess(
  (v) => (v === "" || v == null ? null : v),
  z.coerce.date().nullable()
);

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(255),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(1).max(100),
});

// Used by administrators (create/update) and when approving a submission.
export const websiteSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(150),
  url: httpUrl,
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(1000),
  platform_type: z.enum(PLATFORM_TYPES),
  sector: z.enum(["public", "private"]).default("private"),
  coverage: z.enum(["local", "international"]).default("local"),
  geographic_coverage: z.string().trim().min(1).max(100).default("Namibia"),
  application_method: z.string().trim().min(1).max(200).default("Apply on the original website"),
  registration_required: z.boolean().default(false),
  cv_upload_supported: z.boolean().default(false),
  organization_name: z
    .string()
    .trim()
    .max(150)
    .nullish()
    .transform((v) => v || null),
  category_ids: z.array(z.number().int().positive()).max(10).default([]),
  is_active: z.boolean().default(true),
});

// Registered users submit the same details (no is_active) plus a note.
export const submissionSchema = websiteSchema.omit({ is_active: true }).extend({
  notes: z.string().trim().max(500).nullish().transform((v) => v || null),
});

export const rejectSchema = z.object({
  admin_notes: z.string().trim().max(500).nullish().transform((v) => v || null),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).nullish().transform((v) => v || null),
  is_general: z.boolean().default(false),
});

export const vacancySchema = z.object({
  website_id: z.number().int().positive(),
  title: z.string().trim().min(3, "Title is too short").max(300),
  url: optionalUrl,
  posted_at: optionalDate,
  expires_at: optionalDate,
  is_active: z.boolean().default(true),
});

export const vacancyUpdateSchema = vacancySchema.omit({ website_id: true }).partial();

export const sourceSchema = z
  .object({
    method: z.enum(["manual", "rss", "api"]),
    source_url: optionalUrl,
    is_active: z.boolean().default(true),
  })
  .refine((s) => s.method === "manual" || s.source_url, {
    message: "A source URL is required for RSS and API sources",
    path: ["source_url"],
  });

export const userUpdateSchema = z
  .object({
    role: z.enum(["user", "admin"]).optional(),
    is_active: z.boolean().optional(),
  })
  .refine((u) => u.role !== undefined || u.is_active !== undefined, {
    message: "Nothing to update",
  });

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  message: z.string().trim().min(10, "Message is too short").max(2000),
});

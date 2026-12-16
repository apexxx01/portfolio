import { z } from "zod";

export const projectStatusSchema = z.enum(["live", "wip", "archived", "no-demo"]);

export const projectsQuerySchema = z.object({
  tag: z.string().trim().min(1).max(64).optional(),
  status: projectStatusSchema.optional(),
  featured: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  hackathon: z.string().trim().min(1).max(120).optional(),
  sort: z
    .enum(["sortOrder", "title", "startedAt", "shippedAt", "stars"])
    .default("sortOrder"),
  order: z.enum(["asc", "desc"]).default("asc"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const writingQuerySchema = z.object({
  tag: z.string().trim().min(1).max(64).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const slugParamSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9-]+$/i, "Slug must be alphanumeric with hyphens");

export const contactInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().email("Valid email is required").max(254),
  subject: z.string().trim().max(200).optional().default(""),
  message: z.string().trim().min(5, "Message must be at least 5 characters").max(5000),
  website: z.string().optional().default(""),
  turnstileToken: z.string().optional().default(""),
});

export const adminProjectCreateSchema = z.object({
  slug: slugParamSchema,
  title: z.string().trim().min(1).max(160),
  tagline: z.string().max(300).default(""),
  longDescription: z.string().max(50_000).default(""),
  status: projectStatusSchema.default("wip"),
  featured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(10_000).default(0),
  liveUrl: z.string().url().nullable().optional(),
  repoUrl: z.string().url().nullable().optional(),
  repoIsPublic: z.boolean().default(true),
  demoVideoUrl: z.string().url().nullable().optional(),
  writeupUrl: z.string().url().nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(64)).max(30).default([]),
  techStack: z.array(z.string().trim().min(1).max(64)).max(40).default([]),
  hackathon: z.string().trim().max(160).nullable().optional(),
  startedAt: z.string().datetime().nullable().optional(),
  shippedAt: z.string().datetime().nullable().optional(),
  coverImageUrl: z.string().url().nullable().optional(),
  coverImageAlt: z.string().max(300).nullable().optional(),
  isDraft: z.boolean().default(false),
});

export const adminProjectUpdateSchema = adminProjectCreateSchema.partial();

export const adminReorderSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.number().int().positive(),
        sortOrder: z.number().int().min(0).max(10_000),
      }),
    )
    .min(1)
    .max(500),
});

export const adminProfileUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  handle: z.string().trim().min(1).max(64).optional(),
  location: z.string().trim().min(1).max(120).optional(),
  bio: z.string().max(10_000).optional(),
  socialLinks: z
    .object({
      github: z.string().url().optional(),
      devto: z.string().url().optional(),
      huggingface: z.string().url().optional(),
      kaggle: z.string().url().optional(),
      x: z.string().url().optional(),
      linkedin: z.string().url().optional(),
      website: z.string().url().optional(),
    })
    .optional(),
});

export const adminRedirectCreateSchema = z.object({
  slug: slugParamSchema,
  targetUrl: z.string().url(),
  statusCode: z.union([z.literal(301), z.literal(302), z.literal(307), z.literal(308)]).default(302),
  isActive: z.boolean().default(true),
  description: z.string().max(300).default(""),
});

export const adminRedirectUpdateSchema = adminRedirectCreateSchema.partial();

export const adminMessageUpdateSchema = z.object({
  status: z.enum(["new", "read", "replied", "archived", "spam"]),
});

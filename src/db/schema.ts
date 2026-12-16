import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const projectStatusEnum = pgEnum("project_status", [
  "live",
  "wip",
  "archived",
  "no-demo",
]);

export const contactStatusEnum = pgEnum("contact_status", [
  "new",
  "read",
  "replied",
  "archived",
  "spam",
]);

export type ProjectStatus = (typeof projectStatusEnum.enumValues)[number];
export type ContactStatus = (typeof contactStatusEnum.enumValues)[number];

export interface SocialLinks {
  github?: string;
  devto?: string;
  huggingface?: string;
  kaggle?: string;
  x?: string;
  linkedin?: string;
  website?: string;
}

export const projects = pgTable(
  "projects",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    tagline: text("tagline").notNull().default(""),
    longDescription: text("long_description").notNull().default(""),
    status: projectStatusEnum("status").notNull().default("wip"),
    featured: boolean("featured").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    liveUrl: text("live_url"),
    repoUrl: text("repo_url"),
    repoIsPublic: boolean("repo_is_public").notNull().default(true),
    demoVideoUrl: text("demo_video_url"),
    writeupUrl: text("writeup_url"),
    tags: text("tags").array().notNull().default([]),
    techStack: text("tech_stack").array().notNull().default([]),
    hackathon: text("hackathon"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    shippedAt: timestamp("shipped_at", { withTimezone: true }),
    coverImageUrl: text("cover_image_url"),
    coverImageAlt: text("cover_image_alt"),

    // GitHub enrichment metadata
    githubStars: integer("github_stars"),
    githubLastPushAt: timestamp("github_last_push_at", { withTimezone: true }),
    githubLanguages: jsonb("github_languages").$type<Record<string, number>>(),
    githubTopics: text("github_topics").array().notNull().default([]),
    githubEtag: text("github_etag"),
    githubSyncedAt: timestamp("github_synced_at", { withTimezone: true }),

    // Link health state
    isHealthy: boolean("is_healthy").notNull().default(true),
    consecutiveFailures: integer("consecutive_failures").notNull().default(0),
    lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),

    // Publishing lifecycle
    isDraft: boolean("is_draft").notNull().default(false),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("projects_slug_uq").on(table.slug),
    index("projects_status_idx").on(table.status),
    index("projects_sort_order_idx").on(table.sortOrder),
    index("projects_featured_idx").on(table.featured),
  ],
);

export const projectSlugHistory = pgTable(
  "project_slug_history",
  {
    id: serial("id").primaryKey(),
    projectId: integer("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    oldSlug: text("old_slug").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("project_slug_history_old_slug_uq").on(table.oldSlug),
    index("project_slug_history_project_id_idx").on(table.projectId),
  ],
);

export const profile = pgTable("profile", {
  id: integer("id").primaryKey().default(1),
  name: text("name").notNull(),
  handle: text("handle").notNull(),
  location: text("location").notNull(),
  bio: text("bio").notNull().default(""),
  socialLinks: jsonb("social_links").$type<SocialLinks>().notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const writing = pgTable(
  "writing",
  {
    id: serial("id").primaryKey(),
    externalId: text("external_id").notNull(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    bodyMarkdown: text("body_markdown").notNull().default(""),
    canonicalUrl: text("canonical_url"),
    devtoUrl: text("devto_url").notNull(),
    tags: text("tags").array().notNull().default([]),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    readingTimeMinutes: integer("reading_time_minutes"),
    coverImageUrl: text("cover_image_url"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    syncedAt: timestamp("synced_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("writing_external_id_uq").on(table.externalId),
    uniqueIndex("writing_slug_uq").on(table.slug),
    index("writing_published_at_idx").on(table.publishedAt),
  ],
);

export const contactMessages = pgTable(
  "contact_messages",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    subject: text("subject").notNull().default(""),
    message: text("message").notNull(),
    ipHash: text("ip_hash").notNull(),
    userAgent: text("user_agent"),
    status: contactStatusEnum("status").notNull().default("new"),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("contact_messages_status_idx").on(table.status),
    index("contact_messages_created_at_idx").on(table.createdAt),
  ],
);

export const linkChecks = pgTable(
  "link_checks",
  {
    id: serial("id").primaryKey(),
    projectId: integer("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    statusCode: integer("status_code"),
    ok: boolean("ok").notNull(),
    latencyMs: integer("latency_ms").notNull(),
    error: text("error"),
    checkedAt: timestamp("checked_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("link_checks_project_id_checked_at_idx").on(table.projectId, table.checkedAt),
    index("link_checks_checked_at_idx").on(table.checkedAt),
  ],
);

export const clickEvents = pgTable(
  "click_events",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    targetUrl: text("target_url").notNull(),
    ipHash: text("ip_hash").notNull(),
    referrer: text("referrer"),
    userAgent: text("user_agent"),
    clickedAt: timestamp("clicked_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("click_events_slug_idx").on(table.slug),
    index("click_events_clicked_at_idx").on(table.clickedAt),
  ],
);

export const redirects = pgTable(
  "redirects",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    targetUrl: text("target_url").notNull(),
    statusCode: integer("status_code").notNull().default(302),
    isActive: boolean("is_active").notNull().default(true),
    description: text("description").notNull().default(""),
    clickCount: integer("click_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("redirects_slug_uq").on(table.slug)],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    actor: text("actor").notNull(),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    diff: jsonb("diff").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("audit_logs_entity_idx").on(table.entityType, table.entityId),
    index("audit_logs_created_at_idx").on(table.createdAt),
  ],
);

export const goneResources = pgTable(
  "gone_resources",
  {
    id: serial("id").primaryKey(),
    path: text("path").notNull(),
    reason: text("reason").notNull().default(""),
    goneAt: timestamp("gone_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("gone_resources_path_uq").on(table.path)],
);

export const pageViews = pgTable(
  "page_views",
  {
    id: serial("id").primaryKey(),
    path: text("path").notNull(),
    ipHash: text("ip_hash").notNull(),
    viewedAt: timestamp("viewed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("page_views_path_idx").on(table.path),
    index("page_views_viewed_at_idx").on(table.viewedAt),
  ],
);

export const webmentions = pgTable(
  "webmentions",
  {
    id: serial("id").primaryKey(),
    sourceUrl: text("source_url").notNull(),
    targetUrl: text("target_url").notNull(),
    verified: boolean("verified").notNull().default(false),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("webmentions_target_url_idx").on(table.targetUrl)],
);

export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
export type Profile = typeof profile.$inferSelect;
export type WritingPost = typeof writing.$inferSelect;
export type ContactMessage = typeof contactMessages.$inferSelect;
export type LinkCheck = typeof linkChecks.$inferSelect;
export type ClickEvent = typeof clickEvents.$inferSelect;
export type Redirect = typeof redirects.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;

import { getEnv } from "@/lib/env";

export function buildOpenApiSpec() {
  const siteUrl = getEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");

  return {
    openapi: "3.1.0",
    info: {
      title: "Portfolio Public API",
      version: "1.0.0",
      description:
        "Versioned, read-only, cached public API for projects, profile, synced writing, and link health status.",
    },
    servers: [{ url: `${siteUrl}/api/v1` }],
    paths: {
      "/projects": {
        get: {
          summary: "List published projects",
          parameters: [
            { name: "tag", in: "query", schema: { type: "string" } },
            {
              name: "status",
              in: "query",
              schema: { type: "string", enum: ["live", "wip", "archived", "no-demo"] },
            },
            { name: "featured", in: "query", schema: { type: "boolean" } },
            { name: "hackathon", in: "query", schema: { type: "string" } },
            {
              name: "sort",
              in: "query",
              schema: {
                type: "string",
                enum: ["sortOrder", "title", "startedAt", "shippedAt", "stars"],
                default: "sortOrder",
              },
            },
            {
              name: "order",
              in: "query",
              schema: { type: "string", enum: ["asc", "desc"], default: "asc" },
            },
            { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
            {
              name: "limit",
              in: "query",
              schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
            },
          ],
          responses: {
            "200": { description: "Paginated list of projects" },
            "400": { description: "Invalid query parameters" },
          },
        },
      },
      "/projects/{slug}": {
        get: {
          summary: "Get a single project by slug",
          parameters: [
            { name: "slug", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "200": { description: "Project record" },
            "301": { description: "Moved permanently to a newer slug" },
            "404": { description: "Project not found" },
            "410": { description: "Project permanently removed" },
          },
        },
      },
      "/profile": {
        get: {
          summary: "Get portfolio profile metadata",
          responses: {
            "200": { description: "Profile record" },
          },
        },
      },
      "/writing": {
        get: {
          summary: "List synced dev.to writing posts",
          parameters: [
            { name: "tag", in: "query", schema: { type: "string" } },
            { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
            {
              name: "limit",
              in: "query",
              schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
            },
          ],
          responses: {
            "200": { description: "Paginated writing posts" },
            "400": { description: "Invalid query parameters" },
          },
        },
      },
      "/status": {
        get: {
          summary: "Link health summary across monitored live projects",
          responses: {
            "200": { description: "Link health status summary" },
          },
        },
      },
      "/openapi.json": {
        get: {
          summary: "OpenAPI 3.1 schema document",
          responses: {
            "200": { description: "OpenAPI JSON document" },
          },
        },
      },
    },
  };
}

import { z } from "zod";

export * from "./logging";
export * from "./project-events";
export * from "./validation";

export const platformSurfaceSchema = z.enum([
  "projects",
  "workflow",
  "companion-gateway"
]);

export const appHealthSchema = z.object({
  service: z.string(),
  status: z.enum(["ok", "degraded"]),
  version: z.string(),
  surfaces: z.array(platformSurfaceSchema)
});

export type AppHealth = z.infer<typeof appHealthSchema>;

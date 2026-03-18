import { z } from "zod";

/**
 * Common parameters shared by all shape creation tools.
 */
export const shapeBaseSchema = {
  pageId: z.string().describe("Target page ID (e.g. 'page:xxx')"),
  x: z.number().describe("X position on canvas"),
  y: z.number().describe("Y position on canvas"),
  rotation: z
    .number()
    .default(0)
    .describe("Rotation in radians (default 0)"),
  opacity: z
    .number()
    .min(0)
    .max(1)
    .default(1)
    .describe("Opacity from 0 to 1 (default 1)"),
  isLocked: z
    .boolean()
    .default(false)
    .describe("Whether the shape is locked (default false)"),
  parentId: z
    .string()
    .optional()
    .describe("Parent frame or group ID for nesting"),
};

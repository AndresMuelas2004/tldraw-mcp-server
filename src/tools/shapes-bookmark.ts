import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { createShapeId } from "../utils/ids.js";
import { success, error } from "../utils/response.js";
import { getDefaultBookmarkProps } from "../utils/defaults.js";
import { shapeBaseSchema } from "../schemas/shape-base.js";

export function register(server: McpServer) {
  server.tool(
    "tldraw_create_bookmark",
    "Create a bookmark shape that displays a URL preview card.",
    {
      ...shapeBaseSchema,
      url: z.string().describe("URL for the bookmark"),
      w: z.number().min(1).default(300).describe("Bookmark width"),
      h: z.number().min(1).default(320).describe("Bookmark height"),
      assetId: z.string().optional().describe("Optional asset ID for bookmark metadata"),
    },
    async (params) => {
      const page = state.getRecord(params.pageId);
      if (!page || page.typeName !== "page") {
        return error(`Page not found: ${params.pageId}`);
      }

      const shapeId = createShapeId();
      const index = state.getNextIndex(params.pageId);
      const defaults = getDefaultBookmarkProps();

      state.addRecord({
        id: shapeId,
        typeName: "shape",
        type: "bookmark",
        x: params.x,
        y: params.y,
        rotation: params.rotation,
        isLocked: params.isLocked,
        opacity: params.opacity,
        parentId: params.parentId || params.pageId,
        index,
        meta: {},
        props: {
          ...defaults,
          url: params.url,
          w: params.w,
          h: params.h,
          assetId: params.assetId || null,
        },
      });

      return success({ shapeId, type: "bookmark" });
    }
  );
}

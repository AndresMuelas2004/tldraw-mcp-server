import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { createShapeId } from "../utils/ids.js";
import { success, error } from "../utils/response.js";
import { getDefaultImageProps } from "../utils/defaults.js";
import { shapeBaseSchema } from "../schemas/shape-base.js";

export function register(server: McpServer) {
  server.tool(
    "tldraw_create_image",
    "Create an image shape. Requires an asset ID (create one first with tldraw_create_asset).",
    {
      ...shapeBaseSchema,
      assetId: z.string().describe("Asset ID for the image (from tldraw_create_asset)"),
      w: z.number().min(1).default(300).describe("Image width"),
      h: z.number().min(1).default(300).describe("Image height"),
      altText: z.string().default("").describe("Alt text for accessibility"),
      flipX: z.boolean().default(false).describe("Flip horizontally"),
      flipY: z.boolean().default(false).describe("Flip vertically"),
    },
    async (params) => {
      const page = state.getRecord(params.pageId);
      if (!page || page.typeName !== "page") {
        return error(`Page not found: ${params.pageId}`);
      }

      const asset = state.getRecord(params.assetId);
      if (!asset || asset.typeName !== "asset") {
        return error(`Asset not found: ${params.assetId}`);
      }

      const shapeId = createShapeId();
      const index = state.getNextIndex(params.pageId);
      const defaults = getDefaultImageProps();

      state.addRecord({
        id: shapeId,
        typeName: "shape",
        type: "image",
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
          assetId: params.assetId,
          w: params.w,
          h: params.h,
          altText: params.altText,
          flipX: params.flipX,
          flipY: params.flipY,
        },
      });

      return success({ shapeId, type: "image" });
    }
  );
}

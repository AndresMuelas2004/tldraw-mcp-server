import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { createShapeId } from "../utils/ids.js";
import { success, error } from "../utils/response.js";
import { getDefaultFrameProps } from "../utils/defaults.js";
import { shapeBaseSchema } from "../schemas/shape-base.js";

export function register(server: McpServer) {
  server.tool(
    "tldraw_create_frame",
    "Create a frame shape. Frames act as containers — other shapes can be reparented into them using tldraw_reparent_shapes.",
    {
      ...shapeBaseSchema,
      w: z.number().min(1).default(600).describe("Frame width"),
      h: z.number().min(1).default(400).describe("Frame height"),
      name: z.string().default("").describe("Frame label"),
    },
    async (params) => {
      const page = state.getRecord(params.pageId);
      if (!page || page.typeName !== "page") {
        return error(`Page not found: ${params.pageId}`);
      }

      const shapeId = createShapeId();
      const index = state.getNextIndex(params.pageId);
      const defaults = getDefaultFrameProps();

      state.addRecord({
        id: shapeId,
        typeName: "shape",
        type: "frame",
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
          w: params.w,
          h: params.h,
          name: params.name,
        },
      });

      return success({ shapeId, type: "frame" });
    }
  );
}

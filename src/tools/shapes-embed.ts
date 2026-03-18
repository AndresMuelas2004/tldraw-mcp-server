import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { createShapeId } from "../utils/ids.js";
import { success, error } from "../utils/response.js";
import { getDefaultEmbedProps } from "../utils/defaults.js";
import { shapeBaseSchema } from "../schemas/shape-base.js";

export function register(server: McpServer) {
  server.tool(
    "tldraw_create_embed",
    "Create an embed shape for external content (YouTube, Figma, CodeSandbox, Google Maps, etc.).",
    {
      ...shapeBaseSchema,
      url: z.string().describe("URL to embed"),
      w: z.number().min(1).default(500).describe("Embed width"),
      h: z.number().min(1).default(350).describe("Embed height"),
    },
    async (params) => {
      const page = state.getRecord(params.pageId);
      if (!page || page.typeName !== "page") {
        return error(`Page not found: ${params.pageId}`);
      }

      const shapeId = createShapeId();
      const index = state.getNextIndex(params.pageId);
      const defaults = getDefaultEmbedProps();

      state.addRecord({
        id: shapeId,
        typeName: "shape",
        type: "embed",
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
        },
      });

      return success({ shapeId, type: "embed" });
    }
  );
}

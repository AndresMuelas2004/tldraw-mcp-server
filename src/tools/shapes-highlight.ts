import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { createShapeId } from "../utils/ids.js";
import { success, error } from "../utils/response.js";
import { getDefaultHighlightProps } from "../utils/defaults.js";
import { encodeDrawPoints, DrawPoint } from "../utils/draw-encoding.js";
import { shapeBaseSchema } from "../schemas/shape-base.js";
import { ColorEnum, SizeEnum } from "../schemas/shared-styles.js";

export function register(server: McpServer) {
  server.tool(
    "tldraw_create_highlight",
    "Create a highlighter stroke shape from an array of points. Similar to draw but with translucent highlight appearance.",
    {
      ...shapeBaseSchema,
      points: z
        .array(
          z.object({
            x: z.number(),
            y: z.number(),
            z: z.number().optional().describe("Pressure (0-1, default 0.5)"),
          })
        )
        .min(1)
        .describe("Array of points for the highlight stroke"),
      color: ColorEnum.default("yellow").describe("Highlight color"),
      size: SizeEnum.default("m").describe("Stroke size"),
    },
    async (params) => {
      const page = state.getRecord(params.pageId);
      if (!page || page.typeName !== "page") {
        return error(`Page not found: ${params.pageId}`);
      }

      const shapeId = createShapeId();
      const index = state.getNextIndex(params.pageId);
      const defaults = getDefaultHighlightProps();

      const encodedPoints = encodeDrawPoints(params.points as DrawPoint[]);

      state.addRecord({
        id: shapeId,
        typeName: "shape",
        type: "highlight",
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
          color: params.color,
          size: params.size,
          segments: [{ type: "free", points: encodedPoints }],
        },
      });

      return success({ shapeId, type: "highlight", pointCount: params.points.length });
    }
  );
}

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { createShapeId } from "../utils/ids.js";
import { success, error } from "../utils/response.js";
import { getDefaultDrawProps } from "../utils/defaults.js";
import { encodeDrawPoints, DrawPoint } from "../utils/draw-encoding.js";
import { shapeBaseSchema } from "../schemas/shape-base.js";
import { ColorEnum, FillEnum, DashEnum, SizeEnum } from "../schemas/shared-styles.js";

export function register(server: McpServer) {
  server.tool(
    "tldraw_create_draw",
    "Create a freehand drawing shape from an array of points. Points are encoded into tldraw's internal format automatically.",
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
        .describe("Array of points for the freehand stroke"),
      color: ColorEnum.default("black").describe("Stroke color"),
      fill: FillEnum.default("none").describe("Fill style (for closed shapes)"),
      dash: DashEnum.default("draw").describe("Dash style"),
      size: SizeEnum.default("m").describe("Stroke size"),
      isClosed: z.boolean().default(false).describe("Whether the shape is closed"),
    },
    async (params) => {
      const page = state.getRecord(params.pageId);
      if (!page || page.typeName !== "page") {
        return error(`Page not found: ${params.pageId}`);
      }

      const shapeId = createShapeId();
      const index = state.getNextIndex(params.pageId);
      const defaults = getDefaultDrawProps();

      const encodedPoints = encodeDrawPoints(params.points as DrawPoint[]);

      state.addRecord({
        id: shapeId,
        typeName: "shape",
        type: "draw",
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
          fill: params.fill,
          dash: params.dash,
          size: params.size,
          isClosed: params.isClosed,
          segments: [{ type: "free", points: encodedPoints }],
        },
      });

      return success({ shapeId, type: "draw", pointCount: params.points.length });
    }
  );
}

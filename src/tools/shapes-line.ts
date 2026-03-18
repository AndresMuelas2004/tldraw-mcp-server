import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { createShapeId } from "../utils/ids.js";
import { success, error } from "../utils/response.js";
import { getDefaultLineProps } from "../utils/defaults.js";
import { getFirstIndex, getIndexAbove } from "../utils/indices.js";
import { shapeBaseSchema } from "../schemas/shape-base.js";
import { ColorEnum, DashEnum, SizeEnum, SplineEnum } from "../schemas/shared-styles.js";

export function register(server: McpServer) {
  server.tool(
    "tldraw_create_line",
    "Create a line shape with multiple control points. Supports straight line segments or cubic spline interpolation.",
    {
      ...shapeBaseSchema,
      points: z
        .array(z.object({ x: z.number(), y: z.number() }))
        .min(2)
        .describe("Array of control points (minimum 2)"),
      spline: SplineEnum.default("line").describe("Interpolation: 'line' for straight segments, 'cubic' for smooth curves"),
      color: ColorEnum.default("black").describe("Line color"),
      dash: DashEnum.default("draw").describe("Dash style"),
      size: SizeEnum.default("m").describe("Line thickness"),
    },
    async (params) => {
      const page = state.getRecord(params.pageId);
      if (!page || page.typeName !== "page") {
        return error(`Page not found: ${params.pageId}`);
      }

      const shapeId = createShapeId();
      const index = state.getNextIndex(params.pageId);
      const defaults = getDefaultLineProps();

      // Build points record with fractional indices
      const pointsRecord: Record<
        string,
        { id: string; index: string; x: number; y: number }
      > = {};
      let pointIndex = getFirstIndex();
      for (let i = 0; i < params.points.length; i++) {
        const id = `p_${i}`;
        pointsRecord[id] = {
          id,
          index: pointIndex,
          x: params.points[i].x,
          y: params.points[i].y,
        };
        pointIndex = getIndexAbove(pointIndex);
      }

      state.addRecord({
        id: shapeId,
        typeName: "shape",
        type: "line",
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
          spline: params.spline,
          color: params.color,
          dash: params.dash,
          size: params.size,
          points: pointsRecord,
        },
      });

      return success({ shapeId, type: "line", pointCount: params.points.length });
    }
  );
}

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { createShapeId, createBindingId } from "../utils/ids.js";
import { success, error } from "../utils/response.js";
import { textToRichText } from "../utils/rich-text.js";
import { getDefaultArrowProps } from "../utils/defaults.js";
import { shapeBaseSchema } from "../schemas/shape-base.js";
import {
  ColorEnum,
  FillEnum,
  DashEnum,
  SizeEnum,
  FontEnum,
  ArrowheadEnum,
} from "../schemas/shared-styles.js";

const BindingSchema = z.object({
  targetShapeId: z.string().describe("Shape ID to bind to"),
  normalizedAnchor: z
    .object({ x: z.number(), y: z.number() })
    .default({ x: 0.5, y: 0.5 })
    .describe("Anchor point normalized 0-1"),
  isExact: z.boolean().default(false).describe("Exact binding (no margin)"),
  isPrecise: z.boolean().default(false).describe("Precise binding (to exact anchor)"),
});

export function register(server: McpServer) {
  server.tool(
    "tldraw_create_arrow",
    "Create an arrow shape. Supports straight, curved (bend), and auto-binding to shapes. Set startBinding/endBinding to connect the arrow to shapes.",
    {
      ...shapeBaseSchema,
      startX: z.number().default(0).describe("Start point X (relative to shape position)"),
      startY: z.number().default(0).describe("Start point Y (relative to shape position)"),
      endX: z.number().default(200).describe("End point X (relative to shape position)"),
      endY: z.number().default(0).describe("End point Y (relative to shape position)"),
      bend: z.number().default(0).describe("Bend amount (0=straight, positive=curve right, negative=curve left)"),
      color: ColorEnum.default("black").describe("Arrow color"),
      fill: FillEnum.default("none").describe("Fill style"),
      dash: DashEnum.default("draw").describe("Dash style"),
      size: SizeEnum.default("m").describe("Size style"),
      font: FontEnum.default("draw").describe("Font for label"),
      arrowheadStart: ArrowheadEnum.default("none").describe("Start arrowhead type"),
      arrowheadEnd: ArrowheadEnum.default("arrow").describe("End arrowhead type"),
      text: z.string().default("").describe("Arrow label text"),
      labelColor: ColorEnum.default("black").describe("Label color"),
      startBinding: BindingSchema.optional().describe("Bind start to a shape"),
      endBinding: BindingSchema.optional().describe("Bind end to a shape"),
    },
    async (params) => {
      const page = state.getRecord(params.pageId);
      if (!page || page.typeName !== "page") {
        return error(`Page not found: ${params.pageId}`);
      }

      const shapeId = createShapeId();
      const index = state.getNextIndex(params.pageId);
      const defaults = getDefaultArrowProps();

      state.addRecord({
        id: shapeId,
        typeName: "shape",
        type: "arrow",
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
          start: { x: params.startX, y: params.startY },
          end: { x: params.endX, y: params.endY },
          bend: params.bend,
          color: params.color,
          fill: params.fill,
          dash: params.dash,
          size: params.size,
          font: params.font,
          arrowheadStart: params.arrowheadStart,
          arrowheadEnd: params.arrowheadEnd,
          text: textToRichText(params.text),
          labelColor: params.labelColor,
        },
      });

      const bindingsCreated: string[] = [];

      // Create start binding
      if (params.startBinding) {
        const target = state.getShape(params.startBinding.targetShapeId);
        if (!target) {
          return error(`Start binding target not found: ${params.startBinding.targetShapeId}`);
        }
        const bindingId = createBindingId();
        state.addRecord({
          id: bindingId,
          typeName: "binding",
          type: "arrow",
          fromId: shapeId,
          toId: params.startBinding.targetShapeId,
          props: {
            terminal: "start",
            normalizedAnchor: params.startBinding.normalizedAnchor,
            isExact: params.startBinding.isExact,
            isPrecise: params.startBinding.isPrecise,
          },
          meta: {},
        });
        bindingsCreated.push(bindingId);
      }

      // Create end binding
      if (params.endBinding) {
        const target = state.getShape(params.endBinding.targetShapeId);
        if (!target) {
          return error(`End binding target not found: ${params.endBinding.targetShapeId}`);
        }
        const bindingId = createBindingId();
        state.addRecord({
          id: bindingId,
          typeName: "binding",
          type: "arrow",
          fromId: shapeId,
          toId: params.endBinding.targetShapeId,
          props: {
            terminal: "end",
            normalizedAnchor: params.endBinding.normalizedAnchor,
            isExact: params.endBinding.isExact,
            isPrecise: params.endBinding.isPrecise,
          },
          meta: {},
        });
        bindingsCreated.push(bindingId);
      }

      return success({
        shapeId,
        type: "arrow",
        bindings: bindingsCreated,
      });
    }
  );
}

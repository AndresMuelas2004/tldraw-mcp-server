import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { createShapeId } from "../utils/ids.js";
import { success, error } from "../utils/response.js";
import { textToRichText } from "../utils/rich-text.js";
import { getDefaultGeoProps } from "../utils/defaults.js";
import { shapeBaseSchema } from "../schemas/shape-base.js";
import {
  ColorEnum,
  FillEnum,
  DashEnum,
  SizeEnum,
  FontEnum,
  AlignEnum,
  VerticalAlignEnum,
  GeoEnum,
} from "../schemas/shared-styles.js";

export function register(server: McpServer) {
  server.tool(
    "tldraw_create_geo",
    "Create a geometric shape. 20 subtypes available: rectangle, ellipse, triangle, diamond, pentagon, hexagon, octagon, star, rhombus, rhombus-2, oval, trapezoid, arrow-right, arrow-left, arrow-up, arrow-down, x-box, check-box, cloud, heart. Supports text labels inside the shape.",
    {
      ...shapeBaseSchema,
      w: z.number().min(1).default(200).describe("Width"),
      h: z.number().min(1).default(200).describe("Height"),
      geo: GeoEnum.default("rectangle").describe("Geometry subtype"),
      color: ColorEnum.default("black").describe("Shape color"),
      fill: FillEnum.default("none").describe("Fill style"),
      dash: DashEnum.default("draw").describe("Dash style"),
      size: SizeEnum.default("m").describe("Size style"),
      font: FontEnum.default("draw").describe("Font for text label"),
      text: z.string().default("").describe("Text label inside the shape"),
      align: AlignEnum.default("middle").describe("Horizontal text alignment"),
      verticalAlign: VerticalAlignEnum.default("middle").describe("Vertical text alignment"),
      labelColor: ColorEnum.default("black").describe("Label text color"),
    },
    async (params) => {
      const page = state.getRecord(params.pageId);
      if (!page || page.typeName !== "page") {
        return error(`Page not found: ${params.pageId}`);
      }

      const shapeId = createShapeId();
      const index = state.getNextIndex(params.pageId);
      const defaults = getDefaultGeoProps();

      state.addRecord({
        id: shapeId,
        typeName: "shape",
        type: "geo",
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
          geo: params.geo,
          w: params.w,
          h: params.h,
          color: params.color,
          fill: params.fill,
          dash: params.dash,
          size: params.size,
          font: params.font,
          text: textToRichText(params.text),
          align: params.align,
          verticalAlign: params.verticalAlign,
          labelColor: params.labelColor,
        },
      });

      return success({ shapeId, type: "geo", geo: params.geo });
    }
  );
}

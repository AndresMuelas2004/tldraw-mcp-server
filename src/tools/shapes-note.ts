import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { createShapeId } from "../utils/ids.js";
import { success, error } from "../utils/response.js";
import { textToRichText } from "../utils/rich-text.js";
import { getDefaultNoteProps } from "../utils/defaults.js";
import { shapeBaseSchema } from "../schemas/shape-base.js";
import {
  ColorEnum,
  SizeEnum,
  FontEnum,
  AlignEnum,
  VerticalAlignEnum,
} from "../schemas/shared-styles.js";

export function register(server: McpServer) {
  server.tool(
    "tldraw_create_note",
    "Create a sticky note shape. Notes have a fixed square size and colored background.",
    {
      ...shapeBaseSchema,
      text: z.string().default("").describe("Note text content"),
      color: ColorEnum.default("yellow").describe("Note background color"),
      size: SizeEnum.default("m").describe("Text size"),
      font: FontEnum.default("draw").describe("Font style"),
      align: AlignEnum.default("middle").describe("Horizontal text alignment"),
      verticalAlign: VerticalAlignEnum.default("middle").describe("Vertical text alignment"),
      labelColor: ColorEnum.default("black").describe("Text color"),
    },
    async (params) => {
      const page = state.getRecord(params.pageId);
      if (!page || page.typeName !== "page") {
        return error(`Page not found: ${params.pageId}`);
      }

      const shapeId = createShapeId();
      const index = state.getNextIndex(params.pageId);
      const defaults = getDefaultNoteProps();

      state.addRecord({
        id: shapeId,
        typeName: "shape",
        type: "note",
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
          text: textToRichText(params.text),
          color: params.color,
          size: params.size,
          font: params.font,
          align: params.align,
          verticalAlign: params.verticalAlign,
          labelColor: params.labelColor,
        },
      });

      return success({ shapeId, type: "note" });
    }
  );
}

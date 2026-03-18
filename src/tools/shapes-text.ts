import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { createShapeId } from "../utils/ids.js";
import { success, error } from "../utils/response.js";
import { textToRichText } from "../utils/rich-text.js";
import { getDefaultTextProps } from "../utils/defaults.js";
import { shapeBaseSchema } from "../schemas/shape-base.js";
import { ColorEnum, SizeEnum, FontEnum, AlignEnum } from "../schemas/shared-styles.js";

export function register(server: McpServer) {
  server.tool(
    "tldraw_create_text",
    "Create a text shape on the canvas.",
    {
      ...shapeBaseSchema,
      text: z.string().describe("Text content"),
      color: ColorEnum.default("black").describe("Text color"),
      size: SizeEnum.default("m").describe("Text size"),
      font: FontEnum.default("draw").describe("Font style"),
      textAlign: AlignEnum.default("start").describe("Text alignment"),
      w: z.number().min(1).default(200).describe("Width"),
      autoSize: z.boolean().default(true).describe("Auto-size width to fit text"),
      scale: z.number().default(1).describe("Text scale"),
    },
    async (params) => {
      const page = state.getRecord(params.pageId);
      if (!page || page.typeName !== "page") {
        return error(`Page not found: ${params.pageId}`);
      }

      const shapeId = createShapeId();
      const index = state.getNextIndex(params.pageId);
      const defaults = getDefaultTextProps();

      state.addRecord({
        id: shapeId,
        typeName: "shape",
        type: "text",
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
          textAlign: params.textAlign,
          w: params.w,
          autoSize: params.autoSize,
          scale: params.scale,
        },
      });

      return success({ shapeId, type: "text" });
    }
  );
}

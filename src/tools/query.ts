import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { success, error } from "../utils/response.js";

export function register(server: McpServer) {
  // ─── tldraw_list_shapes ─────────────────────────────
  server.tool(
    "tldraw_list_shapes",
    "List shapes on a page. Optionally filter by shape type and/or color.",
    {
      pageId: z.string().describe("Page ID to list shapes from"),
      type: z.string().optional().describe("Filter by shape type (geo, text, arrow, draw, etc.)"),
      color: z.string().optional().describe("Filter by color"),
    },
    async ({ pageId, type, color }) => {
      const page = state.getRecord(pageId);
      if (!page || page.typeName !== "page") {
        return error(`Page not found: ${pageId}`);
      }

      let shapes = state.getAllShapesOnPage(pageId);

      if (type) {
        shapes = shapes.filter((s) => s.type === type);
      }
      if (color) {
        shapes = shapes.filter((s) => {
          const props = s.props as Record<string, unknown>;
          return props && props.color === color;
        });
      }

      const result = shapes.map((s) => ({
        id: s.id,
        type: s.type,
        x: s.x,
        y: s.y,
        parentId: s.parentId,
        index: s.index,
      }));

      return success({ shapes: result, count: result.length });
    }
  );

  // ─── tldraw_get_shape ───────────────────────────────
  server.tool(
    "tldraw_get_shape",
    "Get full details of a shape including all its properties.",
    {
      shapeId: z.string().describe("Shape ID to inspect"),
    },
    async ({ shapeId }) => {
      const shape = state.getShape(shapeId);
      if (!shape) {
        return error(`Shape not found: ${shapeId}`);
      }
      return success(shape);
    }
  );

  // ─── tldraw_get_bindings_for_shape ──────────────────
  server.tool(
    "tldraw_get_bindings_for_shape",
    "Get all bindings (arrow connections) that involve a specific shape.",
    {
      shapeId: z.string().describe("Shape ID to find bindings for"),
    },
    async ({ shapeId }) => {
      const shape = state.getShape(shapeId);
      if (!shape) {
        return error(`Shape not found: ${shapeId}`);
      }

      const bindings = state.getBindingsForShape(shapeId);
      return success({ bindings, count: bindings.length });
    }
  );
}

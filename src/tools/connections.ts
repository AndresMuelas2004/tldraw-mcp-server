import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { createBindingId } from "../utils/ids.js";
import { success, error } from "../utils/response.js";

export function register(server: McpServer) {
  // ─── tldraw_bind_arrow ──────────────────────────────
  server.tool(
    "tldraw_bind_arrow",
    "Bind an arrow's start or end terminal to a target shape. This creates a visual connection that follows the shape when moved.",
    {
      arrowId: z.string().describe("Arrow shape ID"),
      terminal: z.enum(["start", "end"]).describe("Which end to bind"),
      targetShapeId: z.string().describe("Shape ID to bind to"),
      normalizedAnchor: z
        .object({ x: z.number(), y: z.number() })
        .default({ x: 0.5, y: 0.5 })
        .describe("Anchor point on target (normalized 0-1)"),
      isExact: z.boolean().default(false).describe("Exact binding (no margin)"),
      isPrecise: z.boolean().default(false).describe("Precise binding (to exact anchor)"),
    },
    async ({ arrowId, terminal, targetShapeId, normalizedAnchor, isExact, isPrecise }) => {
      const arrow = state.getShape(arrowId);
      if (!arrow || arrow.type !== "arrow") {
        return error(`Arrow not found or not an arrow: ${arrowId}`);
      }

      const target = state.getShape(targetShapeId);
      if (!target) {
        return error(`Target shape not found: ${targetShapeId}`);
      }

      // Remove existing binding for this terminal
      const existingBindings = state.getBindings().filter(
        (b) =>
          b.fromId === arrowId &&
          (b.props as Record<string, unknown>)?.terminal === terminal
      );
      for (const b of existingBindings) {
        state.deleteRecord(b.id);
      }

      const bindingId = createBindingId();
      state.addRecord({
        id: bindingId,
        typeName: "binding",
        type: "arrow",
        fromId: arrowId,
        toId: targetShapeId,
        props: {
          terminal,
          normalizedAnchor,
          isExact,
          isPrecise,
        },
        meta: {},
      });

      return success({ bindingId, arrowId, terminal, targetShapeId });
    }
  );

  // ─── tldraw_unbind_arrow ────────────────────────────
  server.tool(
    "tldraw_unbind_arrow",
    "Remove the binding from an arrow's start or end terminal.",
    {
      arrowId: z.string().describe("Arrow shape ID"),
      terminal: z.enum(["start", "end"]).describe("Which terminal to unbind"),
    },
    async ({ arrowId, terminal }) => {
      const arrow = state.getShape(arrowId);
      if (!arrow || arrow.type !== "arrow") {
        return error(`Arrow not found or not an arrow: ${arrowId}`);
      }

      const bindings = state.getBindings().filter(
        (b) =>
          b.fromId === arrowId &&
          (b.props as Record<string, unknown>)?.terminal === terminal
      );

      if (bindings.length === 0) {
        return error(`No binding found for ${arrowId} terminal ${terminal}`);
      }

      for (const b of bindings) {
        state.deleteRecord(b.id);
      }

      return success({
        message: `Unbound ${terminal} terminal`,
        arrowId,
        terminal,
        removed: bindings.length,
      });
    }
  );

  // ─── tldraw_list_bindings ───────────────────────────
  server.tool(
    "tldraw_list_bindings",
    "List all bindings (arrow connections) in the document, optionally filtered by page.",
    {
      pageId: z.string().optional().describe("Filter bindings by page (only show bindings where the arrow is on this page)"),
    },
    async ({ pageId }) => {
      let bindings = state.getBindings();

      if (pageId) {
        const shapesOnPage = state.getAllShapesOnPage(pageId);
        const shapeIds = new Set(shapesOnPage.map((s) => s.id));
        bindings = bindings.filter(
          (b) => shapeIds.has(b.fromId as string) || shapeIds.has(b.toId as string)
        );
      }

      const result = bindings.map((b) => ({
        id: b.id,
        type: b.type,
        fromId: b.fromId,
        toId: b.toId,
        terminal: (b.props as Record<string, unknown>)?.terminal,
      }));

      return success({ bindings: result, count: result.length });
    }
  );
}

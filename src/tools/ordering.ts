import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { getIndexAbove, getIndexBelow, getIndexBetween } from "../utils/indices.js";
import { success, error } from "../utils/response.js";

export function register(server: McpServer) {
  // ─── tldraw_reorder_shapes ──────────────────────────
  server.tool(
    "tldraw_reorder_shapes",
    "Change z-order of shapes: move to front, to back, one step forward, or one step backward.",
    {
      shapeIds: z.array(z.string()).min(1).describe("Shape IDs to reorder"),
      operation: z
        .enum(["toFront", "toBack", "forward", "backward"])
        .describe("Reorder operation"),
    },
    async ({ shapeIds, operation }) => {
      const updated: string[] = [];

      for (const id of shapeIds) {
        const shape = state.getShape(id);
        if (!shape) continue;

        const parentId = shape.parentId as string;
        // Get sibling shapes sorted by index
        const siblings = state
          .getAllRecords()
          .filter(
            (r) =>
              r.typeName === "shape" &&
              r.parentId === parentId &&
              r.id !== id
          )
          .sort((a, b) =>
            ((a.index as string) || "").localeCompare((b.index as string) || "")
          );

        if (siblings.length === 0) continue;

        let newIndex: string;
        const currentIndex = shape.index as string;

        switch (operation) {
          case "toFront": {
            const highest = siblings[siblings.length - 1].index as string;
            newIndex = getIndexAbove(highest);
            break;
          }
          case "toBack": {
            const lowest = siblings[0].index as string;
            newIndex = getIndexBelow(lowest);
            break;
          }
          case "forward": {
            // Find the next shape above
            const above = siblings.find(
              (s) => ((s.index as string) || "") > currentIndex
            );
            if (!above) {
              newIndex = getIndexAbove(currentIndex);
            } else {
              const aboveIdx = siblings.indexOf(above);
              const nextAbove =
                aboveIdx + 1 < siblings.length ? siblings[aboveIdx + 1] : null;
              newIndex = nextAbove
                ? getIndexBetween(above.index as string, nextAbove.index as string)
                : getIndexAbove(above.index as string);
            }
            break;
          }
          case "backward": {
            // Find the next shape below
            const allBelow = siblings.filter(
              (s) => ((s.index as string) || "") < currentIndex
            );
            if (allBelow.length === 0) {
              newIndex = getIndexBelow(currentIndex);
            } else {
              const below = allBelow[allBelow.length - 1];
              const belowIdx = siblings.indexOf(below);
              const nextBelow = belowIdx > 0 ? siblings[belowIdx - 1] : null;
              newIndex = nextBelow
                ? getIndexBetween(nextBelow.index as string, below.index as string)
                : getIndexBelow(below.index as string);
            }
            break;
          }
        }

        state.updateRecord(id, { index: newIndex });
        updated.push(id);
      }

      return success({ reordered: updated, operation });
    }
  );

  // ─── tldraw_reparent_shapes ─────────────────────────
  server.tool(
    "tldraw_reparent_shapes",
    "Move shapes into or out of frames/groups. Set newParentId to a frame/group ID to nest, or to a page ID to un-nest.",
    {
      shapeIds: z.array(z.string()).min(1).describe("Shape IDs to reparent"),
      newParentId: z.string().describe("New parent ID (frame, group, or page)"),
    },
    async ({ shapeIds, newParentId }) => {
      const parent = state.getRecord(newParentId);
      if (!parent) {
        return error(`Parent not found: ${newParentId}`);
      }

      const reparented: string[] = [];
      for (const id of shapeIds) {
        const shape = state.getShape(id);
        if (!shape) continue;

        // Get a new index in the target parent's children
        const siblings = state
          .getAllRecords()
          .filter((r) => r.typeName === "shape" && r.parentId === newParentId)
          .sort((a, b) =>
            ((a.index as string) || "").localeCompare((b.index as string) || "")
          );

        const lastIndex =
          siblings.length > 0
            ? (siblings[siblings.length - 1].index as string)
            : "a0";
        const newIndex = getIndexAbove(lastIndex);

        state.updateRecord(id, { parentId: newParentId, index: newIndex });
        reparented.push(id);
      }

      return success({ reparented, newParentId, count: reparented.length });
    }
  );
}

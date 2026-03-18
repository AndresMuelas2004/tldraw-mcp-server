import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { createShapeId } from "../utils/ids.js";
import { getIndexAbove } from "../utils/indices.js";
import { success, error } from "../utils/response.js";
import { ColorEnum, FillEnum, DashEnum, SizeEnum, FontEnum } from "../schemas/shared-styles.js";

export function register(server: McpServer) {
  // ─── tldraw_move_shapes ──────────────────────────────
  server.tool(
    "tldraw_move_shapes",
    "Move shapes by delta (relative) or to absolute position. Provide deltaX/deltaY for relative moves, or toX/toY for absolute positioning.",
    {
      shapeIds: z.array(z.string()).min(1).describe("Shape IDs to move"),
      deltaX: z.number().optional().describe("Relative X offset"),
      deltaY: z.number().optional().describe("Relative Y offset"),
      toX: z.number().optional().describe("Absolute X position"),
      toY: z.number().optional().describe("Absolute Y position"),
    },
    async ({ shapeIds, deltaX, deltaY, toX, toY }) => {
      const moved: string[] = [];
      for (const id of shapeIds) {
        const shape = state.getShape(id);
        if (!shape) continue;

        const newX =
          toX !== undefined ? toX : (shape.x as number) + (deltaX || 0);
        const newY =
          toY !== undefined ? toY : (shape.y as number) + (deltaY || 0);

        state.updateRecord(id, { x: newX, y: newY });
        moved.push(id);
      }
      return success({ moved, count: moved.length });
    }
  );

  // ─── tldraw_resize_shapes ────────────────────────────
  server.tool(
    "tldraw_resize_shapes",
    "Set width and/or height of shapes.",
    {
      shapeIds: z.array(z.string()).min(1).describe("Shape IDs to resize"),
      w: z.number().min(1).optional().describe("New width"),
      h: z.number().min(1).optional().describe("New height"),
    },
    async ({ shapeIds, w, h }) => {
      const resized: string[] = [];
      for (const id of shapeIds) {
        const shape = state.getShape(id);
        if (!shape) continue;

        const props = (shape.props as Record<string, unknown>) || {};
        const newProps: Record<string, unknown> = { ...props };
        if (w !== undefined) newProps.w = w;
        if (h !== undefined) newProps.h = h;

        state.updateRecord(id, { props: newProps });
        resized.push(id);
      }
      return success({ resized, count: resized.length });
    }
  );

  // ─── tldraw_rotate_shapes ───────────────────────────
  server.tool(
    "tldraw_rotate_shapes",
    "Set rotation of shapes in radians.",
    {
      shapeIds: z.array(z.string()).min(1).describe("Shape IDs to rotate"),
      rotation: z.number().describe("Rotation in radians"),
    },
    async ({ shapeIds, rotation }) => {
      const rotated: string[] = [];
      for (const id of shapeIds) {
        const shape = state.getShape(id);
        if (!shape) continue;
        state.updateRecord(id, { rotation });
        rotated.push(id);
      }
      return success({ rotated, count: rotated.length });
    }
  );

  // ─── tldraw_delete_shapes ───────────────────────────
  server.tool(
    "tldraw_delete_shapes",
    "Delete shapes and cascade-delete their bindings and children.",
    {
      shapeIds: z.array(z.string()).min(1).describe("Shape IDs to delete"),
    },
    async ({ shapeIds }) => {
      const existing = shapeIds.filter((id) => state.getShape(id));
      state.deleteRecordsWithCascade(existing);
      return success({ deleted: existing, count: existing.length });
    }
  );

  // ─── tldraw_duplicate_shapes ────────────────────────
  server.tool(
    "tldraw_duplicate_shapes",
    "Duplicate shapes with an optional offset.",
    {
      shapeIds: z.array(z.string()).min(1).describe("Shape IDs to duplicate"),
      offsetX: z.number().default(50).describe("X offset for duplicates"),
      offsetY: z.number().default(50).describe("Y offset for duplicates"),
    },
    async ({ shapeIds, offsetX, offsetY }) => {
      const duplicated: Array<{ original: string; copy: string }> = [];
      for (const id of shapeIds) {
        const shape = state.getShape(id);
        if (!shape) continue;

        const newId = createShapeId();
        const parentId = shape.parentId as string;
        const pageId = parentId; // Simplified: use parent for index
        const index = getIndexAbove(shape.index as string);

        const copy = {
          ...JSON.parse(JSON.stringify(shape)),
          id: newId,
          x: (shape.x as number) + offsetX,
          y: (shape.y as number) + offsetY,
          index,
        };

        state.addRecord(copy);
        duplicated.push({ original: id, copy: newId });
      }
      return success({ duplicated, count: duplicated.length });
    }
  );

  // ─── tldraw_restyle_shapes ──────────────────────────
  server.tool(
    "tldraw_restyle_shapes",
    "Change visual style properties of shapes (color, fill, dash, size, font).",
    {
      shapeIds: z.array(z.string()).min(1).describe("Shape IDs to restyle"),
      color: ColorEnum.optional().describe("New color"),
      fill: FillEnum.optional().describe("New fill style"),
      dash: DashEnum.optional().describe("New dash style"),
      size: SizeEnum.optional().describe("New size"),
      font: FontEnum.optional().describe("New font"),
    },
    async ({ shapeIds, color, fill, dash, size, font }) => {
      const restyled: string[] = [];
      for (const id of shapeIds) {
        const shape = state.getShape(id);
        if (!shape) continue;

        const props = { ...((shape.props as Record<string, unknown>) || {}) };
        if (color !== undefined) props.color = color;
        if (fill !== undefined) props.fill = fill;
        if (dash !== undefined) props.dash = dash;
        if (size !== undefined) props.size = size;
        if (font !== undefined) props.font = font;

        state.updateRecord(id, { props });
        restyled.push(id);
      }
      return success({ restyled, count: restyled.length });
    }
  );

  // ─── tldraw_update_shape_props ──────────────────────
  server.tool(
    "tldraw_update_shape_props",
    "Low-level: directly set any properties on a shape's props object. Use with caution.",
    {
      shapeId: z.string().describe("Shape ID"),
      props: z.record(z.unknown()).describe("Properties to set (merged into existing props)"),
    },
    async ({ shapeId, props: newProps }) => {
      const shape = state.getShape(shapeId);
      if (!shape) {
        return error(`Shape not found: ${shapeId}`);
      }

      const existingProps = (shape.props as Record<string, unknown>) || {};
      state.updateRecord(shapeId, {
        props: { ...existingProps, ...newProps },
      });

      return success({ shapeId, updatedProps: Object.keys(newProps) });
    }
  );

  // ─── tldraw_set_opacity ─────────────────────────────
  server.tool(
    "tldraw_set_opacity",
    "Set opacity of shapes (0 = transparent, 1 = fully opaque).",
    {
      shapeIds: z.array(z.string()).min(1).describe("Shape IDs"),
      opacity: z.number().min(0).max(1).describe("Opacity value (0-1)"),
    },
    async ({ shapeIds, opacity }) => {
      const updated: string[] = [];
      for (const id of shapeIds) {
        const shape = state.getShape(id);
        if (!shape) continue;
        state.updateRecord(id, { opacity });
        updated.push(id);
      }
      return success({ updated, count: updated.length });
    }
  );

  // ─── tldraw_lock_shapes ─────────────────────────────
  server.tool(
    "tldraw_lock_shapes",
    "Lock or unlock shapes. Locked shapes cannot be selected or moved in the UI.",
    {
      shapeIds: z.array(z.string()).min(1).describe("Shape IDs"),
      isLocked: z.boolean().describe("true to lock, false to unlock"),
    },
    async ({ shapeIds, isLocked }) => {
      const updated: string[] = [];
      for (const id of shapeIds) {
        const shape = state.getShape(id);
        if (!shape) continue;
        state.updateRecord(id, { isLocked });
        updated.push(id);
      }
      return success({ updated, count: updated.length, isLocked });
    }
  );
}

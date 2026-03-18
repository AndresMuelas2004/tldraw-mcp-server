import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { createShapeId } from "../utils/ids.js";
import { getIndexAbove } from "../utils/indices.js";
import { success, error } from "../utils/response.js";

export function register(server: McpServer) {
  // ─── tldraw_group_shapes ────────────────────────────
  server.tool(
    "tldraw_group_shapes",
    "Group multiple shapes together into a group shape. Minimum 2 shapes required.",
    {
      shapeIds: z.array(z.string()).min(2).describe("Shape IDs to group (minimum 2)"),
      pageId: z.string().describe("Page ID where shapes are located"),
    },
    async ({ shapeIds, pageId }) => {
      const page = state.getRecord(pageId);
      if (!page || page.typeName !== "page") {
        return error(`Page not found: ${pageId}`);
      }

      // Verify all shapes exist
      const shapes = shapeIds.map((id) => state.getShape(id)).filter(Boolean);
      if (shapes.length < 2) {
        return error("Need at least 2 valid shapes to group");
      }

      // Create group shape
      const groupId = createShapeId();
      const index = state.getNextIndex(pageId);

      // Calculate group position (bounding box origin)
      const xs = shapes.map((s) => s!.x as number);
      const ys = shapes.map((s) => s!.y as number);
      const groupX = Math.min(...xs);
      const groupY = Math.min(...ys);

      state.addRecord({
        id: groupId,
        typeName: "shape",
        type: "group",
        x: groupX,
        y: groupY,
        rotation: 0,
        isLocked: false,
        opacity: 1,
        parentId: pageId,
        index,
        meta: {},
        props: {},
      });

      // Reparent shapes into the group and adjust positions
      let childIndex = "a1";
      for (const shape of shapes) {
        if (!shape) continue;
        const relX = (shape.x as number) - groupX;
        const relY = (shape.y as number) - groupY;
        state.updateRecord(shape.id, {
          parentId: groupId,
          x: relX,
          y: relY,
          index: childIndex,
        });
        childIndex = getIndexAbove(childIndex);
      }

      return success({
        groupId,
        children: shapeIds,
        count: shapes.length,
      });
    }
  );

  // ─── tldraw_ungroup_shapes ──────────────────────────
  server.tool(
    "tldraw_ungroup_shapes",
    "Dissolve a group, promoting its children back to the parent level.",
    {
      groupId: z.string().describe("Group shape ID to ungroup"),
    },
    async ({ groupId }) => {
      const group = state.getShape(groupId);
      if (!group) {
        return error(`Shape not found: ${groupId}`);
      }
      if (group.type !== "group") {
        return error(`Shape ${groupId} is not a group (type: ${group.type})`);
      }

      const parentId = group.parentId as string;
      const groupX = group.x as number;
      const groupY = group.y as number;

      // Find children
      const children = state
        .getAllRecords()
        .filter((r) => r.typeName === "shape" && r.parentId === groupId);

      // Promote children
      const promoted: string[] = [];
      let nextIndex = group.index as string;
      for (const child of children) {
        nextIndex = getIndexAbove(nextIndex);
        state.updateRecord(child.id, {
          parentId,
          x: (child.x as number) + groupX,
          y: (child.y as number) + groupY,
          index: nextIndex,
        });
        promoted.push(child.id);
      }

      // Delete the group shape
      state.deleteRecord(groupId);

      return success({
        ungrouped: groupId,
        promotedChildren: promoted,
        count: promoted.length,
      });
    }
  );
}

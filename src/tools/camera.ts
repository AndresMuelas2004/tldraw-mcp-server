import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { createCameraId } from "../utils/ids.js";
import { success, error } from "../utils/response.js";

export function register(server: McpServer) {
  server.tool(
    "tldraw_set_camera",
    "Set the camera (viewport) position and zoom level for a page.",
    {
      pageId: z.string().describe("Page ID"),
      x: z.number().optional().describe("Camera X position"),
      y: z.number().optional().describe("Camera Y position"),
      z: z.number().optional().describe("Zoom level (1 = 100%)"),
    },
    async ({ pageId, x, y, z: zoom }) => {
      const page = state.getRecord(pageId);
      if (!page || page.typeName !== "page") {
        return error(`Page not found: ${pageId}`);
      }

      const cameraId = createCameraId(pageId);
      let camera = state.getRecord(cameraId);

      if (!camera) {
        // Create camera if it doesn't exist
        camera = {
          id: cameraId,
          typeName: "camera",
          x: 0,
          y: 0,
          z: 1,
          meta: {},
        };
        state.addRecord(camera);
      }

      const updates: Record<string, unknown> = {};
      if (x !== undefined) updates.x = x;
      if (y !== undefined) updates.y = y;
      if (zoom !== undefined) updates.z = zoom;

      state.updateRecord(cameraId, updates);

      return success({
        cameraId,
        x: (x !== undefined ? x : camera.x) as number,
        y: (y !== undefined ? y : camera.y) as number,
        z: (zoom !== undefined ? zoom : camera.z) as number,
      });
    }
  );
}

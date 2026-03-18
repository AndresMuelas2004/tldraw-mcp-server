import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { createPageId, createCameraId } from "../utils/ids.js";
import { getIndexAbove, getIndexBetween, getIndexBelow } from "../utils/indices.js";
import { success, error } from "../utils/response.js";

export function register(server: McpServer) {
  // ─── tldraw_create_page ──────────────────────────────
  server.tool(
    "tldraw_create_page",
    "Add a new page to the document.",
    {
      name: z.string().default("New Page").describe("Page name"),
    },
    async ({ name }) => {
      const pageId = createPageId();
      const index = state.getNextPageIndex();

      state.addRecord({
        id: pageId,
        typeName: "page",
        name,
        index,
        meta: {},
      });

      // Create camera for this page
      const cameraId = createCameraId(pageId);
      state.addRecord({
        id: cameraId,
        typeName: "camera",
        x: 0,
        y: 0,
        z: 1,
        meta: {},
      });

      return success({ message: `Page created`, pageId, name });
    }
  );

  // ─── tldraw_list_pages ───────────────────────────────
  server.tool(
    "tldraw_list_pages",
    "List all pages in the document with their IDs, names, and shape counts.",
    {},
    async () => {
      const pages = state.getPages();
      if (pages.length === 0) {
        return error("No document loaded.");
      }
      const result = pages.map((p) => ({
        id: p.id,
        name: p.name,
        index: p.index,
        shapeCount: state.getAllShapesOnPage(p.id).length,
      }));
      return success(result);
    }
  );

  // ─── tldraw_rename_page ──────────────────────────────
  server.tool(
    "tldraw_rename_page",
    "Rename a page.",
    {
      pageId: z.string().describe("Page ID to rename"),
      name: z.string().describe("New page name"),
    },
    async ({ pageId, name }) => {
      const page = state.getRecord(pageId);
      if (!page || page.typeName !== "page") {
        return error(`Page not found: ${pageId}`);
      }
      state.updateRecord(pageId, { name });
      return success({ message: `Page renamed to '${name}'`, pageId });
    }
  );

  // ─── tldraw_delete_page ──────────────────────────────
  server.tool(
    "tldraw_delete_page",
    "Delete a page and all its shapes. Cannot delete the last remaining page.",
    {
      pageId: z.string().describe("Page ID to delete"),
    },
    async ({ pageId }) => {
      const pages = state.getPages();
      if (pages.length <= 1) {
        return error("Cannot delete the last page.");
      }
      const page = state.getRecord(pageId);
      if (!page || page.typeName !== "page") {
        return error(`Page not found: ${pageId}`);
      }

      // Delete all shapes on this page (with cascade)
      const shapes = state.getAllShapesOnPage(pageId);
      state.deleteRecordsWithCascade(shapes.map((s) => s.id));

      // Delete camera
      const cameraId = createCameraId(pageId);
      state.deleteRecord(cameraId);

      // Delete page
      state.deleteRecord(pageId);

      return success({
        message: `Page deleted`,
        deletedPageId: pageId,
        shapesDeleted: shapes.length,
      });
    }
  );

  // ─── tldraw_reorder_page ─────────────────────────────
  server.tool(
    "tldraw_reorder_page",
    "Move a page before or after another page in the page list.",
    {
      pageId: z.string().describe("Page ID to move"),
      position: z.enum(["before", "after"]).describe("Move before or after the reference page"),
      referencePageId: z.string().describe("Reference page ID"),
    },
    async ({ pageId, position, referencePageId }) => {
      const page = state.getRecord(pageId);
      if (!page || page.typeName !== "page") {
        return error(`Page not found: ${pageId}`);
      }
      const refPage = state.getRecord(referencePageId);
      if (!refPage || refPage.typeName !== "page") {
        return error(`Reference page not found: ${referencePageId}`);
      }

      const pages = state.getPages();
      const refIdx = pages.findIndex((p) => p.id === referencePageId);
      const refIndex = refPage.index as string;

      let newIndex: string;
      if (position === "before") {
        const prevPage = refIdx > 0 ? pages[refIdx - 1] : null;
        const prevIndex = prevPage ? (prevPage.index as string) : "";
        newIndex = getIndexBetween(prevIndex, refIndex);
      } else {
        const nextPage = refIdx < pages.length - 1 ? pages[refIdx + 1] : null;
        const nextIndex = nextPage ? (nextPage.index as string) : "";
        newIndex = nextIndex
          ? getIndexBetween(refIndex, nextIndex)
          : getIndexAbove(refIndex);
      }

      state.updateRecord(pageId, { index: newIndex });
      return success({ message: `Page reordered`, pageId, newIndex });
    }
  );
}

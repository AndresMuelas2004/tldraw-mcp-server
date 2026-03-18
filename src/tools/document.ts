import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state, DocumentState } from "../state/document-state.js";
import { success, error } from "../utils/response.js";

export function register(server: McpServer) {
  // ─── tldraw_new_document ─────────────────────────────
  server.tool(
    "tldraw_new_document",
    "Create a new empty tldraw document with one default page. Replaces any currently loaded document.",
    { name: z.string().optional().describe("Document name") },
    async ({ name }) => {
      state.reset();
      const fresh = DocumentState.createEmpty(name);
      for (const r of fresh.getAllRecords()) {
        state.addRecord(r);
      }
      const pages = state.getPages();
      return success({
        message: "New document created",
        pageId: pages[0]?.id,
        pageName: pages[0]?.name,
      });
    }
  );

  // ─── tldraw_load_document ────────────────────────────
  server.tool(
    "tldraw_load_document",
    "Load a .tldr file from disk. Replaces any currently loaded document.",
    {
      filePath: z
        .string()
        .describe("Absolute path to the .tldr file to load"),
    },
    async ({ filePath }) => {
      try {
        state.reset();
        const loaded = await DocumentState.fromFile(filePath);
        for (const r of loaded.getAllRecords()) {
          state.addRecord(r);
        }
        const pages = state.getPages();
        const shapes = state.getAllRecords().filter((r) => r.typeName === "shape");
        return success({
          message: `Loaded document from ${filePath}`,
          pages: pages.length,
          shapes: shapes.length,
          pageIds: pages.map((p) => ({ id: p.id, name: p.name })),
        });
      } catch (e) {
        return error(`Failed to load file: ${(e as Error).message}`);
      }
    }
  );

  // ─── tldraw_save_document ────────────────────────────
  server.tool(
    "tldraw_save_document",
    "Save the current document to a .tldr file on disk.",
    {
      filePath: z
        .string()
        .describe("Absolute path where the .tldr file will be saved"),
    },
    async ({ filePath }) => {
      try {
        const records = state.getAllRecords();
        if (records.length === 0) {
          return error("No document loaded. Create or load a document first.");
        }
        await state.saveToFile(filePath);
        return success({ message: `Document saved to ${filePath}` });
      } catch (e) {
        return error(`Failed to save: ${(e as Error).message}`);
      }
    }
  );

  // ─── tldraw_get_document_info ────────────────────────
  server.tool(
    "tldraw_get_document_info",
    "Get an overview of the current document: pages, shape counts per page, total bindings, and assets.",
    {},
    async () => {
      const records = state.getAllRecords();
      if (records.length === 0) {
        return error("No document loaded. Create or load a document first.");
      }

      const pages = state.getPages();
      const bindings = state.getBindings();
      const assets = state.getAssets();

      const pageInfo = pages.map((p) => {
        const shapes = state.getAllShapesOnPage(p.id);
        return {
          id: p.id,
          name: p.name,
          shapeCount: shapes.length,
        };
      });

      return success({
        filePath: state.filePath || "(unsaved)",
        totalPages: pages.length,
        totalShapes: records.filter((r) => r.typeName === "shape").length,
        totalBindings: bindings.length,
        totalAssets: assets.length,
        pages: pageInfo,
      });
    }
  );
}

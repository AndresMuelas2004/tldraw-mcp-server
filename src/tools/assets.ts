import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { state } from "../state/document-state.js";
import { createAssetId } from "../utils/ids.js";
import { success, error } from "../utils/response.js";

export function register(server: McpServer) {
  // ─── tldraw_create_asset ────────────────────────────
  server.tool(
    "tldraw_create_asset",
    "Create an asset record (image, video, or bookmark). Use the returned asset ID with shape creation tools like tldraw_create_image or tldraw_create_video.",
    {
      type: z
        .enum(["image", "video", "bookmark"])
        .describe("Asset type"),
      src: z.string().describe("Source URL or data URI for the asset"),
      fileName: z.string().default("").describe("Original file name"),
      mimeType: z.string().default("").describe("MIME type (e.g. 'image/png')"),
      w: z.number().optional().describe("Width in pixels (for image/video)"),
      h: z.number().optional().describe("Height in pixels (for image/video)"),
      title: z.string().optional().describe("Title (for bookmark assets)"),
      description: z.string().optional().describe("Description (for bookmark assets)"),
    },
    async (params) => {
      const assetId = createAssetId();

      const assetRecord: Record<string, unknown> = {
        id: assetId,
        typeName: "asset",
        type: params.type,
        meta: {},
      };

      if (params.type === "image" || params.type === "video") {
        assetRecord.props = {
          src: params.src,
          name: params.fileName,
          mimeType: params.mimeType,
          w: params.w || 300,
          h: params.h || 300,
          fileSize: -1,
          isAnimated: false,
        };
      } else {
        // bookmark
        assetRecord.props = {
          src: params.src,
          title: params.title || "",
          description: params.description || "",
          image: "",
          favicon: "",
        };
      }

      state.addRecord(assetRecord as import("../state/document-state.js").TLRecord);

      return success({ assetId, type: params.type });
    }
  );

  // ─── tldraw_list_assets ─────────────────────────────
  server.tool(
    "tldraw_list_assets",
    "List all assets in the current document.",
    {},
    async () => {
      const assets = state.getAssets();
      const result = assets.map((a) => ({
        id: a.id,
        type: a.type,
        props: a.props,
      }));
      return success({ assets: result, count: result.length });
    }
  );
}

import { randomUUID } from "crypto";

function shortId(): string {
  return randomUUID().replace(/-/g, "").slice(0, 16);
}

export const createShapeId = () => `shape:${shortId()}`;
export const createPageId = () => `page:${shortId()}`;
export const createBindingId = () => `binding:${shortId()}`;
export const createAssetId = () => `asset:${shortId()}`;
export const createDocumentId = () => "document:document";
export const createCameraId = (pageId: string) =>
  `camera:page:${pageId.replace("page:", "")}`;

import { readFile, writeFile } from "fs/promises";
import { createPageId, createCameraId } from "../utils/ids.js";
import { getFirstIndex, getIndexAbove } from "../utils/indices.js";
import {
  TLDRAW_FILE_FORMAT_VERSION,
  SCHEMA,
} from "../utils/schema-constants.js";

export interface TLRecord {
  id: string;
  typeName: string;
  [key: string]: unknown;
}

/**
 * Central in-memory document state.
 * All tools operate through this singleton.
 */
class DocumentState {
  private records: Map<string, TLRecord> = new Map();
  private _filePath: string | null = null;

  get filePath(): string | null {
    return this._filePath;
  }

  // ─── Queries ──────────────────────────────────────────

  getRecord(id: string): TLRecord | undefined {
    return this.records.get(id);
  }

  getAllRecords(): TLRecord[] {
    return Array.from(this.records.values());
  }

  getPages(): TLRecord[] {
    return this.getAllRecords()
      .filter((r) => r.typeName === "page")
      .sort((a, b) => {
        const ia = (a.index as string) || "";
        const ib = (b.index as string) || "";
        return ia.localeCompare(ib);
      });
  }

  getShapesOnPage(pageId: string): TLRecord[] {
    return this.getAllRecords().filter(
      (r) =>
        r.typeName === "shape" &&
        r.parentId === pageId
    );
  }

  getAllShapesOnPage(pageId: string): TLRecord[] {
    // Get shapes directly on page and nested shapes
    const directShapes = this.getShapesOnPage(pageId);
    const allShapes = [...directShapes];
    const visited = new Set(directShapes.map((s) => s.id));

    // Recursively find children
    const findChildren = (parentId: string) => {
      for (const r of this.records.values()) {
        if (
          r.typeName === "shape" &&
          r.parentId === parentId &&
          !visited.has(r.id)
        ) {
          visited.add(r.id);
          allShapes.push(r);
          findChildren(r.id);
        }
      }
    };

    for (const shape of directShapes) {
      findChildren(shape.id);
    }

    return allShapes;
  }

  getShape(shapeId: string): TLRecord | undefined {
    const r = this.records.get(shapeId);
    return r && r.typeName === "shape" ? r : undefined;
  }

  getBindings(): TLRecord[] {
    return this.getAllRecords().filter((r) => r.typeName === "binding");
  }

  getBindingsForShape(shapeId: string): TLRecord[] {
    return this.getBindings().filter(
      (b) => b.fromId === shapeId || b.toId === shapeId
    );
  }

  getAssets(): TLRecord[] {
    return this.getAllRecords().filter((r) => r.typeName === "asset");
  }

  getCamera(pageId: string): TLRecord | undefined {
    const cameraId = createCameraId(pageId);
    return this.records.get(cameraId);
  }

  // ─── Index Management ──────────────────────────────────

  getNextIndex(pageId: string): string {
    const shapes = this.getAllShapesOnPage(pageId);
    if (shapes.length === 0) return getFirstIndex();

    const indices = shapes
      .map((s) => (s.index as string) || "")
      .filter(Boolean)
      .sort();

    const highest = indices[indices.length - 1] || "a0";
    return getIndexAbove(highest);
  }

  getNextPageIndex(): string {
    const pages = this.getPages();
    if (pages.length === 0) return getFirstIndex();

    const indices = pages
      .map((p) => (p.index as string) || "")
      .filter(Boolean)
      .sort();

    const highest = indices[indices.length - 1] || "a0";
    return getIndexAbove(highest);
  }

  // ─── Mutations ──────────────────────────────────────────

  addRecord(record: TLRecord): void {
    this.records.set(record.id, record);
  }

  updateRecord(id: string, partial: Partial<TLRecord>): void {
    const existing = this.records.get(id);
    if (!existing) throw new Error(`Record not found: ${id}`);

    // Deep merge for nested objects like 'props'
    const updated = { ...existing };
    for (const [key, value] of Object.entries(partial)) {
      if (key === "id" || key === "typeName") continue;
      if (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value) &&
        typeof existing[key] === "object" &&
        existing[key] !== null
      ) {
        updated[key] = { ...(existing[key] as Record<string, unknown>), ...(value as Record<string, unknown>) };
      } else {
        updated[key] = value;
      }
    }
    this.records.set(id, updated);
  }

  deleteRecord(id: string): void {
    this.records.delete(id);
  }

  deleteRecordsWithCascade(ids: string[]): void {
    for (const id of ids) {
      // Delete bindings referencing this record
      for (const binding of this.getBindings()) {
        if (binding.fromId === id || binding.toId === id) {
          this.records.delete(binding.id);
        }
      }

      // Recursively delete children
      const children = this.getAllRecords().filter((r) => r.parentId === id);
      if (children.length > 0) {
        this.deleteRecordsWithCascade(children.map((c) => c.id));
      }

      this.records.delete(id);
    }
  }

  // ─── Serialization ──────────────────────────────────────

  serialize(): object {
    const records: Array<[string, TLRecord]> = [];
    for (const [id, record] of this.records) {
      records.push([id, record]);
    }

    return {
      tldrawFileFormatVersion: TLDRAW_FILE_FORMAT_VERSION,
      schema: SCHEMA,
      records: records.map(([, r]) => r),
    };
  }

  async saveToFile(filePath: string): Promise<void> {
    const json = this.serialize();
    await writeFile(filePath, JSON.stringify(json, null, 2), "utf-8");
    this._filePath = filePath;
  }

  // ─── Static Constructors ───────────────────────────────

  static createEmpty(name?: string): DocumentState {
    const ds = new DocumentState();

    // Document record
    ds.addRecord({
      id: "document:document",
      typeName: "document",
      name: name || "",
      meta: {},
    });

    // Default page
    const pageId = createPageId();
    ds.addRecord({
      id: pageId,
      typeName: "page",
      name: "Page 1",
      index: getFirstIndex(),
      meta: {},
    });

    // Camera for default page
    const cameraId = createCameraId(pageId);
    ds.addRecord({
      id: cameraId,
      typeName: "camera",
      x: 0,
      y: 0,
      z: 1,
      meta: {},
    });

    return ds;
  }

  static fromRecords(records: TLRecord[]): DocumentState {
    const ds = new DocumentState();
    for (const record of records) {
      ds.addRecord(record);
    }
    return ds;
  }

  static async fromFile(filePath: string): Promise<DocumentState> {
    const content = await readFile(filePath, "utf-8");
    const json = JSON.parse(content);

    if (!json.records || !Array.isArray(json.records)) {
      throw new Error("Invalid .tldr file: missing records array");
    }

    const ds = DocumentState.fromRecords(json.records);
    ds._filePath = filePath;
    return ds;
  }

  // ─── Reset ─────────────────────────────────────────────

  reset(): void {
    this.records.clear();
    this._filePath = null;
  }
}

// Singleton instance
export const state = new DocumentState();

// Re-export the class for static methods
export { DocumentState };

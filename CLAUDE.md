# tldraw MCP Server — Developer Guide

## Build & Run

```bash
npm run build    # Compiles TypeScript → dist/
npm start        # Runs the MCP server (stdio transport)
```

## Architecture

- **Entry**: `src/index.ts` — creates the MCP server, connects stdio transport
- **Tool registration**: `src/register-tools.ts` — registers all 30+ tools with the MCP SDK
- **State**: `src/state/document-state.ts` — singleton `DocumentState` that holds the in-memory tldraw document (records, pages, shapes, bindings)
- **Tools**: `src/tools/` — one file per category (document, shapes-*, connections, manipulation, grouping, ordering, pages, query, camera, assets)
- **Schemas**: `src/schemas/` — Zod schemas for shape props and shared styles
- **Utils**: `src/utils/` — ID generation, fractional indices, rich text conversion, default props, response helpers

## Key Patterns

- **Tool registration**: Each tool file exports a function that takes the MCP `Server` instance and calls `server.tool(name, schema, handler)`.
- **State management**: All tools operate on the shared `state` singleton (imported from `document-state.ts`). The state holds a flat map of tldraw records.
- **Shape creation**: Tools use `createShapeId()` for IDs, `getIndexAbove()` for z-ordering indices, and `getDefault*Props()` for base shape properties.
- **Rich text**: tldraw uses a custom rich text format. Use `textToRichText(plainString)` to convert plain text.
- **Arrow bindings**: Created as separate `binding` records that link an arrow's terminal (start/end) to a target shape.

## File Naming Conventions

- `shapes-*.ts` — one file per shape type (geo, text, arrow, note, frame, draw, line, image, video, bookmark, embed, highlight)
- Tool names use `tldraw_` prefix with snake_case (e.g., `tldraw_create_geo`)

/**
 * Example: Serve a .tldr file over HTTP
 *
 * Starts a simple HTTP server that serves a .tldr file as JSON.
 * Useful for loading diagrams into tldraw via URL.
 *
 * Usage: node examples/serve-tldr.mjs [path-to-file.tldr]
 * Default: ./output/human-evolution.tldr
 */

import { createServer } from 'http';
import { readFileSync } from 'fs';

const filePath = process.argv[2] || './output/human-evolution.tldr';
const file = readFileSync(filePath, 'utf8');

const server = createServer((req, res) => {
  res.writeHead(200, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET'
  });
  res.end(file);
});

server.listen(9876, () => {
  console.log(`Serving ${filePath} at http://localhost:9876`);
});

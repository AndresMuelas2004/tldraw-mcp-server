/**
 * Example: Serve a tldraw HTML export
 *
 * Starts a simple HTTP server that serves an HTML file containing
 * an embedded tldraw diagram.
 *
 * Usage: node examples/serve-html.mjs [path-to-file.html]
 * Default: ./output/human-evolution.html
 */

import { createServer } from 'http';
import { readFileSync } from 'fs';

const filePath = process.argv[2] || './output/human-evolution.html';
const html = readFileSync(filePath, 'utf8');

const server = createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
});

server.listen(9877, () => console.log(`Serving ${filePath} at http://localhost:9877`));

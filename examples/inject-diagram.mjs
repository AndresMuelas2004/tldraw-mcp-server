/**
 * Example: Encode a .tldr file as base64
 *
 * Reads a .tldr file and outputs its content as a base64 string,
 * which can be used to inject the diagram into a browser.
 *
 * Usage: node examples/inject-diagram.mjs [path-to-file.tldr]
 * Default: ./output/human-evolution.tldr
 */

import { readFileSync } from 'fs';

const filePath = process.argv[2] || './output/human-evolution.tldr';
const json = readFileSync(filePath, 'utf8');
const minified = JSON.stringify(JSON.parse(json));
// Output base64
console.log(Buffer.from(minified).toString('base64'));

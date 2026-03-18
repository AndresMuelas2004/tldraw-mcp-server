/**
 * Example: Prepare a browser-injectable function from a .tldr file
 *
 * Reads a .tldr file, encodes it as base64, and generates a JavaScript
 * function that can be used in Playwright's page.evaluate() to inject
 * the diagram into tldraw via a simulated file drop.
 *
 * Usage: node examples/prep-inject.mjs [path-to-file.tldr]
 * Default: ./output/human-evolution.tldr
 * Output: ./output/inject-fn.txt
 */

import { readFileSync, writeFileSync, mkdirSync } from 'fs';

const filePath = process.argv[2] || './output/human-evolution.tldr';
const j = readFileSync(filePath, 'utf8');
const parsed = JSON.parse(j);
const min = JSON.stringify(parsed);
const b64 = Buffer.from(min).toString('base64');
const filename = filePath.split('/').pop();

mkdirSync('./output', { recursive: true });

// Write a JS function string that can be used in Playwright evaluate
const fn = `async () => {
  const b64 = '${b64}';
  const json = atob(b64);
  const blob = new Blob([json], { type: 'application/json' });
  const file = new File([blob], '${filename}', { type: 'application/json' });
  const dt = new DataTransfer();
  dt.items.add(file);
  const canvas = document.querySelector('.tl-canvas') || document.querySelector('.tl-container') || document.body;
  const dropEvent = new DragEvent('drop', {
    bubbles: true,
    cancelable: true,
    dataTransfer: dt
  });
  canvas.dispatchEvent(dropEvent);
  return 'Drop event dispatched on ' + canvas.className;
}`;

writeFileSync('./output/inject-fn.txt', fn, 'utf8');
console.log('Function written, length:', fn.length);

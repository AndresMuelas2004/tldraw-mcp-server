/**
 * Example: Generate a Playwright script to inject a .tldr diagram
 *
 * Reads a .tldr file and outputs a complete Playwright-compatible function
 * that uses route interception to inject the diagram into a running
 * tldraw instance via a simulated drag-and-drop event.
 *
 * Usage: node examples/pw-inject.mjs [path-to-file.tldr]
 * Default: ./output/human-evolution.tldr
 */

import { readFileSync } from 'fs';

const filePath = process.argv[2] || './output/human-evolution.tldr';
const json = readFileSync(filePath, 'utf8');
const min = JSON.stringify(JSON.parse(json));
const filename = filePath.split('/').pop();

// Escape backticks and backslashes for template literal
const escaped = min.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$');

const code = `async (page) => {
  const jsonContent = \`${escaped}\`;

  // Route intercept to serve the file
  await page.route('**/tldr-file.json', async route => {
    await route.fulfill({ body: jsonContent, contentType: 'application/json' });
  });

  // In the page: fetch the file, create a File, and dispatch drop
  const result = await page.evaluate(async () => {
    const resp = await fetch('/tldr-file.json');
    const text = await resp.text();
    const blob = new Blob([text], { type: 'application/json' });
    const file = new File([blob], '${filename}', { type: 'application/json' });
    const dt = new DataTransfer();
    dt.items.add(file);
    const target = document.querySelector('.tl-canvas') || document.querySelector('.tl-container') || document.body;
    target.dispatchEvent(new DragEvent('dragenter', { bubbles: true, dataTransfer: dt }));
    target.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
    target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    return 'Drop dispatched, file size: ' + text.length;
  });

  await page.waitForTimeout(3000);
  const url = await page.url();
  return result + ' | URL: ' + url;
}`;

process.stdout.write(code);

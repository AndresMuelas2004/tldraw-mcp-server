/**
 * Example: Generate a complete tldraw diagram programmatically
 *
 * This script demonstrates how to use the tldraw-mcp-server's internal modules
 * to build a multi-shape diagram with frames, text, geo shapes, arrows, notes,
 * and annotations — all without going through the MCP protocol.
 *
 * Usage: node examples/generate-diagram.mjs
 * Output: ./output/human-evolution.tldr
 */

import { state, DocumentState } from '../dist/state/document-state.js';
import { createShapeId } from '../dist/utils/ids.js';
import { textToRichText } from '../dist/utils/rich-text.js';
import { getDefaultGeoProps, getDefaultArrowProps, getDefaultTextProps, getDefaultNoteProps, getDefaultLineProps } from '../dist/utils/defaults.js';
import { getIndexAbove } from '../dist/utils/indices.js';
import { mkdirSync } from 'fs';

// Ensure output directory exists
mkdirSync('./output', { recursive: true });

// Create document
state.reset();
const fresh = DocumentState.createEmpty('Human Evolution');
for (const r of fresh.getAllRecords()) state.addRecord(r);
const pages = state.getPages();
const p = pages[0].id;
let idx = 'a1';
const next = () => { idx = getIndexAbove(idx); return idx; };

// === MAIN FRAME ===
const frameId = createShapeId();
state.addRecord({
  id: frameId, typeName: 'shape', type: 'frame',
  x: 0, y: 0, rotation: 0, isLocked: false, opacity: 1,
  parentId: p, index: next(), meta: {},
  props: { w: 2200, h: 950, name: 'HUMAN EVOLUTION' }
});

// === TITLE ===
state.addRecord({
  id: createShapeId(), typeName: 'shape', type: 'text',
  x: 500, y: 30, rotation: 0, isLocked: false, opacity: 1,
  parentId: frameId, index: next(), meta: {},
  props: { ...getDefaultTextProps(), text: textToRichText('Human Evolution'), color: 'violet', size: 'xl', font: 'serif', textAlign: 'middle', w: 500, autoSize: true, scale: 2 }
});

// === SUBTITLE ===
state.addRecord({
  id: createShapeId(), typeName: 'shape', type: 'text',
  x: 350, y: 130, rotation: 0, isLocked: false, opacity: 1,
  parentId: frameId, index: next(), meta: {},
  props: { ...getDefaultTextProps(), text: textToRichText('From Sahelanthropus to Homo sapiens — 7 million years of evolution'), color: 'grey', size: 'm', font: 'sans', textAlign: 'middle', w: 800, autoSize: true, scale: 1 }
});

// === TIMELINE ===
state.addRecord({
  id: createShapeId(), typeName: 'shape', type: 'line',
  x: 80, y: 430, rotation: 0, isLocked: false, opacity: 0.3,
  parentId: frameId, index: next(), meta: {},
  props: { ...getDefaultLineProps(), color: 'grey', dash: 'dashed', size: 'xl',
    points: {
      p_0: { id: 'p_0', index: 'a1', x: 0, y: 0 },
      p_1: { id: 'p_1', index: 'a2', x: 2040, y: 0 }
    }
  }
});

// === SPECIES ===
const species = [
  { name: 'Sahelanthropus\ntchadensis', time: '~7 Ma', geo: 'ellipse', color: 'light-red', x: 80, desc: 'First known\nhominid. Partial\nbipedalism.' },
  { name: 'Ardipithecus\nramidus', time: '~4.4 Ma', geo: 'ellipse', color: 'orange', x: 370, desc: 'Early bipedalism.\nLived in tropical\nforests.' },
  { name: 'Australopithecus\nafarensis (Lucy)', time: '~3.2 Ma', geo: 'ellipse', color: 'yellow', x: 660, desc: 'Confirmed bipedalism.\nSmall brain\n(400cc).' },
  { name: 'Homo\nhabilis', time: '~2.4 Ma', geo: 'hexagon', color: 'light-green', x: 950, desc: 'First stone\ntools. Brain\n600cc.' },
  { name: 'Homo\nerectus', time: '~1.9 Ma', geo: 'hexagon', color: 'green', x: 1240, desc: 'Mastery of fire.\nMigrated out\nof Africa.' },
  { name: 'Homo\nneanderthalensis', time: '~400 Ka', geo: 'diamond', color: 'blue', x: 1530, desc: 'Art and burial\nrituals. Adapted to\nEuropean cold.' },
  { name: 'Homo\nsapiens', time: '~300 Ka', geo: 'star', color: 'violet', x: 1820, desc: 'Complex language.\nArt, science,\nculture and technology.' },
];

const shapeIds = [];

for (const sp of species) {
  // Main shape
  const sid = createShapeId();
  shapeIds.push(sid);
  state.addRecord({
    id: sid, typeName: 'shape', type: 'geo',
    x: sp.x, y: 320, rotation: 0, isLocked: false, opacity: 1,
    parentId: frameId, index: next(), meta: {},
    props: { ...getDefaultGeoProps(), geo: sp.geo, w: 220, h: 180, color: sp.color, fill: 'solid', dash: 'solid', size: 'm', font: 'sans',
      text: textToRichText(sp.name), align: 'middle', verticalAlign: 'middle', labelColor: 'black' }
  });

  // Time label (above)
  state.addRecord({
    id: createShapeId(), typeName: 'shape', type: 'geo',
    x: sp.x + 40, y: 240, rotation: 0, isLocked: false, opacity: 1,
    parentId: frameId, index: next(), meta: {},
    props: { ...getDefaultGeoProps(), geo: 'rectangle', w: 140, h: 45, color: sp.color, fill: 'semi', dash: 'solid', size: 's', font: 'mono',
      text: textToRichText(sp.time), align: 'middle', verticalAlign: 'middle', labelColor: 'black' }
  });

  // Description note (below)
  state.addRecord({
    id: createShapeId(), typeName: 'shape', type: 'note',
    x: sp.x + 10, y: 540, rotation: 0, isLocked: false, opacity: 0.9,
    parentId: frameId, index: next(), meta: {},
    props: { ...getDefaultNoteProps(), text: textToRichText(sp.desc), color: sp.color, size: 's', font: 'sans', align: 'middle', verticalAlign: 'middle', labelColor: 'black' }
  });
}

// === ARROWS CONNECTING SPECIES ===
for (let i = 0; i < shapeIds.length - 1; i++) {
  const arrowId = createShapeId();
  const bStartId = 'binding:' + arrowId.replace('shape:', '') + 's';
  const bEndId = 'binding:' + arrowId.replace('shape:', '') + 'e';

  state.addRecord({
    id: arrowId, typeName: 'shape', type: 'arrow',
    x: species[i].x + 220, y: 410, rotation: 0, isLocked: false, opacity: 1,
    parentId: frameId, index: next(), meta: {},
    props: { ...getDefaultArrowProps(), start: { x: 0, y: 0 }, end: { x: species[i+1].x - species[i].x - 220, y: 0 },
      color: species[i].color, dash: 'solid', size: 'm', arrowheadStart: 'none', arrowheadEnd: 'triangle',
      text: textToRichText(''), labelColor: 'black' }
  });

  state.addRecord({
    id: bStartId, typeName: 'binding', type: 'arrow',
    fromId: arrowId, toId: shapeIds[i],
    props: { terminal: 'start', normalizedAnchor: { x: 1, y: 0.5 }, isExact: false, isPrecise: true },
    meta: {}
  });
  state.addRecord({
    id: bEndId, typeName: 'binding', type: 'arrow',
    fromId: arrowId, toId: shapeIds[i+1],
    props: { terminal: 'end', normalizedAnchor: { x: 0, y: 0.5 }, isExact: false, isPrecise: true },
    meta: {}
  });
}

// === CLOUD ANNOTATIONS ===
state.addRecord({
  id: createShapeId(), typeName: 'shape', type: 'geo',
  x: 80, y: 760, rotation: 0, isLocked: false, opacity: 0.8,
  parentId: frameId, index: next(), meta: {},
  props: { ...getDefaultGeoProps(), geo: 'cloud', w: 450, h: 140, color: 'light-blue', fill: 'semi', dash: 'solid', size: 's', font: 'sans',
    text: textToRichText('Bipedalism: walking upright\nfreed the hands to\nmake and use tools'), align: 'middle', verticalAlign: 'middle', labelColor: 'blue' }
});

state.addRecord({
  id: createShapeId(), typeName: 'shape', type: 'geo',
  x: 600, y: 760, rotation: 0, isLocked: false, opacity: 0.8,
  parentId: frameId, index: next(), meta: {},
  props: { ...getDefaultGeoProps(), geo: 'cloud', w: 500, h: 140, color: 'light-green', fill: 'semi', dash: 'solid', size: 's', font: 'sans',
    text: textToRichText('Encephalization: the brain\ntripled in size from 400cc\nto 1400cc in 3 million years'), align: 'middle', verticalAlign: 'middle', labelColor: 'green' }
});

state.addRecord({
  id: createShapeId(), typeName: 'shape', type: 'geo',
  x: 1170, y: 760, rotation: 0, isLocked: false, opacity: 0.8,
  parentId: frameId, index: next(), meta: {},
  props: { ...getDefaultGeoProps(), geo: 'cloud', w: 500, h: 140, color: 'light-violet', fill: 'semi', dash: 'solid', size: 's', font: 'sans',
    text: textToRichText('Culture and language: Homo sapiens\ndeveloped symbolic thinking\nand advanced social cooperation'), align: 'middle', verticalAlign: 'middle', labelColor: 'violet' }
});

// === LEGEND ===
state.addRecord({
  id: createShapeId(), typeName: 'shape', type: 'geo',
  x: 1730, y: 770, rotation: 0, isLocked: false, opacity: 0.7,
  parentId: frameId, index: next(), meta: {},
  props: { ...getDefaultGeoProps(), geo: 'rectangle', w: 400, h: 120, color: 'grey', fill: 'semi', dash: 'solid', size: 's', font: 'sans',
    text: textToRichText('Legend:\nEllipse = Pre-Homo\nHexagon = Early Homo\nDiamond / Star = Advanced Homo'), align: 'start', verticalAlign: 'middle', labelColor: 'black' }
});

// Save
const savePath = './output/human-evolution.tldr';
await state.saveToFile(savePath);

const totalRecords = state.getAllRecords().length;
const totalShapes = state.getAllRecords().filter(r => r.typeName === 'shape').length;
const totalBindings = state.getAllRecords().filter(r => r.typeName === 'binding').length;
console.log('Saved:', savePath);
console.log('Records:', totalRecords, '| Shapes:', totalShapes, '| Bindings:', totalBindings);

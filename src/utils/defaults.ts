import { textToRichText } from "./rich-text.js";

/**
 * Default property values for each shape type.
 * These match tldraw's defaults so shapes render correctly.
 */
export function getDefaultGeoProps() {
  return {
    geo: "rectangle" as const,
    color: "black" as const,
    fill: "none" as const,
    dash: "draw" as const,
    size: "m" as const,
    font: "draw" as const,
    text: textToRichText(""),
    align: "middle" as const,
    verticalAlign: "middle" as const,
    growY: 0,
    url: "",
    w: 200,
    h: 200,
    labelColor: "black" as const,
    scale: 1,
  };
}

export function getDefaultTextProps() {
  return {
    color: "black" as const,
    size: "m" as const,
    font: "draw" as const,
    textAlign: "start" as const,
    text: textToRichText(""),
    w: 200,
    autoSize: true,
    scale: 1,
  };
}

export function getDefaultArrowProps() {
  return {
    color: "black" as const,
    fill: "none" as const,
    dash: "draw" as const,
    size: "m" as const,
    font: "draw" as const,
    text: textToRichText(""),
    labelColor: "black" as const,
    arrowheadStart: "none" as const,
    arrowheadEnd: "arrow" as const,
    start: { x: 0, y: 0 },
    end: { x: 200, y: 0 },
    bend: 0,
    scale: 1,
    labelPosition: 0.5,
  };
}

export function getDefaultDrawProps() {
  return {
    color: "black" as const,
    fill: "none" as const,
    dash: "draw" as const,
    size: "m" as const,
    segments: [] as Array<{ type: "free"; points: string }>,
    isClosed: false,
    isComplete: true,
    isPen: false,
    scale: 1,
  };
}

export function getDefaultLineProps() {
  return {
    color: "black" as const,
    dash: "draw" as const,
    size: "m" as const,
    spline: "line" as const,
    points: {} as Record<string, { id: string; index: string; x: number; y: number }>,
    scale: 1,
  };
}

export function getDefaultNoteProps() {
  return {
    color: "yellow" as const,
    size: "m" as const,
    font: "draw" as const,
    fontSizeAdjustment: 0,
    align: "middle" as const,
    verticalAlign: "middle" as const,
    text: textToRichText(""),
    url: "",
    growY: 0,
    labelColor: "black" as const,
    scale: 1,
  };
}

export function getDefaultFrameProps() {
  return {
    w: 600,
    h: 400,
    name: "",
  };
}

export function getDefaultImageProps() {
  return {
    w: 300,
    h: 300,
    assetId: null as string | null,
    playing: true,
    url: "",
    altText: "",
    crop: null,
    flipX: false,
    flipY: false,
  };
}

export function getDefaultVideoProps() {
  return {
    w: 400,
    h: 300,
    assetId: null as string | null,
    playing: true,
    url: "",
    altText: "",
    time: 0,
  };
}

export function getDefaultEmbedProps() {
  return {
    url: "",
    w: 500,
    h: 350,
  };
}

export function getDefaultHighlightProps() {
  return {
    color: "yellow" as const,
    size: "m" as const,
    segments: [] as Array<{ type: "free"; points: string }>,
    isComplete: true,
    isPen: false,
    scale: 1,
  };
}

export function getDefaultBookmarkProps() {
  return {
    url: "",
    w: 300,
    h: 320,
    assetId: null as string | null,
  };
}

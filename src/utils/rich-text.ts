export interface TLRichText {
  type: "doc";
  content: Array<{
    type: "paragraph";
    content?: Array<{ type: "text"; text: string }>;
  }>;
}

/**
 * Converts a plain string to tldraw's TLRichText format.
 * Each line becomes a paragraph node.
 */
export function textToRichText(text: string): TLRichText {
  return {
    type: "doc",
    content: text.split("\n").map((line) => ({
      type: "paragraph" as const,
      content: line ? [{ type: "text" as const, text: line }] : [],
    })),
  };
}

/**
 * Extracts plain text from TLRichText.
 */
export function richTextToText(richText: TLRichText): string {
  if (!richText || !richText.content) return "";
  return richText.content
    .map((p) =>
      p.content ? p.content.map((t) => t.text).join("") : ""
    )
    .join("\n");
}

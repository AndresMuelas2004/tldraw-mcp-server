import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { register as registerDocument } from "./tools/document.js";
import { register as registerPages } from "./tools/pages.js";
import { register as registerGeo } from "./tools/shapes-geo.js";
import { register as registerText } from "./tools/shapes-text.js";
import { register as registerArrow } from "./tools/shapes-arrow.js";
import { register as registerDraw } from "./tools/shapes-draw.js";
import { register as registerLine } from "./tools/shapes-line.js";
import { register as registerNote } from "./tools/shapes-note.js";
import { register as registerFrame } from "./tools/shapes-frame.js";
import { register as registerImage } from "./tools/shapes-image.js";
import { register as registerVideo } from "./tools/shapes-video.js";
import { register as registerEmbed } from "./tools/shapes-embed.js";
import { register as registerHighlight } from "./tools/shapes-highlight.js";
import { register as registerBookmark } from "./tools/shapes-bookmark.js";
import { register as registerManipulation } from "./tools/manipulation.js";
import { register as registerOrdering } from "./tools/ordering.js";
import { register as registerGrouping } from "./tools/grouping.js";
import { register as registerQuery } from "./tools/query.js";
import { register as registerConnections } from "./tools/connections.js";
import { register as registerAssets } from "./tools/assets.js";
import { register as registerCamera } from "./tools/camera.js";

export function registerAllTools(server: McpServer) {
  registerDocument(server);
  registerPages(server);
  registerGeo(server);
  registerText(server);
  registerArrow(server);
  registerDraw(server);
  registerLine(server);
  registerNote(server);
  registerFrame(server);
  registerImage(server);
  registerVideo(server);
  registerEmbed(server);
  registerHighlight(server);
  registerBookmark(server);
  registerManipulation(server);
  registerOrdering(server);
  registerGrouping(server);
  registerQuery(server);
  registerConnections(server);
  registerAssets(server);
  registerCamera(server);
}

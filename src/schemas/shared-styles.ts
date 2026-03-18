import { z } from "zod";

export const ColorEnum = z.enum([
  "black",
  "grey",
  "light-violet",
  "violet",
  "blue",
  "light-blue",
  "yellow",
  "orange",
  "green",
  "light-green",
  "light-red",
  "red",
  "white",
]);

export const FillEnum = z.enum(["none", "semi", "solid", "pattern"]);

export const DashEnum = z.enum(["draw", "solid", "dashed", "dotted"]);

export const SizeEnum = z.enum(["s", "m", "l", "xl"]);

export const FontEnum = z.enum(["draw", "sans", "serif", "mono"]);

export const AlignEnum = z.enum(["start", "middle", "end"]);

export const VerticalAlignEnum = z.enum(["start", "middle", "end"]);

export const GeoEnum = z.enum([
  "rectangle",
  "ellipse",
  "triangle",
  "diamond",
  "pentagon",
  "hexagon",
  "octagon",
  "star",
  "rhombus",
  "rhombus-2",
  "oval",
  "trapezoid",
  "arrow-right",
  "arrow-left",
  "arrow-up",
  "arrow-down",
  "x-box",
  "check-box",
  "cloud",
  "heart",
]);

export const ArrowheadEnum = z.enum([
  "arrow",
  "triangle",
  "square",
  "dot",
  "pipe",
  "diamond",
  "inverted",
  "bar",
  "none",
]);

export const SplineEnum = z.enum(["line", "cubic"]);

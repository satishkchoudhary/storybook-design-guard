import type { DesignGuardConfig } from "../types.js";

export const defaultCssProperties = [
  "display",
  "visibility",
  "opacity",
  "position",
  "top",
  "right",
  "bottom",
  "left",
  "z-index",
  "width",
  "height",
  "min-width",
  "min-height",
  "max-width",
  "max-height",
  "box-sizing",
  "overflow",
  "overflow-x",
  "overflow-y",
  "margin",
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
  "padding",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "gap",
  "row-gap",
  "column-gap",
  "align-items",
  "align-content",
  "justify-items",
  "justify-content",
  "flex-direction",
  "flex-wrap",
  "grid-template-columns",
  "grid-template-rows",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "line-height",
  "letter-spacing",
  "word-spacing",
  "text-align",
  "text-transform",
  "color",
  "background-color",
  "border-color",
  "border-style",
  "border-width",
  "border-radius",
  "box-shadow",
  "filter",
  "transform"
];

export const defaultConfig: DesignGuardConfig = {
  visualThreshold: {
    failOn: "major",
    maxDiffPixelRatio: 0.01,
    maxDiffPixels: 100
  },
  cssThreshold: {
    failOn: "major",
    maxChanges: 5
  },
  accessibilityThreshold: {
    failOn: "major",
    maxViolations: 0
  },
  environments: {},
  viewports: [
    { name: "mobile", width: 375, height: 812 },
    { name: "tablet", width: 768, height: 1024 },
    { name: "desktop", width: 1280, height: 900 },
    { name: "wide", width: 1440, height: 1000 }
  ],
  states: [
    { name: "default", action: "none" },
    { name: "hover", action: "hover" },
    { name: "focus", action: "focus" }
  ],
  discovery: {
    include: ["*"],
    exclude: [],
    maxStories: undefined
  },
  ignore: {
    selectors: [],
    cssProperties: ["animation", "transition", "caret-color"],
    stories: []
  },
  comparison: {
    rootSelector: "#storybook-root, #root, body",
    captureFullPage: true,
    waitForTimeoutMs: 250,
    navigationTimeoutMs: 45_000,
    maxElementsPerStory: 250,
    cssProperties: defaultCssProperties
  },
  tokens: {
    enabled: true,
    cssCustomProperties: true,
    files: {}
  },
  reports: {
    outputDir: "reports/design-guard",
    formats: ["html", "markdown", "json", "junit"]
  },
  runs: {}
};

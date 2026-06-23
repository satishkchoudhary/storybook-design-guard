export type Severity = "none" | "minor" | "major" | "critical";

export type ReportFormat = "json" | "markdown" | "html" | "junit";

export interface EnvironmentMap {
  [name: string]: string;
}

export interface ViewportConfig {
  name: string;
  width: number;
  height: number;
  deviceScaleFactor?: number;
}

export type StateAction = "none" | "hover" | "focus" | "active" | "click";

export interface ComponentStateConfig {
  name: string;
  action?: StateAction;
  selector?: string;
  queryParams?: Record<string, string | number | boolean>;
  globals?: Record<string, string | number | boolean>;
}

export interface ThresholdConfig {
  failOn?: Severity;
  maxDiffPixelRatio?: number;
  maxDiffPixels?: number;
  maxChanges?: number;
  maxViolations?: number;
}

export interface IgnoreConfig {
  selectors: string[];
  cssProperties: string[];
  stories: string[];
}

export interface DiscoveryConfig {
  include: string[];
  exclude: string[];
  maxStories?: number;
}

export interface ComparisonConfig {
  rootSelector: string;
  captureFullPage: boolean;
  waitForTimeoutMs: number;
  navigationTimeoutMs: number;
  maxElementsPerStory: number;
  cssProperties: string[];
}

export interface TokenConfig {
  enabled: boolean;
  cssCustomProperties: boolean;
  files: Record<string, string>;
}

export interface ReportConfig {
  outputDir: string;
  formats: ReportFormat[];
}

export interface RunPresetConfig {
  description?: string;
  base?: string;
  target?: string;
  stories?: string[];
  viewports?: string[];
  states?: string[];
  outputDir?: string;
  formats?: ReportFormat[];
}

export interface DesignGuardConfig {
  visualThreshold: ThresholdConfig;
  cssThreshold: ThresholdConfig;
  accessibilityThreshold: ThresholdConfig;
  environments: EnvironmentMap;
  viewports: ViewportConfig[];
  states: ComponentStateConfig[];
  discovery: DiscoveryConfig;
  ignore: IgnoreConfig;
  comparison: ComparisonConfig;
  tokens: TokenConfig;
  reports: ReportConfig;
  runs: Record<string, RunPresetConfig>;
}

export interface StorybookStory {
  id: string;
  title: string;
  name: string;
  importPath?: string;
  tags: string[];
  environment: string;
  url: string;
}

export interface CssPropertyValue {
  property: string;
  value: string;
}

export interface CssElementSnapshot {
  path: string;
  label: string;
  text?: string;
  properties: Record<string, string>;
}

export interface CssSnapshot {
  storyId: string;
  environment: string;
  elements: CssElementSnapshot[];
}

export interface CssPropertyDiff {
  property: string;
  base: string;
  target: string;
}

export interface CssElementDiff {
  path: string;
  label: string;
  changes: CssPropertyDiff[];
}

export interface CssComparisonResult {
  changedElements: CssElementDiff[];
  missingElements: string[];
  addedElements: string[];
  changeCount: number;
  severity: Severity;
}

export interface TokenSnapshot {
  environment: string;
  values: Record<string, string>;
}

export interface TokenDiff {
  name: string;
  base?: string;
  target?: string;
}

export interface TokenComparisonResult {
  changes: TokenDiff[];
  severity: Severity;
}

export interface AccessibilityViolation {
  id: string;
  impact?: string;
  description: string;
  help: string;
  nodes: number;
}

export interface AccessibilityComparisonResult {
  baseViolations: AccessibilityViolation[];
  targetViolations: AccessibilityViolation[];
  newViolations: AccessibilityViolation[];
  severity: Severity;
}

export interface VisualComparisonResult {
  baseImage: string;
  targetImage: string;
  diffImage: string;
  width: number;
  height: number;
  diffPixels: number;
  diffPixelRatio: number;
  severity: Severity;
}

export interface StoryVariantSnapshot {
  environment: string;
  story: StorybookStory;
  viewport: ViewportConfig;
  state: ComponentStateConfig;
  screenshotPath: string;
  css: CssSnapshot;
  tokens: TokenSnapshot;
  accessibility: AccessibilityViolation[];
}

export interface StoryComparisonResult {
  story: StorybookStory;
  viewport: ViewportConfig;
  state: ComponentStateConfig;
  visual: VisualComparisonResult;
  css: CssComparisonResult;
  tokens: TokenComparisonResult;
  accessibility: AccessibilityComparisonResult;
  severity: Severity;
}

export interface ComparisonSummary {
  run?: string;
  base: string;
  target: string;
  totalStories: number;
  comparedVariants: number;
  critical: number;
  major: number;
  minor: number;
  none: number;
  startedAt: string;
  finishedAt: string;
  outputDir: string;
}

export interface ComparisonReport {
  summary: ComparisonSummary;
  results: StoryComparisonResult[];
  missingInTarget: StorybookStory[];
  addedInTarget: StorybookStory[];
}

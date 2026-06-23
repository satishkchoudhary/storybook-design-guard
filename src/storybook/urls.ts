import type { ComponentStateConfig } from "../types.js";

export function normalizeStorybookUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "");
}

export function storybookEndpoint(baseUrl: string, endpoint: "index.json" | "stories.json"): string {
  return `${normalizeStorybookUrl(baseUrl)}/${endpoint}`;
}

export function storyIframeUrl(baseUrl: string, storyId: string, state?: ComponentStateConfig): string {
  const url = new URL(`${normalizeStorybookUrl(baseUrl)}/iframe.html`);
  url.searchParams.set("id", storyId);
  url.searchParams.set("viewMode", "story");

  for (const [key, value] of Object.entries(state?.queryParams ?? {})) {
    url.searchParams.set(key, String(value));
  }

  const globals = state?.globals ?? {};
  const globalEntries = Object.entries(globals);

  if (globalEntries.length > 0) {
    url.searchParams.set(
      "globals",
      globalEntries.map(([key, value]) => `${key}:${String(value)}`).join(";")
    );
  }

  return url.toString();
}

import type { DesignGuardConfig, StorybookStory } from "../types.js";
import { matchesAny } from "../utils/match.js";
import { storybookEndpoint, storyIframeUrl } from "./urls.js";

type StorybookIndexEntry = {
  id: string;
  type?: string;
  title?: string;
  name?: string;
  importPath?: string;
  tags?: string[];
};

type StorybookIndexJson = {
  entries?: Record<string, StorybookIndexEntry>;
  stories?: Record<string, StorybookIndexEntry>;
};

export async function discoverStories(
  environment: string,
  baseUrl: string,
  config: DesignGuardConfig
): Promise<StorybookStory[]> {
  const indexJson = await fetchStorybookJson(baseUrl);
  const stories = normalizeStories(indexJson, environment, baseUrl);
  const filtered = stories
    .filter((story) => shouldIncludeStory(story, config))
    .sort((a, b) => a.id.localeCompare(b.id));

  return typeof config.discovery.maxStories === "number"
    ? filtered.slice(0, config.discovery.maxStories)
    : filtered;
}

async function fetchStorybookJson(baseUrl: string): Promise<StorybookIndexJson> {
  const endpoints = [storybookEndpoint(baseUrl, "index.json"), storybookEndpoint(baseUrl, "stories.json")];
  const errors: string[] = [];

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        headers: { accept: "application/json" }
      });

      if (response.ok) {
        return (await response.json()) as StorybookIndexJson;
      }

      errors.push(`${endpoint} returned ${response.status}`);
    } catch (error) {
      errors.push(`${endpoint} failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  throw new Error(`Unable to discover Storybook stories. ${errors.join("; ")}`);
}

function normalizeStories(
  indexJson: StorybookIndexJson,
  environment: string,
  baseUrl: string
): StorybookStory[] {
  const entries = indexJson.entries ?? indexJson.stories ?? {};

  return Object.values(entries)
    .filter((entry) => !entry.type || entry.type === "story")
    .map((entry) => {
      const id = entry.id;
      const title = entry.title ?? id.split("--")[0] ?? id;
      const name = entry.name ?? id.split("--").slice(1).join(" ") ?? id;

      return {
        id,
        title,
        name,
        importPath: entry.importPath,
        tags: entry.tags ?? [],
        environment,
        url: storyIframeUrl(baseUrl, id)
      };
    })
    .filter((story) => story.id.length > 0);
}

function shouldIncludeStory(story: StorybookStory, config: DesignGuardConfig): boolean {
  const searchable = [story.id, story.title, story.name].join(" ");

  if (matchesAny(story.id, config.ignore.stories) || matchesAny(searchable, config.ignore.stories)) {
    return false;
  }

  if (config.discovery.exclude.length > 0 && matchesAny(searchable, config.discovery.exclude)) {
    return false;
  }

  return config.discovery.include.length === 0 || matchesAny(searchable, config.discovery.include);
}

export function indexStoriesById(stories: StorybookStory[]): Map<string, StorybookStory> {
  return new Map(stories.map((story) => [story.id, story]));
}

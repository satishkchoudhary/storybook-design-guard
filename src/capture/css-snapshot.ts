import type { Page } from "playwright";
import type { CssSnapshot, DesignGuardConfig } from "../types.js";

export async function extractCssSnapshot(
  page: Page,
  storyId: string,
  environment: string,
  config: DesignGuardConfig
): Promise<CssSnapshot> {
  const elements = await page.evaluate(
    ({ rootSelector, properties, ignoredSelectors, maxElements }) => {
      const root = document.querySelector(rootSelector) ?? document.body;
      const candidates = [root, ...Array.from(root.querySelectorAll("*"))];
      const filtered = candidates
        .filter((element) => !isIgnored(element, ignoredSelectors))
        .filter((element) => isVisible(element))
        .slice(0, maxElements);

      return filtered.map((element) => {
        const computed = window.getComputedStyle(element);
        const values: Record<string, string> = {};

        for (const property of properties) {
          values[property] = computed.getPropertyValue(property).trim();
        }

        return {
          path: elementPath(element),
          label: elementLabel(element),
          text: normalizedText(element),
          properties: values
        };
      });

      function isIgnored(element: Element, selectors: string[]): boolean {
        return selectors.some((selector) => {
          try {
            return element.matches(selector) || Boolean(element.closest(selector));
          } catch {
            return false;
          }
        });
      }

      function isVisible(element: Element): boolean {
        const htmlElement = element as HTMLElement;
        const computed = window.getComputedStyle(htmlElement);
        const rect = htmlElement.getBoundingClientRect();

        if (computed.display === "none" || computed.visibility === "hidden") {
          return false;
        }

        return rect.width > 0 || rect.height > 0 || Boolean(htmlElement.textContent?.trim());
      }

      function elementPath(element: Element): string {
        const testId = element.getAttribute("data-testid") ?? element.getAttribute("data-test-id");

        if (testId) {
          return `[data-testid="${testId}"]`;
        }

        if (element.id) {
          return `#${CSS.escape(element.id)}`;
        }

        const parts: string[] = [];
        let current: Element | null = element;

        while (current && current !== document.body && parts.length < 8) {
          const parent: Element | null = current.parentElement;
          const tag = current.tagName.toLowerCase();
          const classes = Array.from(current.classList).slice(0, 2);
          const className = classes.length > 0 ? `.${classes.map((item) => CSS.escape(item)).join(".")}` : "";
          const siblings: Element[] = parent
            ? Array.from(parent.children).filter((sibling) => sibling.tagName === current?.tagName)
            : [];
          const index = siblings.indexOf(current) + 1;
          const nth = siblings.length > 1 ? `:nth-of-type(${index})` : "";

          parts.unshift(`${tag}${className}${nth}`);
          current = parent;
        }

        return parts.join(" > ") || element.tagName.toLowerCase();
      }

      function elementLabel(element: Element): string {
        const role = element.getAttribute("role");
        const label = element.getAttribute("aria-label");
        const testId = element.getAttribute("data-testid") ?? element.getAttribute("data-test-id");
        const id = element.id ? `#${element.id}` : "";
        const tag = element.tagName.toLowerCase();

        return [tag, id, testId ? `[${testId}]` : "", role ? `role=${role}` : "", label ? `"${label}"` : ""]
          .filter(Boolean)
          .join(" ");
      }

      function normalizedText(element: Element): string | undefined {
        const text = element.textContent?.replace(/\s+/g, " ").trim();
        return text ? text.slice(0, 120) : undefined;
      }
    },
    {
      rootSelector: config.comparison.rootSelector,
      properties: config.comparison.cssProperties,
      ignoredSelectors: config.ignore.selectors,
      maxElements: config.comparison.maxElementsPerStory
    }
  );

  return {
    storyId,
    environment,
    elements
  };
}

import { describe, expect, it } from "vitest";
import { defaultConfig } from "../../src/config/defaults.js";
import { compareCssSnapshots } from "../../src/compare/css.js";

describe("compareCssSnapshots", () => {
  it("reports computed style drift", () => {
    const result = compareCssSnapshots(
      {
        storyId: "button-primary",
        environment: "prod",
        elements: [
          {
            path: "button",
            label: "button",
            properties: {
              padding: "12px 24px",
              "font-weight": "400"
            }
          }
        ]
      },
      {
        storyId: "button-primary",
        environment: "local",
        elements: [
          {
            path: "button",
            label: "button",
            properties: {
              padding: "10px 20px",
              "font-weight": "500"
            }
          }
        ]
      },
      defaultConfig
    );

    expect(result.changeCount).toBe(2);
    expect(result.changedElements[0]?.changes.map((change) => change.property)).toEqual([
      "padding",
      "font-weight"
    ]);
  });
});

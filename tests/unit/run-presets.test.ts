import { describe, expect, it } from "vitest";
import { defaultConfig } from "../../src/config/defaults.js";
import { resolveComparisonPlan } from "../../src/runtime/compare.js";

describe("resolveComparisonPlan", () => {
  it("uses base, target, and filters from a named run", () => {
    const config = {
      ...defaultConfig,
      environments: {
        prod: "https://storybook.example.com",
        qa: "https://qa-storybook.example.com"
      },
      runs: {
        "button-suite": {
          base: "prod",
          target: "qa",
          stories: ["button-*"],
          viewports: ["desktop"],
          states: ["default", "hover"]
        }
      }
    };

    const plan = resolveComparisonPlan(config, {
      run: "button-suite"
    });

    expect(plan).toMatchObject({
      run: "button-suite",
      base: "prod",
      target: "qa",
      stories: ["button-*"],
      viewports: ["desktop"],
      states: ["default", "hover"]
    });
  });

  it("lets CLI filters narrow a configured run", () => {
    const config = {
      ...defaultConfig,
      environments: {
        prod: "https://storybook.example.com",
        qa: "https://qa-storybook.example.com"
      },
      runs: {
        "button-suite": {
          base: "prod",
          target: "qa",
          stories: ["button-*"],
          states: ["default", "hover"]
        }
      }
    };

    const plan = resolveComparisonPlan(config, {
      run: "button-suite",
      story: ["button-primary"],
      state: ["hover"]
    });

    expect(plan.stories).toEqual(["button-*", "__AND__", "button-primary"]);
    expect(plan.states).toEqual(["default", "hover", "__AND__", "hover"]);
  });

  it("requires base and target when a run does not provide them", () => {
    expect(() =>
      resolveComparisonPlan(defaultConfig, {
        story: ["button-primary"]
      })
    ).toThrow("Both --base and --target are required");
  });
});

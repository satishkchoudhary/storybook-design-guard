import { describe, expect, it } from "vitest";
import { matchesAny } from "../../src/utils/match.js";

describe("matchesAny", () => {
  it("supports exact and wildcard patterns", () => {
    expect(matchesAny("button-primary", ["button-*"])).toBe(true);
    expect(matchesAny("card-basic", ["button-*"])).toBe(false);
    expect(matchesAny("Input Field", ["input*"])).toBe(true);
  });
});

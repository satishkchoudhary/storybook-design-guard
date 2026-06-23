import { describe, expect, it } from "vitest";
import { maxSeverity, severityFromVisualDiff } from "../../src/utils/severity.js";

describe("severity", () => {
  it("selects the strongest severity", () => {
    expect(maxSeverity(["none", "minor", "major"])).toBe("major");
    expect(maxSeverity(["critical", "minor"])).toBe("critical");
  });

  it("classifies visual drift", () => {
    expect(severityFromVisualDiff(0, 0)).toBe("none");
    expect(severityFromVisualDiff(0.001, 10)).toBe("minor");
    expect(severityFromVisualDiff(0.02, 2000)).toBe("major");
    expect(severityFromVisualDiff(0.08, 8000)).toBe("critical");
  });
});

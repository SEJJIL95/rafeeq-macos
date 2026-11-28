import { describe, expect, it } from "vitest";
import { inferCountryCode } from "./systemDetection";

describe("country hints", () => {
  it("suggests Egypt for Cairo independently of UI locale", () => {
    expect(inferCountryCode("Africa/Cairo")).toBe("EG");
  });
  it("does not invent a country for an unknown timezone", () => {
    expect(inferCountryCode("UTC")).toBeUndefined();
  });
  it("preserves supported timezone hints", () => {
    expect(inferCountryCode("America/New_York")).toBe("US");
    expect(inferCountryCode("Europe/Istanbul")).toBe("TR");
  });
});

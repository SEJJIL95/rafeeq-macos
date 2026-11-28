import { describe, expect, it } from "vitest";
import { buildMosquePlan } from "./mosquePlan";

const input = {
  adhan: new Date("2026-10-13T15:22:00Z"),
  preparationMinutes: 5, travelMinutes: 10, arriveEarlyMinutes: 2,
  windDownMinutes: 5, iqamahOffsetMinutes: 10,
  congregationMinutes: 15, returnMinutes: 10,
};

describe("mosque journey", () => {
  it("protects preparation and travel before the desired arrival", () => {
    const plan = buildMosquePlan(input);
    expect(plan.windDownAt.toISOString()).toBe("2026-10-13T15:00:00.000Z");
    expect(plan.stopWorkAt.toISOString()).toBe("2026-10-13T15:05:00.000Z");
    expect(plan.leaveHomeAt.toISOString()).toBe("2026-10-13T15:10:00.000Z");
    expect(plan.arriveAt.toISOString()).toBe("2026-10-13T15:20:00.000Z");
    expect(plan.latestStopWorkAt.toISOString()).toBe("2026-10-13T15:17:00.000Z");
    expect(plan.availableAgainAt.toISOString()).toBe("2026-10-13T15:57:00.000Z");
  });
  it("handles a journey crossing midnight", () => {
    const plan = buildMosquePlan({...input, adhan: new Date("2026-10-14T00:05:00Z")});
    expect(plan.windDownAt.toISOString()).toBe("2026-10-13T23:43:00.000Z");
  });
  it("rejects invalid durations instead of silently scheduling a wrong time", () => {
    expect(() => buildMosquePlan({...input, travelMinutes: -1})).toThrow();
    expect(() => buildMosquePlan({...input, travelMinutes: NaN})).toThrow();
  });
});

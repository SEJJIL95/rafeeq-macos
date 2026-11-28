export interface MosquePlanInput {
  adhan: Date;
  preparationMinutes: number;
  travelMinutes: number;
  arriveEarlyMinutes: number;
  windDownMinutes: number;
  iqamahOffsetMinutes: number;
  congregationMinutes: number;
  returnMinutes: number;
}

export function buildMosquePlan(input: MosquePlanInput) {
  for (const [key, value] of Object.entries(input)) {
    if (key !== "adhan" && (typeof value !== "number" || !Number.isFinite(value) || value < 0)) {
      throw new Error(`Invalid duration: ${key}`);
    }
  }
  if (!Number.isFinite(input.adhan.getTime())) throw new Error("Invalid adhan time");
  const at = (minutes: number) => new Date(input.adhan.getTime() + minutes * 60_000);
  const arrival = -input.arriveEarlyMinutes;
  const departure = arrival - input.travelMinutes;
  const stopWork = departure - input.preparationMinutes;
  return {
    windDownAt: at(stopWork - input.windDownMinutes),
    stopWorkAt: at(stopWork),
    leaveHomeAt: at(departure),
    arriveAt: at(arrival),
    adhanAt: new Date(input.adhan),
    estimatedIqamahAt: at(input.iqamahOffsetMinutes),
    latestStopWorkAt: at(input.iqamahOffsetMinutes - input.travelMinutes - input.preparationMinutes),
    latestLeaveHomeAt: at(input.iqamahOffsetMinutes - input.travelMinutes),
    availableAgainAt: at(input.iqamahOffsetMinutes + input.congregationMinutes + input.returnMinutes),
  };
}

export type HaccpStage = "kitchen_hold" | "dispatch" | "delivery";

export const HACCP_COLD_MAX_F = 41.0;
export const HACCP_HOT_MIN_F = 135.0;

export function isHaccpTempSafe(tempF: number, targetMinF?: number | null, targetMaxF?: number | null): boolean {
  if (typeof targetMinF === "number" && tempF < targetMinF) return false;
  if (typeof targetMaxF === "number" && tempF > targetMaxF) return false;
  if (targetMinF == null && targetMaxF == null) {
    return tempF <= HACCP_COLD_MAX_F || tempF >= HACCP_HOT_MIN_F;
  }
  return true;
}

export interface HaccpTempLog {
  id: string;
  fulfillmentId: string;
  stage: HaccpStage;
  itemLabel: string;
  tempF: number;
  targetMinF: number | null;
  targetMaxF: number | null;
  isInRange: boolean;
  correctiveAction: string | null;
  recordedBy: string | null;
  recordedAt: string;
}

export interface ReminderRules {
  enabled: boolean;
  headcountHoursBefore: number;
  depositDaysBefore: number;
  eventEveHoursBefore: number;
  postEventHoursAfter: number;
  updatedAt: string;
}

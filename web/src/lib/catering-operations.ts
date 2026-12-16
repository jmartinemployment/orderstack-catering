import "server-only";
import { businessHeader } from "@/lib/active-business";
import type { CateringResult } from "@/lib/catering-api";
import { oauthConfig } from "@/lib/env";
import type { HaccpStage, HaccpTempLog, ReminderRules } from "@/lib/haccp-rules";
import { sampleOn } from "@/lib/sample-mode";

async function opsRequest<T>(
  accessToken: string,
  path: string,
  init?: RequestInit,
): Promise<CateringResult<T>> {
  const apiBase = oauthConfig.geekApiUrl;
  if (!apiBase) return { ok: false, status: 503, detail: "API base URL is not configured." };
  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
    Accept: "application/json",
    ...(await businessHeader(accessToken)),
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (init?.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
  try {
    const res = await fetch(`${apiBase}${path}`, { ...init, headers, cache: "no-store" });
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300) || res.statusText;
      return { ok: false, status: res.status, detail };
    }
    return { ok: true, value: (await res.json()) as T };
  } catch {
    return { ok: false, status: 503, detail: "Could not reach the catering service." };
  }
}

export async function listHaccpLogs(accessToken: string, jobId: string): Promise<CateringResult<HaccpTempLog[]>> {
  if (await sampleOn()) return { ok: true, value: [] };
  return opsRequest<HaccpTempLog[]>(accessToken, `/api/catering/jobs/${jobId}/haccp`);
}

export async function recordHaccpLog(
  accessToken: string,
  jobId: string,
  payload: {
    stage: HaccpStage;
    itemLabel: string;
    tempF: number;
    targetMinF?: number | null;
    targetMaxF?: number | null;
    correctiveAction?: string | null;
    recordedAt?: string | null;
  },
): Promise<CateringResult<HaccpTempLog>> {
  if (await sampleOn()) {
    return { ok: false, status: 409, detail: "Demonstration mode does not save live HACCP logs." };
  }
  return opsRequest<HaccpTempLog>(accessToken, `/api/catering/jobs/${jobId}/haccp`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getReminderRules(accessToken: string): Promise<CateringResult<ReminderRules>> {
  if (await sampleOn()) {
    return {
      ok: true,
      value: {
        enabled: true,
        headcountHoursBefore: 72,
        depositDaysBefore: 7,
        eventEveHoursBefore: 24,
        postEventHoursAfter: 24,
        updatedAt: new Date().toISOString(),
      },
    };
  }
  return opsRequest<ReminderRules>(accessToken, "/api/catering/settings/reminders");
}

export async function saveReminderRules(
  accessToken: string,
  payload: {
    enabled: boolean;
    headcountHoursBefore: number;
    depositDaysBefore: number;
    eventEveHoursBefore: number;
    postEventHoursAfter: number;
  },
): Promise<CateringResult<ReminderRules>> {
  if (await sampleOn()) {
    return { ok: false, status: 409, detail: "Demonstration mode does not save reminder settings." };
  }
  return opsRequest<ReminderRules>(accessToken, "/api/catering/settings/reminders", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { addTask, setTaskDone, type TaskSubject } from "@/lib/catering-jobs";
import { readSession } from "@/lib/session";

const ID = /^[0-9a-f-]{36}$/i;
const SUBJECTS: TaskSubject[] = ["quote", "job", "account"];

/** Back to the record the task card is on, with a notice. Only staff paths. */
function land(form: FormData, message: string): never {
  const raw = String(form.get("back") ?? "/dashboard");
  const path = /^\/(quotes|jobs|accounts|dashboard)(\/|$|\?)/.test(raw) ? raw : "/dashboard";
  const [base, query] = path.split("?");
  const params = new URLSearchParams(query ?? "");
  params.set("notice", message.slice(0, 300));
  redirect(`${base}?${params.toString()}`);
}

/** "+ Task" (Sprint 7.5): a task on this quote, job or account, due on a day, for me or someone of the business. */
export async function addTaskAction(form: FormData) {
  const subjectKind = String(form.get("subjectKind") ?? "") as TaskSubject;
  const subjectId = String(form.get("subjectId") ?? "").trim();
  const title = String(form.get("title") ?? "").trim();
  const dueOn = String(form.get("dueOn") ?? "");
  const owner = String(form.get("ownerId") ?? "");
  if (!SUBJECTS.includes(subjectKind) || !subjectId || subjectId.length > 100) land(form, "The task's record is missing. Reload the page.");
  if (!title) land(form, "Say what the task is.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueOn)) land(form, "Choose the day it is due.");
  const session = await readSession(await cookies());
  if (!session) land(form, "The staff session is missing. Sign in again.");
  const added = await addTask(session.accessToken, {
    subjectKind,
    subjectId,
    title: title.slice(0, 200),
    dueOn,
    ownerId: owner && owner !== session.user.sub ? owner.slice(0, 200) : null,
    name: session.user.name ?? session.user.email ?? null,
  });
  if (!added.ok) land(form, added.status === 400 ? added.detail : `GeekAPI refused the task (${added.status}): ${added.detail}`);
  land(form, `Task added for ${added.value.ownerName}, due ${added.value.dueOn}.`);
}

/** Tick a task done, or open again. */
export async function taskDoneAction(form: FormData) {
  const id = String(form.get("taskId") ?? "");
  if (!ID.test(id)) land(form, "That task is missing. Reload the page.");
  const done = String(form.get("done") ?? "1") === "1";
  const session = await readSession(await cookies());
  if (!session) land(form, "The staff session is missing. Sign in again.");
  const saved = await setTaskDone(session.accessToken, id, done);
  if (!saved.ok) land(form, `GeekAPI refused the task (${saved.status}): ${saved.detail}`);
  land(form, done ? `Done: ${saved.value.title}.` : `Open again: ${saved.value.title}.`);
}

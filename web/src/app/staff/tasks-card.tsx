import { addTaskAction, taskDoneAction } from "@/app/staff/task-actions";
import { dayLabel } from "@/app/staff/staff-format";
import type { CateringResult } from "@/lib/catering-api";
import type { CateringTask, Person, TaskSubject } from "@/lib/catering-jobs";

const heading = "text-xs font-bold uppercase tracking-wide text-black/60";
const field = "h-10 rounded border border-black/15 px-2";

/**
 * A record's tasks in its rail (Sprint 7.5): open ones with their box, due day and owner, then the recently done; "+ Task" adds one
 * for me or for anyone of the business who has signed in. A task given to someone else shows on their Today, not mine.
 */
export function TasksCard({
  subjectKind,
  subjectId,
  tasks,
  people,
  me,
  today,
  back,
}: {
  subjectKind: TaskSubject;
  subjectId: string;
  tasks: CateringResult<CateringTask[]>;
  people: Person[];
  me: string;
  today: string;
  back: string;
}) {
  const others = people.filter((p) => p.userId !== me);
  return (
    <section className="grid gap-2" aria-label="Tasks">
      <p className={heading}>Tasks</p>
      {!tasks.ok ? <p role="alert">GeekAPI refused the tasks ({tasks.status}): {tasks.detail}</p> : tasks.value.length === 0 ? <p>No tasks.</p> : (
        <ul className="grid gap-2">
          {tasks.value.map((task) => (
            <li key={task.id} className="flex items-start gap-2">
              <form action={taskDoneAction}>
                <input type="hidden" name="taskId" value={task.id} />
                <input type="hidden" name="done" value={task.doneAt ? "0" : "1"} />
                <input type="hidden" name="back" value={back} />
                <button type="submit" aria-label={task.doneAt ? `Open "${task.title}" again` : `Mark "${task.title}" done`}
                  className={`mt-0.5 grid h-5 w-5 place-items-center rounded border-2 border-[#0B162A] text-xs ${task.doneAt ? "bg-[#0B162A] text-white" : "bg-white"}`}>
                  {task.doneAt ? "✓" : ""}
                </button>
              </form>
              <span className={task.doneAt ? "text-black/60 line-through" : ""}>
                <span className="font-semibold">{task.title}</span>
                <span className="block text-black/70">
                  {task.ownerId === me ? "Me" : task.ownerName} · {task.doneAt ? "done" : task.dueOn < today ? `overdue since ${dayLabel(task.dueOn)}`
                    : task.dueOn === today ? "due today" : `due ${dayLabel(task.dueOn)}`}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <details>
        <summary className="cursor-pointer font-semibold text-[#0B162A]">+ Task</summary>
        <form action={addTaskAction} className="mt-2 grid gap-2">
          <input type="hidden" name="subjectKind" value={subjectKind} />
          <input type="hidden" name="subjectId" value={subjectId} />
          <input type="hidden" name="back" value={back} />
          <label className="grid gap-1">What
            <input name="title" required maxLength={200} placeholder="Call about the tent" className={field} />
          </label>
          <label className="grid gap-1">Due
            <input type="date" name="dueOn" required defaultValue={today} min={today} className={field} />
          </label>
          <label className="grid gap-1">For
            <select name="ownerId" defaultValue={me} className={field}>
              <option value={me}>Me</option>
              {others.map((person) => <option key={person.userId} value={person.userId}>{person.name}</option>)}
            </select>
          </label>
          <button type="submit" className="btn w-fit border border-black/15 bg-white text-[#0B162A]">Add task</button>
        </form>
      </details>
    </section>
  );
}

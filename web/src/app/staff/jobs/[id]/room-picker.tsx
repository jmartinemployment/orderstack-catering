import { setJobRoomAction } from "@/app/staff/jobs/[id]/job-actions";
import { roomChoices, type CateringJob } from "@/lib/catering-jobs";

const field = "h-10 rounded border border-black/15 px-2";

/**
 * The room picker on a party-room job (Sprint 8.4): each room at the location marked available, held (by a job not yet confirmed) or
 * taken, with the other job's name, and whether this job has more guests than it seats. Choosing a room another job holds at the same
 * time, or one too small, saves only with a reason; GeekAPI keeps it with the new revision.
 */
export async function RoomPicker({ job, accessToken }: { job: CateringJob; accessToken: string }) {
  const choices = await roomChoices(accessToken, job.id);
  if (!choices.ok) return <p role="alert">GeekAPI refused the rooms ({choices.status}): {choices.detail}</p>;
  if (choices.value.length === 0) {
    return <p className="text-sm">No party room at this location yet. Add rooms in Settings, under the location.</p>;
  }
  const stateWords = (state: string, other: string | null) =>
    state === "taken" ? `taken by ${other ?? "another job"}` : state === "held" ? `held by ${other ?? "another job"}` : "available";
  return (
    <form action={setJobRoomAction} className="grid gap-3 rounded border border-black/10 p-3">
      <input type="hidden" name="id" value={job.id} />
      <input type="hidden" name="version" value={job.version} />
      <p className="font-bold">Party room{job.roomName ? `: ${job.roomName}` : ""}</p>
      <ul className="grid gap-1 text-sm">
        {choices.value.map((room) => (
          <li key={room.id}>
            <label className="flex flex-wrap items-center gap-2">
              <input type="radio" name="roomId" value={room.id} defaultChecked={room.id === job.roomId} disabled={!room.active && room.id !== job.roomId} />
              <span className="font-semibold">{room.name}</span>
              <span>seats {room.capacity}</span>
              <span className={room.state === "available" ? "" : "font-semibold text-[#8a2702]"}>· {stateWords(room.state, room.otherJob)}</span>
              {room.overCapacity ? <span className="font-semibold text-[#8a2702]">· too small for {job.guestCount}</span> : null}
              {room.active ? null : <span>· not offered</span>}
            </label>
          </li>
        ))}
        <li>
          <label className="flex items-center gap-2">
            <input type="radio" name="roomId" value="" defaultChecked={!job.roomId} /> No room
          </label>
        </li>
      </ul>
      <label className="grid gap-1 text-sm">
        Reason, if the room is taken, held or too small
        <input name="overrideReason" maxLength={500} className={field} />
      </label>
      <button type="submit" className="btn w-fit border border-black/15 bg-white text-[#0B162A]">Save room</button>
    </form>
  );
}

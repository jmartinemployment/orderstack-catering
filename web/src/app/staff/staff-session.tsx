import { cookies } from "next/headers";
import { readSession } from "@/lib/session";

export async function StaffSession() {
  const session = await readSession(await cookies());
  const label = session?.user.name || session?.user.email || session?.user.sub;
  return (
    <div className="mt-auto flex flex-col gap-3 text-sm">
      <p>{label ?? "No staff session on this request."}</p>
      <form action="/api/auth/logout" method="post">
        <button type="submit" className="underline">
          Sign out
        </button>
      </form>
    </div>
  );
}

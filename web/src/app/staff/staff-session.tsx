import { cookies } from "next/headers";
import { readSession } from "@/lib/session";

export async function StaffSession() {
  const session = await readSession(await cookies());
  const raw = session?.user.email || session?.user.name || session?.user.sub;
  const label = raw?.includes("@") ? raw.toLowerCase() : raw;
  return (
    <div className="mt-auto flex flex-col gap-3 text-sm text-white">
      <p>{label ?? "No staff session on this request."}</p>
      <form action="/api/auth/logout" method="post">
        <button type="submit" className="underline">
          Sign out
        </button>
      </form>
    </div>
  );
}

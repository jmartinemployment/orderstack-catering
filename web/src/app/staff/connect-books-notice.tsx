import Link from "next/link";
import { CONNECT_FIRST } from "@/lib/catering-api";

/**
 * A staff notice. "Connect Geek-Accounting in Settings first." (P2.3) links to Settings › Geek-Accounting; anything else is shown as
 * it came.
 */
export function StaffNotice({ notice }: { notice: string | null }) {
  if (!notice) return null;
  return (
    <p role="status" className="rounded border border-black/10 px-3 py-2 text-sm dark:border-white/15">
      {notice.includes(CONNECT_FIRST) ? <ConnectBooksLink /> : notice}
    </p>
  );
}

export function ConnectBooksLink() {
  return (
    <>
      Customers live in this business&apos;s own Geek-Accounting workspace.{" "}
      <Link href="/settings#geek-accounting" className="font-semibold text-[#0B162A] dark:text-white">Connect Geek-Accounting in Settings</Link>{" "}
      first.
    </>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { beginLogoUpload, finishLogoUpload } from "@/app/staff/settings/actions";

/**
 * The business logo (1.6). The file goes from the browser straight to the bucket through a signed link (GeekAPI never carries the
 * bytes); then the business is pointed at it. Guest pages and proposal links show it.
 */
export function LogoUpload({ logoUrl }: { logoUrl: string | null }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const upload = (file: File) =>
    start(async () => {
      setMessage(null);
      const begun = await beginLogoUpload(file.type);
      if (!begun.ok) return setMessage(begun.detail);
      const put = await fetch(begun.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
      if (!put.ok) return setMessage(`The file store refused the logo (${put.status}). Nothing was changed.`);
      const done = await finishLogoUpload(begun.key);
      if (!done.ok) return setMessage(done.detail);
      setMessage("Saved the logo.");
      router.refresh();
    });

  const remove = () =>
    start(async () => {
      const done = await finishLogoUpload("");
      setMessage(done.ok ? "Removed the logo." : done.detail);
      if (done.ok) router.refresh();
    });

  return (
    <div className="grid gap-2 text-sm">
      <span>Logo</span>
      <div className="flex flex-wrap items-center gap-3">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- a short-lived signed link to the business's own logo
          <img src={logoUrl} alt="Current logo" className="h-12 w-auto rounded border border-black/10 bg-white p-1" />
        ) : (
          <span className="text-black/60">No logo yet.</span>
        )}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/svg+xml"
          disabled={pending}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) upload(file);
          }}
        />
        {logoUrl ? (
          <button type="button" onClick={remove} disabled={pending} className="font-semibold text-[#0B162A]">
            Remove
          </button>
        ) : null}
      </div>
      {message ? <p role="status">{message}</p> : null}
    </div>
  );
}

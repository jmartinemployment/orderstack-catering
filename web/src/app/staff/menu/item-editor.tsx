"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { beginMenuPhotoUpload, saveMenuItem, type MenuSaveState } from "@/app/staff/menu/actions";
import type { CateringItem, MenuLists, MenuWrite } from "@/lib/catering-api";
import { ChoiceGroupsEditor } from "@/app/staff/menu/choice-groups";

const field = "h-10 rounded border border-black/15 px-2";

/** The values the form shows: the item, or (after a stale save) the person's own edits. */
interface Values {
  name: string;
  category: string;
  description: string;
  photoKey: string;
  pricingMode: "per_person" | "fixed";
  servings: string;
  unitPrice: string;
  leadTimeMinutes: string;
  minQty: string;
  maxQty: string;
  onStorefront: boolean;
  active: boolean;
  allergens: string[];
  dietaryTags: string[];
  taxCategory: string;
  unitCost: string;
}

const money = (cents: number) => (cents / 100).toFixed(2);

function fromItem(item: CateringItem | null): Values {
  return {
    name: item?.name ?? "",
    category: item?.category ?? "",
    description: item?.description ?? "",
    photoKey: item?.photoKey ?? "",
    pricingMode: item?.pricingMode ?? "per_person",
    servings: item?.servings == null ? (item ? "" : "10") : String(item.servings),
    unitPrice: item ? money(item.unitPriceCents) : "",
    leadTimeMinutes: String(item?.leadTimeMinutes ?? 0),
    minQty: item?.minQty == null ? "" : String(item.minQty),
    maxQty: item?.maxQty == null ? "" : String(item.maxQty),
    onStorefront: item?.onStorefront ?? true,
    active: item?.active ?? true,
    allergens: item?.allergens ?? [],
    dietaryTags: item?.dietaryTags ?? [],
    taxCategory: item?.taxCategory ?? "",
    unitCost: item?.unitCostCents == null ? "" : money(item.unitCostCents),
  };
}

function fromWrite(write: MenuWrite): Values {
  return {
    name: write.name,
    category: write.details.category ?? "",
    description: write.details.description ?? "",
    photoKey: write.details.photoKey ?? "",
    pricingMode: write.pricingMode,
    servings: write.servings == null ? "" : String(write.servings),
    unitPrice: money(write.unitPriceCents),
    leadTimeMinutes: String(write.leadTimeMinutes),
    minQty: write.minQty == null ? "" : String(write.minQty),
    maxQty: write.maxQty == null ? "" : String(write.maxQty),
    onStorefront: write.details.onStorefront,
    active: write.details.active,
    allergens: write.details.allergens,
    dietaryTags: write.details.dietaryTags,
    taxCategory: write.details.taxCategory ?? "",
    unitCost: write.details.unitCostCents == null ? "" : money(write.details.unitCostCents),
  };
}

/** "Saved now: …" beside a field whose saved value differs from the person's edit, after a stale save. */
function Saved({ mine, now }: { mine: string; now: string | undefined }) {
  if (now === undefined || mine === now) return null;
  return <span className="text-xs font-semibold text-[#8a2702]">Saved now: {now || "empty"}</span>;
}

/**
 * The item editor (Sprint 2.3): a side panel on a wide screen, full screen on a phone. Sections Basics, Pricing, Ordering, Dietary, Tax
 * category and Kitchen. Save sends If-Match; a stale save keeps the person's edits and shows the saved values beside them.
 */
export function ItemEditor({
  item,
  locationId,
  lists,
  categories,
  closeHref,
  after,
}: {
  item: CateringItem | null;
  locationId: string;
  lists: MenuLists;
  categories: string[];
  closeHref: string;
  /** Sprint 8.5: forms saved on their own under the item's form (its equipment). */
  after?: React.ReactNode;
}) {
  const [state, action, saving] = useActionState<MenuSaveState, FormData>(saveMenuItem, { status: "idle" });
  const conflict = state.status === "conflict" ? state : null;
  const values = conflict ? fromWrite(conflict.submitted) : fromItem(item);
  const now = conflict ? fromItem(conflict.current) : null;
  const version = conflict ? conflict.current.version : item?.version;

  const [photoKey, setPhotoKey] = useState(values.photoKey);
  const [preview, setPreview] = useState<string | null>(item?.photoUrl ?? null);
  const [photoMessage, setPhotoMessage] = useState<string | null>(null);
  const [uploading, startUpload] = useTransition();
  const [pricingMode, setPricingMode] = useState(values.pricingMode);

  const upload = (file: File) =>
    startUpload(async () => {
      setPhotoMessage(null);
      const begun = await beginMenuPhotoUpload(file.type);
      if (!begun.ok) return setPhotoMessage(begun.detail);
      const put = await fetch(begun.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
      if (!put.ok) return setPhotoMessage(`The file store refused the photo (${put.status}).`);
      setPhotoKey(begun.key);
      setPreview(URL.createObjectURL(file));
      setPhotoMessage("Photo ready. Save the item to keep it.");
    });

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/30" role="dialog" aria-modal="true" aria-labelledby="item-editor-title">
      <div className="flex h-full w-full flex-col overflow-y-auto bg-white text-black shadow-xl sm:max-w-xl">
      <form
        key={conflict ? `conflict-${conflict.current.version}` : "form"}
        action={action}
        className="flex flex-col gap-5 p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="item-editor-title" className="font-[var(--font-sora)] text-2xl font-black text-[#0B162A]">{item ? `Edit ${item.name}` : "New item"}</h2>
          <Link href={closeHref} className="text-sm font-semibold text-[#0B162A]">Close</Link>
        </div>
        <input type="hidden" name="locationId" value={locationId} />
        {item ? <input type="hidden" name="id" value={item.id} /> : null}
        {version !== undefined ? <input type="hidden" name="version" value={version} /> : null}
        <input type="hidden" name="photoKey" value={photoKey} />

        {state.status === "error" ? <p role="alert" className="rounded border border-[#C83803]/40 bg-[#C83803]/5 px-3 py-2 text-sm">{state.message}</p> : null}
        {conflict ? (
          <p role="alert" className="rounded border border-[#C83803]/40 bg-[#C83803]/5 px-3 py-2 text-sm">
            {conflict.message} Saving again keeps your values.
          </p>
        ) : null}

        <fieldset className="grid gap-3">
          <legend className="text-sm font-bold uppercase tracking-wide text-black/60">Basics</legend>
          <label className="grid gap-1 text-sm">
            Name <Saved mine={values.name} now={now?.name} />
            <input name="name" required defaultValue={values.name} className={field} />
          </label>
          <label className="grid gap-1 text-sm">
            Category <Saved mine={values.category} now={now?.category} />
            <input name="category" list="menu-categories" maxLength={60} defaultValue={values.category} placeholder="Hot trays" className={field} />
            <datalist id="menu-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
          </label>
          <label className="grid gap-1 text-sm">
            Description <Saved mine={values.description} now={now?.description} />
            <textarea name="description" maxLength={1000} rows={3} defaultValue={values.description} className="rounded border border-black/15 px-2 py-1" />
          </label>
          <div className="grid gap-1 text-sm">
            <span>Photo</span>
            <div className="flex flex-wrap items-center gap-3">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element -- a signed link or the file just chosen
                <img src={preview} alt="" className="h-16 w-16 rounded object-cover" />
              ) : null}
              <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading}
                onChange={(event) => { const file = event.target.files?.[0]; if (file) upload(file); }} />
              {photoKey ? (
                <button type="button" className="font-semibold text-[#0B162A]" onClick={() => { setPhotoKey(""); setPreview(null); }}>Remove photo</button>
              ) : null}
            </div>
            {photoMessage ? <span role="status">{photoMessage}</span> : null}
          </div>
        </fieldset>

        <fieldset className="grid gap-3 sm:grid-cols-3">
          <legend className="text-sm font-bold uppercase tracking-wide text-black/60">Pricing</legend>
          <label className="grid gap-1 text-sm">
            Pricing <Saved mine={values.pricingMode} now={now?.pricingMode} />
            <select name="pricingMode" value={pricingMode} onChange={(event) => setPricingMode(event.target.value as "per_person" | "fixed")} className={field}>
              <option value="per_person">Per person</option>
              <option value="fixed">Fixed</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            Serves <Saved mine={values.servings} now={now?.servings} />
            <input name="servings" inputMode="numeric" disabled={pricingMode === "fixed"} defaultValue={pricingMode === "fixed" ? "" : values.servings} className={field} />
          </label>
          <label className="grid gap-1 text-sm">
            Price ($) <Saved mine={values.unitPrice} now={now?.unitPrice} />
            <input name="unitPrice" required inputMode="decimal" defaultValue={values.unitPrice} className={field} />
          </label>
        </fieldset>

        <fieldset className="grid gap-3 sm:grid-cols-3">
          <legend className="text-sm font-bold uppercase tracking-wide text-black/60">Ordering</legend>
          <label className="grid gap-1 text-sm">
            Lead time (minutes) <Saved mine={values.leadTimeMinutes} now={now?.leadTimeMinutes} />
            <input name="leadTimeMinutes" required inputMode="numeric" defaultValue={values.leadTimeMinutes} className={field} />
          </label>
          <label className="grid gap-1 text-sm">
            Minimum <Saved mine={values.minQty} now={now?.minQty} />
            <input name="minQty" inputMode="numeric" defaultValue={values.minQty} className={field} />
          </label>
          <label className="grid gap-1 text-sm">
            Maximum <Saved mine={values.maxQty} now={now?.maxQty} />
            <input name="maxQty" inputMode="numeric" defaultValue={values.maxQty} className={field} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="onStorefront" defaultChecked={values.onStorefront} />
            On the storefront
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="active" defaultChecked={values.active} />
            Active
          </label>
        </fieldset>

        <fieldset className="grid gap-3">
          <legend className="text-sm font-bold uppercase tracking-wide text-black/60">Dietary</legend>
          <div className="grid gap-1 text-sm">
            <span>Allergens ({lists.allergenList === "uk_eu" ? "UK and EU 14" : "US major nine"}) <Saved mine={values.allergens.join(", ")} now={now?.allergens.join(", ")} /></span>
            <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
              {lists.allergens.map((a) => (
                <label key={a.key} className="flex items-center gap-2">
                  <input type="checkbox" name="allergens" value={a.key} defaultChecked={values.allergens.includes(a.key)} />
                  {a.label}
                </label>
              ))}
            </div>
          </div>
          <div className="grid gap-1 text-sm">
            <span>Dietary tags <Saved mine={values.dietaryTags.join(", ")} now={now?.dietaryTags.join(", ")} /></span>
            <div className="flex flex-wrap gap-3">
              {lists.dietaryTags.map((t) => (
                <label key={t.key} className="flex items-center gap-2">
                  <input type="checkbox" name="dietaryTags" value={t.key} defaultChecked={values.dietaryTags.includes(t.key)} />
                  {t.label}
                </label>
              ))}
            </div>
          </div>
        </fieldset>

        <fieldset className="grid gap-3">
          <legend className="text-sm font-bold uppercase tracking-wide text-black/60">Choices</legend>
          <ChoiceGroupsEditor key={version ?? "new"} initial={conflict ? conflict.submitted.details.choiceGroups : item?.choiceGroups ?? []} />
        </fieldset>

        <fieldset className="grid gap-3">
          <legend className="text-sm font-bold uppercase tracking-wide text-black/60">Tax category</legend>
          <label className="grid gap-1 text-sm">
            Tax category <Saved mine={values.taxCategory} now={now?.taxCategory} />
            <input name="taxCategory" maxLength={50} defaultValue={values.taxCategory} placeholder="Prepared food" className={field} />
            <span className="text-xs">Settings › Tax maps each category to a Geek-Accounting tax.</span>
          </label>
        </fieldset>

        <fieldset className="grid gap-3">
          <legend className="text-sm font-bold uppercase tracking-wide text-black/60">Cost</legend>
          <label className="grid gap-1 text-sm">
            Unit cost ($) <Saved mine={values.unitCost} now={now?.unitCost} />
            <input name="unitCost" inputMode="decimal" defaultValue={values.unitCost} placeholder="Staff only" className={field} />
            <span className="text-xs">Staff only, for the margin on the job. Never on a storefront or a client paper. A saved line keeps the cost it had.</span>
          </label>
        </fieldset>

        <fieldset className="grid gap-1">
          <legend className="text-sm font-bold uppercase tracking-wide text-black/60">Kitchen</legend>
          <Link href="/kitchen/recipes" className="text-sm font-semibold text-[#0B162A]">Recipe and prep for this item</Link>
        </fieldset>

        <div className="sticky bottom-0 flex gap-3 border-t border-black/10 bg-white pt-3">
          <button type="submit" disabled={saving || uploading} className="btn btn-primary">{saving ? "Saving…" : conflict ? "Save my values" : "Save item"}</button>
          <Link href={closeHref} className="btn border border-black/15 bg-white text-[#0B162A] no-underline">Cancel</Link>
        </div>
      </form>
      {after ? <div className="border-t border-black/10 p-5">{after}</div> : null}
      </div>
    </div>
  );
}

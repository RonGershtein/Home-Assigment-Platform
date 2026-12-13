import { useMemo, useRef, useState } from "react";
import { Camera, Tag } from "lucide-react";
import { toast } from "sonner";
import { Empty, Fab, Segmented, SectionTitle } from "../../components/ui";
import { todayStr } from "../../lib/format";
import { CATEGORIES, closetStats, removeClothingPhoto, uploadClothingPhoto } from "../../lib/fashion";
import { detectColors } from "../../lib/colorDetect";
import { ItemImage } from "./ItemImage";
import ItemSheet from "./ItemSheet";

// הארון: תמונת מצב (כמה מהארון באמת בשימוש), פריטים שנשכחו, ורשת לפי קטגוריה.
// "שלי" עריך; הארון של בן/בת הזוג לצפייה בלבד.
export default function ClosetTab({ me, owners, nameOf, allItems, allOutfits, itemsApi }) {
  const [owner, setOwner] = useState(me);
  const mine = owner === me;
  const items = useMemo(() => allItems.filter((i) => i.user_id === owner), [allItems, owner]);
  const outfits = useMemo(() => allOutfits.filter((o) => o.user_id === owner), [allOutfits, owner]);
  const stats = useMemo(() => closetStats(items, outfits, todayStr()), [items, outfits]);

  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState(null);
  const [queue, setQueue] = useState(null); // רשימת מזהים לתיוג ברצף
  const [uploading, setUploading] = useState(0);
  const fileRef = useRef(null);

  const drafts = items.filter((i) => i.status === "draft");
  const shown = items
    .filter((i) => i.status !== "draft")
    .filter((i) => (filter === "all" ? i.status !== "archived" : filter === "laundry" ? i.status === "laundry" : filter === "archived" ? i.status === "archived" : i.category === filter && i.status !== "archived"));

  const upload = async (files) => {
    if (!files.length) return;
    setUploading(files.length);
    const ids = [];
    let failed = 0;
    for (const file of files) {
      try {
        const [path, colors] = await Promise.all([uploadClothingPhoto(me, file), detectColors(file).catch(() => null)]);
        const row = await itemsApi.create({ user_id: me, image_path: path, status: "draft", pattern: "solid", color: colors?.color ?? null, color2: colors?.color2 ?? null });
        if (row?.id) ids.push(row.id);
      } catch {
        failed++;
      }
      setUploading((n) => n - 1);
    }
    if (failed) toast.error(failed === 1 ? "תמונה אחת לא עלתה. נסו לצלם אותה שוב" : `${failed} תמונות לא עלו. נסו לצלם אותן שוב`);
    if (ids.length) {
      toast.success(ids.length === 1 ? "הפריט עלה. עכשיו כמה נגיעות לתיוג" : `${ids.length} פריטים עלו. מתייגים אחד-אחד`);
      setQueue({ ids, index: 0 });
    }
  };

  const queueItem = queue ? items.find((i) => i.id === queue.ids[queue.index]) : null;
  const current = queueItem ?? editing;
  const closeSheet = () => {
    setQueue(null);
    setEditing(null);
  };
  const saveCurrent = async (patch) => {
    await itemsApi.update(current.id, patch);
    if (queue && queue.index + 1 < queue.ids.length) setQueue({ ...queue, index: queue.index + 1 });
    else closeSheet();
  };
  const deleteCurrent = async () => {
    const it = current;
    if (queue && queue.index + 1 < queue.ids.length) setQueue({ ids: queue.ids.filter((x) => x !== it.id), index: queue.index });
    else closeSheet();
    await itemsApi.remove(it.id);
    removeClothingPhoto(it.image_path).catch(() => {});
  };

  const count = (pred) => items.filter((i) => i.status !== "draft" && pred(i)).length;
  const filters = [
    { id: "all", label: "הכל", n: count((i) => i.status !== "archived") },
    ...CATEGORIES.map((c) => ({ id: c.id, label: `${c.icon} ${c.label}`, n: count((i) => i.category === c.id && i.status !== "archived") })).filter((f) => f.n > 0),
    { id: "laundry", label: "🧺 בכביסה", n: count((i) => i.status === "laundry") },
    { id: "archived", label: "לא בשימוש", n: count((i) => i.status === "archived") },
  ].filter((f) => f.id === "all" || f.n > 0);

  return (
    <div>
      {owners.length > 1 && (
        <Segmented value={owner} onChange={setOwner} options={owners.map((u) => ({ value: u, label: u === me ? "הארון שלי" : `של ${nameOf(u)}` }))} className="mb-4" />
      )}

      {stats.total > 0 && (
        <div className="hero p-4 mb-4">
          <div className="grid grid-cols-3 text-center">
            <div>
              <p className="num text-[28px] font-bold leading-none">{stats.total}</p>
              <p className="text-[12px] text-muted mt-1">פריטים</p>
            </div>
            <div>
              <p className="num text-[28px] font-bold leading-none">{stats.utilization}%</p>
              <p className="text-[12px] text-muted mt-1">נלבשו ב-30 יום</p>
            </div>
            <div>
              <p className="num text-[28px] font-bold leading-none">{stats.forgotten.length}</p>
              <p className="text-[12px] text-muted mt-1">מחכים לתורם</p>
            </div>
          </div>
          <div className="h-1.5 rounded-full bg-raised mt-4 overflow-hidden">
            <div className="bar h-full rounded-full bg-accent" style={{ width: `${stats.utilization}%` }} />
          </div>
          <p className="text-[12px] text-muted mt-2">
            {stats.utilization >= 70 ? "כל הארון בשימוש. יפה!" : "המנוע מעדיף פריטים שלא נלבשו מזמן, כך שהאחוז יעלה מעצמו"}
          </p>
        </div>
      )}

      {mine && drafts.length > 0 && (
        <button type="button" className="card press w-full p-4 mb-4 flex items-center gap-3 text-start" onClick={() => setQueue({ ids: drafts.map((d) => d.id), index: 0 })}>
          <span className="grid place-items-center w-10 h-10 rounded-full bg-accent text-accent-ink shrink-0">
            <Tag size={18} />
          </span>
          <span className="flex-1">
            <span className="block font-semibold text-[15px]">{drafts.length} פריטים מחכים לתיוג</span>
            <span className="block text-[13px] text-muted">פריט לא מתויג לא נכנס לתלבושות</span>
          </span>
        </button>
      )}

      {stats.forgotten.length > 0 && stats.total > stats.forgotten.length && (
        <>
          <SectionTitle>לא נלבשו מעל חודש</SectionTitle>
          <div className="hscroll -mx-4 px-4 gap-2">
            {stats.forgotten.slice(0, 12).map(({ item, days }) => (
              <button key={item.id} type="button" className="press shrink-0 w-20 text-center" onClick={() => setEditing(item)}>
                <ItemImage item={item} className="w-20 h-20" />
                <span className="block text-[11px] text-muted mt-1">{days == null ? "עוד לא נלבש" : `${days} ימים`}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {items.length === 0 && !uploading ? (
        <Empty
          icon={<Camera size={28} />}
          title={mine ? "מצלמים את הארון" : `${nameOf(owner)} עוד לא העלה/תה בגדים`}
          text={mine ? "כל פריט בנפרד, פרוש על המיטה או תלוי, על רקע חלק. אפשר לבחור הרבה תמונות בבת אחת" : null}
          action={
            mine && (
              <button type="button" className="btn btn-primary h-11 px-5" onClick={() => fileRef.current?.click()}>
                <Camera size={18} /> העלאת תמונות
              </button>
            )
          }
        />
      ) : (
        <>
          <div className="hscroll -mx-4 px-4 mt-5 mb-3">
            {filters.map((f) => (
              <button key={f.id} type="button" className="chip press shrink-0" data-on={filter === f.id} onClick={() => setFilter(f.id)}>
                {f.label} <span className="num opacity-60">{f.n}</span>
              </button>
            ))}
          </div>
          {uploading > 0 && <p className="text-[14px] text-muted mb-3">מעלה {uploading} תמונות...</p>}
          <div className="grid grid-cols-3 gap-2.5 stagger">
            {shown.map((it) => (
              <button key={it.id} type="button" className="press relative" onClick={() => setEditing(it)}>
                <ItemImage item={it} className="w-full aspect-square" />
                {it.status === "laundry" && <span className="absolute bottom-1.5 start-1.5 text-[16px]">🧺</span>}
                {it.favorite && <span className="absolute top-1.5 end-1.5 text-[14px]">❤️</span>}
              </button>
            ))}
          </div>
        </>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          upload(files);
        }}
      />
      {mine && items.length > 0 && <Fab onClick={() => fileRef.current?.click()} label="צילום בגדים" icon={<Camera size={20} strokeWidth={2.4} />} />}

      <ItemSheet
        item={current}
        open={!!current}
        onClose={closeSheet}
        readOnly={!mine}
        queue={queue ? { index: queue.index, total: queue.ids.length } : null}
        onSave={saveCurrent}
        onDelete={mine ? deleteCurrent : undefined}
      />
    </div>
  );
}

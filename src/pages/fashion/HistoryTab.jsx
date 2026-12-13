import { useEffect, useMemo, useRef, useState } from "react";
import { History, Trash2 } from "lucide-react";
import { Empty } from "../../components/ui";
import { OCCASION_BY_ID, daysBetween, unwearItems } from "../../lib/fashion";
import { fmtDate, todayStr } from "../../lib/format";
import { ItemImage } from "./ItemImage";

// היסטוריה: מה לבשתי ומתי (משמש גם את הרוטציה). אפשר למחוק רשומה שנרשמה בטעות
export default function HistoryTab({ outfits, items, outfitsApi, itemsApi }) {
  const today = todayStr();
  const worn = useMemo(() => outfits.filter((o) => o.status === "worn").sort((a, b) => b.for_date.localeCompare(a.for_date)), [outfits]);
  const last30 = worn.filter((o) => daysBetween(o.for_date, today) <= 30).length;
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  // מחיקה מההיסטוריה מחזירה גם את מוני הלבישה של הפריטים (בשביל הרוטציה)
  // מחיקה בשתי נגיעות (נגיעה ראשונה מבקשת אישור ל-3 שניות), כדי שלא יימחק בטעות
  const [armed, setArmed] = useState(null);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const removeWorn = async (o) => {
    if (armed !== o.id) {
      setArmed(o.id);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setArmed(null), 3000);
      return;
    }
    setArmed(null);
    try {
      await outfitsApi.remove(o.id);
      await unwearItems(o, o.item_ids ?? [], { outfits, items, itemsApi });
    } catch {
      /* useTable כבר הציג שגיאה */
    }
  };

  if (!worn.length) return <Empty icon={<History size={28} />} title="עוד לא נרשמו תלבושות" text='כל "לובש/ת את זה" נשמר כאן, וכך המנוע יודע מה לא לחזור עליו' />;

  return (
    <div>
      <p className="text-[14px] text-muted mb-3 px-1">{last30} תלבושות ב-30 הימים האחרונים</p>
      <ul className="space-y-2 stagger">
        {worn.map((o) => {
          const its = (o.item_ids ?? []).map((id) => byId.get(id)).filter(Boolean);
          const occ = OCCASION_BY_ID[o.occasion];
          return (
            <li key={o.id} className="card p-3">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[14px] font-medium">
                  {occ?.icon} {occ?.label} · <span className="text-muted num">{fmtDate(o.for_date)}</span>
                </p>
                <button
                  type="button"
                  className={armed === o.id ? "btn h-9 px-3 text-[13px] bg-crit text-white" : "icon-btn text-muted"}
                  aria-label="מחיקה מההיסטוריה"
                  onClick={() => removeWorn(o)}
                >
                  <Trash2 size={16} />
                  {armed === o.id && "למחוק?"}
                </button>
              </div>
              <div className="flex gap-2 overflow-x-auto">
                {its.map((it) => (
                  <ItemImage key={it.id} item={it} className="w-16 h-16 shrink-0" rounded="rounded-xl" />
                ))}
                {its.length === 0 && <p className="text-[13px] text-muted">הפריטים נמחקו מהארון</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

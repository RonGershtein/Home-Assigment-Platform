import { useEffect, useState } from "react";
import { Heart, Loader2, Wand2 } from "lucide-react";
import Sheet from "../../components/Sheet";
import { DeleteButton, Field, Segmented } from "../../components/ui";
import {
  CATEGORIES, COLORS, FITS, PATTERNS, SUB_BY_ID, TAGS, PATTERN_BY_ID, MATERIAL_BY_ID, defaultsFor, itemLabel, subcategoriesOf, clothingUrl,
} from "../../lib/fashion";
import { clothesVisionAvailable, recognizeClothing } from "../../lib/clothesVision";
import { ItemImage } from "./ItemImage";

const LEVELS = [1, 2, 3, 4, 5].map((v) => ({ value: v, label: String(v) }));
const STATUS = [
  { value: "active", label: "בארון" },
  { value: "laundry", label: "בכביסה" },
  { value: "archived", label: "לא בשימוש" },
];

function Chips({ options, value, onChange, multi = false }) {
  const isOn = (id) => (multi ? (value ?? []).includes(id) : value === id);
  const toggle = (id) => {
    if (!multi) return onChange(value === id ? null : id);
    const set = new Set(value ?? []);
    set.has(id) ? set.delete(id) : set.add(id);
    onChange([...set]);
  };
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.id} type="button" className="chip press bg-raised" data-on={isOn(o.id)} onClick={() => toggle(o.id)}>
          {o.icon ? `${o.icon} ` : ""}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ColorSwatches({ value, onChange, multi = false, exclude }) {
  const isOn = (id) => (multi ? (value ?? []).includes(id) : value === id);
  return (
    <div className="grid grid-cols-8 gap-2">
      {COLORS.filter((c) => c.id !== exclude).map((c) => (
        <button
          key={c.id}
          type="button"
          title={c.label}
          aria-label={c.label}
          aria-pressed={isOn(c.id)}
          onClick={() => {
            if (!multi) return onChange(value === c.id ? null : c.id);
            const set = new Set(value ?? []);
            set.has(c.id) ? set.delete(c.id) : set.add(c.id);
            onChange([...set]);
          }}
          className={`press aspect-square rounded-full border ${isOn(c.id) ? "ring-[3px] ring-accent ring-offset-2 ring-offset-card" : ""}`}
          style={{ background: c.hex === "conic" ? "conic-gradient(#e53935, #fdd835, #43a047, #1e88e5, #8e24aa, #e53935)" : c.hex }}
        />
      ))}
    </div>
  );
}

// גיליון תיוג / עריכה של פריט. queue = { index, total } כשמתייגים כמה פריטים ברצף
export default function ItemSheet({ item, open, onClose, onSave, onDelete, readOnly, queue }) {
  const [f, setF] = useState(item ?? {});
  const [touched, setTouched] = useState({});
  const [guess, setGuess] = useState(null);
  const [guessing, setGuessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [moreSubs, setMoreSubs] = useState(false);

  useEffect(() => {
    setF(item ?? {});
    setTouched({});
    setGuess(null);
    setMoreSubs(false);
  }, [item?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // זיהוי במכשיר (אם קובץ ההטבעות קיים): מציע סוג ודוגמה לפריט שעוד לא תויג
  useEffect(() => {
    if (!open || readOnly || !item?.image_path || !clothesVisionAvailable || item.subcategory) return;
    let alive = true;
    setGuessing(true);
    (async () => {
      const url = await clothingUrl(item.image_path);
      const blob = url && (await (await fetch(url)).blob());
      const r = blob && (await recognizeClothing(blob));
      if (!alive || !r) return;
      setGuess(r);
      const top = r.subcategory[0];
      setF((p) => {
        if (p.subcategory || !top || top.score < 0.35) return p;
        const pat = r.pattern[0]?.score > 0.5 ? r.pattern[0].key : p.pattern;
        return { ...p, ...defaultsFor(top.key), subcategory: top.key, pattern: pat ?? p.pattern };
      });
    })()
      .catch(() => {})
      .finally(() => alive && setGuessing(false));
    return () => {
      alive = false;
    };
  }, [open, item?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (patch) => setF((p) => ({ ...p, ...patch }));
  const pickSub = (sub) => {
    const d = defaultsFor(sub);
    set({ subcategory: sub, category: d.category ?? f.category, formality: touched.formality ? f.formality : d.formality, warmth: touched.warmth ? f.warmth : d.warmth });
  };
  // תיוג מהיר: רק הסוגים הנפוצים, והשאר תחת "עוד סוגים"
  const allSubs = f.category ? subcategoriesOf(f.category) : [];
  const basicSubs = allSubs.filter((s) => s.basic);
  const showAllSubs = moreSubs || !basicSubs.length || (f.subcategory && !SUB_BY_ID[f.subcategory]?.basic);
  const subs = showAllSubs ? allSubs : basicSubs;
  const ready = f.category && f.subcategory && f.color;
  const showFit = ["top", "bottom", "layer", "outer"].includes(f.category);

  const save = async () => {
    setSaving(true);
    try {
      const patch = {
        name: f.name?.trim() || null,
        category: f.category,
        subcategory: f.subcategory,
        color: f.color,
        color2: f.color2 || null,
        pattern: f.pattern || "solid",
        material: f.material || null,
        fit: f.fit || null,
        formality: f.formality ?? SUB_BY_ID[f.subcategory]?.f ?? 3,
        warmth: f.warmth ?? SUB_BY_ID[f.subcategory]?.w ?? 2,
        tags: f.tags ?? [],
        favorite: !!f.favorite,
        status: f.status === "draft" || !f.status ? "active" : f.status,
      };
      await onSave(patch);
    } finally {
      setSaving(false);
    }
  };

  const title = readOnly ? itemLabel(f) : queue ? `תיוג ${queue.index + 1} מתוך ${queue.total}` : item?.status === "draft" ? "תיוג פריט" : "עריכת פריט";

  return (
    <Sheet
      scrollKey={item?.id}
      open={open}
      onClose={onClose}
      title={title}
      footer={
        readOnly ? null : (
          <div className="flex gap-2">
            <button type="button" className="btn btn-primary h-12 flex-1" disabled={!ready || saving} onClick={save}>
              {saving ? <Loader2 size={18} className="animate-spin" /> : queue && queue.index + 1 < queue.total ? "שמירה והבא" : "שמירה"}
            </button>
            {onDelete && <DeleteButton onConfirm={onDelete} label="" className="h-12 px-4" />}
          </div>
        )
      }
    >
      <div className="space-y-5">
        <div className="flex gap-3 items-start">
          <ItemImage item={f} className="w-28 h-28 shrink-0" />
          <div className="flex-1 min-w-0 space-y-2">
            <Field label="שם (לא חובה)">
              <input className="field" maxLength={80} value={f.name ?? ""} onChange={(e) => set({ name: e.target.value })} placeholder={itemLabel({ ...f, name: null })} disabled={readOnly} />
            </Field>
            {!readOnly && (
              <button type="button" className={`press flex items-center gap-1.5 text-[14px] py-2.5 pe-3 ${f.favorite ? "text-crit" : "text-muted"}`} onClick={() => set({ favorite: !f.favorite })}>
                <Heart size={16} fill={f.favorite ? "currentColor" : "none"} /> פריט אהוב
              </button>
            )}
          </div>
        </div>

        {(guessing || guess) && !readOnly && (
          <div className="rounded-2xl bg-raised p-3 text-[13px]">
            <p className="flex items-center gap-1.5 font-medium mb-2">
              {guessing ? <Loader2 size={14} className="animate-spin" /> : <Wand2 size={14} />} {guessing ? "מזהה מהתמונה..." : "זיהוי מהתמונה"}
            </p>
            {guess && (
              <div className="flex flex-wrap gap-2">
                {guess.subcategory.map((g) => (
                  <button key={g.key} type="button" className="chip press bg-card" data-on={f.subcategory === g.key} onClick={() => pickSub(g.key)}>
                    {SUB_BY_ID[g.key]?.label} · {Math.round(g.score * 100)}%
                  </button>
                ))}
                {guess.pattern[0] && (
                  <button type="button" className="chip press bg-card" data-on={f.pattern === guess.pattern[0].key} onClick={() => set({ pattern: guess.pattern[0].key })}>
                    {PATTERN_BY_ID[guess.pattern[0].key]?.label} · {Math.round(guess.pattern[0].score * 100)}%
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <fieldset disabled={readOnly} className="space-y-5">
          <div>
            <span className="label">סוג</span>
            <Chips options={CATEGORIES} value={f.category} onChange={(c) => (set({ category: c, subcategory: null }), setMoreSubs(false))} />
          </div>
          {subs.length > 0 && (
            <div>
              <span className="label">מה בדיוק</span>
              <Chips options={subs} value={f.subcategory} onChange={(s) => s && pickSub(s)} />
              {!showAllSubs && basicSubs.length < allSubs.length && (
                <button type="button" className="text-[14px] text-accent-text font-medium mt-1 py-2.5 pe-4" onClick={() => setMoreSubs(true)}>
                  + עוד סוגים
                </button>
              )}
            </div>
          )}
          <div>
            <span className="label">צבע עיקרי</span>
            <ColorSwatches value={f.color} onChange={(c) => set({ color: c })} />
          </div>
          <details key={`c2-${item?.id}`} className="group" open={!!f.color2}>
            <summary className="label cursor-pointer list-none">+ צבע משני (לא חובה)</summary>
            <ColorSwatches value={f.color2} onChange={(c) => set({ color2: c })} exclude={f.color} />
          </details>
          <div>
            <span className="label">דוגמה</span>
            <Chips options={PATTERNS} value={f.pattern ?? "solid"} onChange={(p) => set({ pattern: p ?? "solid" })} />
          </div>

          <details key={`more-${item?.id}`} className="group">
            <summary className="label cursor-pointer list-none py-2">+ עוד פרטים: רשמיות, חמימות, גזרה (לא חובה, יש ברירת מחדל לפי הסוג)</summary>
            <div className="space-y-4 mt-2">
              {f.subcategory && (
                <>
              <div>
                <span className="label">רשמיות (1 = ספורט / בית, 5 = אירוע)</span>
                <Segmented value={f.formality} onChange={(v) => (set({ formality: v }), setTouched((t) => ({ ...t, formality: true })))} options={LEVELS} />
              </div>
              <div>
                <span className="label">חמימות (1 = קיצי, 5 = חורף כבד)</span>
                <Segmented value={f.warmth} onChange={(v) => (set({ warmth: v }), setTouched((t) => ({ ...t, warmth: true })))} options={LEVELS} />
              </div>
                </>
              )}

              {showFit && (
                <div>
                  <span className="label">גזרה</span>
                  <Chips options={FITS} value={f.fit} onChange={(v) => set({ fit: v })} />
                </div>
              )}
              {f.material && (
                <p className="text-[13px] text-muted">
                  חומר שנשמר בעבר: {MATERIAL_BY_ID[f.material]?.label ?? f.material} (משפיע על ההתאמה למזג האוויר){" "}
                  {!readOnly && (
                    <button type="button" className="text-accent-text font-medium py-2" onClick={() => set({ material: null })}>
                      הסרה
                    </button>
                  )}
                </p>
              )}
              <div>
                <span className="label">תגיות</span>
                <Chips options={TAGS} value={f.tags} onChange={(v) => set({ tags: v })} multi />
              </div>
            </div>
          </details>

          {item?.status && item.status !== "draft" && (
            <div>
              <span className="label">מצב</span>
              <Segmented value={f.status} onChange={(v) => set({ status: v })} options={STATUS} />
            </div>
          )}
        </fieldset>
        {item?.wear_count > 0 && (
          <p className="text-[13px] text-muted">
            {item.wear_count === 1 ? "נלבש פעם אחת" : `נלבש ${item.wear_count} פעמים`}{item.last_worn_on ? `, לאחרונה ב-${item.last_worn_on.split("-").reverse().join("/")}` : ""}
          </p>
        )}
      </div>
    </Sheet>
  );
}

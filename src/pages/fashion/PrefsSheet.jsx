import { useEffect, useState } from "react";
import { Loader2, MapPin, Shirt } from "lucide-react";
import { toast } from "sonner";
import Sheet from "../../components/Sheet";
import ReminderToggle from "../../components/ReminderToggle";
import { Segmented, Switch } from "../../components/ui";
import { DEFAULT_WEEKLY_OCCASIONS, OCCASIONS, PATTERNS, STYLES, WEEKDAYS_HE, searchCity, seasonFor } from "../../lib/fashion";
import { todayStr, parseDay } from "../../lib/format";
import { ColorSwatches } from "./ItemSheet";

const TREND_W = [
  { value: 0, label: "בלי" },
  { value: 1, label: "רגיל" },
  { value: 2, label: "הרבה" },
];
const ROTATION = [
  { value: 0.5, label: "מעט" },
  { value: 1, label: "רגיל" },
  { value: 2, label: "מקסימום" },
];
const OFFSET = [
  { value: -3, label: "קר לי" },
  { value: -1.5, label: "קצת קר" },
  { value: 0, label: "רגיל" },
  { value: 1.5, label: "קצת חם" },
  { value: 3, label: "חם לי" },
];

// העדפות אישיות לאופנה: מיקום, אירוע לפי יום בשבוע, רגישות לקור, רוטציה, טרנדים, מה לא אוהבים, והתראת בוקר
export default function PrefsSheet({ open, onClose, profile, save }) {
  const [p, setP] = useState(profile);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open) setP(profile);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const weekly = { ...DEFAULT_WEEKLY_OCCASIONS, ...(p.weekly ?? {}) };
  const prefs = p.prefs;
  const setPrefs = (patch) => setP((x) => ({ ...x, prefs: { ...x.prefs, ...patch } }));
  const trends = seasonFor(parseDay(todayStr()));

  const search = async () => {
    if (!query.trim()) return;
    setSearching(true);
    try {
      setResults(await searchCity(query.trim()));
    } catch {
      toast.error("החיפוש נכשל");
    } finally {
      setSearching(false);
    }
  };

  const submit = async () => {
    setSaving(true);
    try {
      await save({ city: p.city, lat: p.lat, lon: p.lon, timezone: p.timezone, weekly, prefs: p.prefs });
      toast.success("ההעדפות נשמרו");
      onClose();
    } catch {
      /* useTable כבר הציג שגיאה */
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="העדפות אופנה"
      footer={
        <button type="button" className="btn btn-primary h-12 w-full" disabled={saving} onClick={submit}>
          {saving ? <Loader2 size={18} className="animate-spin" /> : "שמירה"}
        </button>
      }
    >
      <div className="space-y-6">
        <div className="card bg-raised overflow-hidden">
          <ReminderToggle prefKey="outfit" optIn timeKey="outfit_time" defaultTime="07:30" label="תלבושת כל בוקר" hint="התראה עם התלבושת להיום, מהארון שלך" icon={<Shirt size={19} />} />
        </div>

        <div>
          <span className="label">מיקום (לתחזית)</span>
          <p className="flex items-center gap-1.5 text-[15px] font-medium mb-2">
            <MapPin size={16} /> {p.city}
          </p>
          <div className="flex gap-2">
            <input className="field flex-1" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && search()} placeholder="חיפוש עיר" enterKeyHint="search" />
            <button type="button" className="btn btn-soft h-12 px-4" onClick={search} disabled={searching}>
              {searching ? <Loader2 size={17} className="animate-spin" /> : "חיפוש"}
            </button>
          </div>
          {results.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {results.map((r) => (
                <button
                  key={`${r.lat},${r.lon}`}
                  type="button"
                  className="chip press bg-raised"
                  onClick={() => {
                    setP((x) => ({ ...x, city: r.city, lat: r.lat, lon: r.lon, timezone: r.timezone || "Asia/Jerusalem" }));
                    setResults([]);
                    setQuery("");
                  }}
                >
                  {r.city}
                  {r.admin ? `, ${r.admin}` : ""}
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <span className="label">איך מרגיש לך החום (מזיז את החישוב בכמה מעלות)</span>
          <Segmented value={prefs.tempOffset ?? 0} onChange={(v) => setPrefs({ tempOffset: v })} options={OFFSET} />
        </div>

        <div>
          <span className="label">האירוע הרגיל לכל יום (להתראת הבוקר)</span>
          <div className="card bg-raised divide-y overflow-hidden">
            {WEEKDAYS_HE.map((d, i) => (
              <label key={i} className="flex items-center justify-between px-3 h-12 text-[15px]">
                <span>{d}</span>
                <select className="bg-transparent text-end outline-none font-medium" value={weekly[i]} onChange={(e) => setP((x) => ({ ...x, weekly: { ...weekly, [i]: e.target.value } }))}>
                  {OCCASIONS.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.icon} {o.label}
                    </option>
                  ))}
                  <option value="none">בלי התראה</option>
                </select>
              </label>
            ))}
          </div>
        </div>

        <div>
          <span className="label">הסגנון שלי (עד שניים, לא חובה)</span>
          <div className="flex flex-wrap gap-2">
            {STYLES.map((st) => {
              const chosen = Array.isArray(prefs.style) ? prefs.style : [];
              const on = chosen.includes(st.id);
              return (
                <button
                  key={st.id}
                  type="button"
                  className="chip press bg-raised"
                  data-on={on}
                  title={st.hint}
                  onClick={() => setPrefs({ style: on ? chosen.filter((x) => x !== st.id) : [...chosen, st.id].slice(-2) })}
                >
                  {st.label}
                </button>
              );
            })}
          </div>
          {(Array.isArray(prefs.style) ? prefs.style : []).map((id) => (
            <p key={id} className="text-[13px] text-muted mt-1.5">
              {STYLES.find((x) => x.id === id)?.label}: {STYLES.find((x) => x.id === id)?.hint}
            </p>
          ))}
        </div>

        <div className="card bg-raised divide-y overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-3 min-h-12 py-2 text-[15px]">
            <span>
              מכנס קצר למשרד בימים חמים
              <span className="block text-[13px] text-muted">מ-28° ומעלה, כמו בהרבה חברות הייטק</span>
            </span>
            <Switch on={!!prefs.officeShorts} onChange={(v) => setPrefs({ officeShorts: v })} label="מכנס קצר למשרד" />
          </div>
          <div className="flex items-center justify-between gap-3 px-3 min-h-12 py-2 text-[15px]">
            <span>
              ארוחת שישי צנועה
              <span className="block text-[13px] text-muted">בלי חצאית קצרה ובלי בדים שקופים</span>
            </span>
            <Switch on={!!prefs.shabbatModest} onChange={(v) => setPrefs({ shabbatModest: v })} label="ארוחת שישי צנועה" />
          </div>
        </div>

        <div>
          <span className="label">רוטציה: כמה לדחוף פריטים שלא לבשת מזמן</span>
          <Segmented value={prefs.rotation ?? 1} onChange={(v) => setPrefs({ rotation: v })} options={ROTATION} />
        </div>

        <div>
          <span className="label">כמה להתחשב בטרנדים</span>
          <Segmented value={prefs.trendWeight ?? 1} onChange={(v) => setPrefs({ trendWeight: v })} options={TREND_W} />
        </div>

        <div>
          <span className="label">צבעים שאני לא לובש/ת</span>
          <ColorSwatches multi value={prefs.dislikedColors} onChange={(v) => setPrefs({ dislikedColors: v })} />
        </div>

        <div>
          <span className="label">דוגמאות שאני לא לובש/ת</span>
          <div className="flex flex-wrap gap-2">
            {PATTERNS.filter((x) => x.id !== "solid").map((x) => {
              const on = (prefs.dislikedPatterns ?? []).includes(x.id);
              return (
                <button
                  key={x.id}
                  type="button"
                  className="chip press bg-raised"
                  data-on={on}
                  onClick={() => setPrefs({ dislikedPatterns: on ? prefs.dislikedPatterns.filter((y) => y !== x.id) : [...(prefs.dislikedPatterns ?? []), x.id] })}
                >
                  {x.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="label">מה באופנה עכשיו: {trends.label}</span>
          <ul className="card bg-raised p-3 space-y-1.5 text-[14px]">
            {trends.summary.map((s) => (
              <li key={s} className="flex gap-2">
                <span className="text-accent-text">•</span>
                {s}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Sheet>
  );
}

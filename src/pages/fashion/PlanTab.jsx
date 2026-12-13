import { useEffect, useMemo, useState } from "react";
import { CalendarCheck, Check, Loader2, RefreshCw, Shirt, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Empty, Segmented } from "../../components/ui";
import { toDayStr, parseDay, todayStr } from "../../lib/format";
import { OCCASIONS, OCCASION_BY_ID, OCCASION_WINDOWS, fetchWeather, generateOutfits, occasionForDay, slimWeather, windowTemps } from "../../lib/fashion";
import { ItemTile } from "./ItemImage";
import { WeatherCard } from "./TodayTab";

const COUNTS = [3, 4, 5].map((n) => ({ value: n, label: String(n) }));

const addDays = (day, n) => {
  const d = parseDay(day);
  d.setDate(d.getDate() + n);
  return toDayStr(d);
};

// תכנון קדימה: בוחרים מתי (הערב / מחר / מחרתיים), לאיזה אירוע וכמה הצעות,
// ומקבלים X תלבושות שונות לפי התחזית לשעות האלה. "זה מה שאלבש" שומר את התוכנית, והיא מופיעה ב"היום" באותו יום.
export default function PlanTab({ me, items, outfits, outfitsApi, profile }) {
  const today = todayStr();
  const WHEN = useMemo(
    () => [
      { value: "tonight", label: "הערב", day: today },
      { value: "tomorrow", label: "מחר", day: addDays(today, 1) },
      { value: "after", label: "מחרתיים", day: addDays(today, 2) },
    ],
    [today]
  );
  const [when, setWhen] = useState("tonight");
  const day = WHEN.find((w) => w.value === when).day;
  const defaultOcc = (w, d) => {
    if (w === "tonight") return "dinner";
    const o = occasionForDay(d, profile.weekly ?? undefined);
    return OCCASION_BY_ID[o] ? o : "casual";
  };
  const [occasion, setOccasion] = useState("dinner");
  const [count, setCount] = useState(3);
  const [attempt, setAttempt] = useState(0);
  const [weather, setWeather] = useState(null);
  const [weatherState, setWeatherState] = useState("loading");
  const [saving, setSaving] = useState(null);

  const pickWhen = (w) => {
    setWhen(w);
    setOccasion(defaultOcc(w, WHEN.find((x) => x.value === w).day));
    setAttempt(0);
  };

  useEffect(() => {
    let alive = true;
    setWeatherState("loading");
    fetchWeather({ lat: profile.lat, lon: profile.lon, timezone: profile.timezone, date: day })
      .then((w) => alive && (setWeather(w.date === day ? w : null), setWeatherState(w.date === day ? "ok" : "error")))
      .catch(() => alive && setWeatherState("error"));
    return () => {
      alive = false;
    };
  }, [day, profile.lat, profile.lon, profile.timezone]);

  const active = useMemo(() => items.filter((i) => i.status === "active"), [items]);
  // התוכניות של אותו יום לא נחשבות "הוצעו לאחרונה", אחרת התלבושת שנשמרה נעלמת מהרשימה מיד אחרי השמירה
  const history = useMemo(() => outfits.filter((o) => !(o.source === "plan" && o.for_date === day)), [outfits, day]);
  const planned = outfits.find((o) => o.for_date === day && o.source === "plan" && o.status === "suggested" && o.occasion === occasion);
  const otherPlans = outfits.filter((o) => o.for_date === day && o.source === "plan" && o.status === "suggested" && o.occasion !== occasion);
  const result = useMemo(
    () =>
      generateOutfits(active, {
        occasion,
        weather,
        today: day,
        history,
        prefs: profile.prefs,
        seed: `${me}|plan|${attempt}`,
        count,
        ignoreToday: true,
      }),
    [active, occasion, weather, day, history, profile.prefs, me, attempt, count]
  );
  const temps = weather ? windowTemps(weather, OCCASION_WINDOWS[occasion]?.window) : null;

  const choose = async (o, i) => {
    setSaving(i);
    const row = {
      for_date: day,
      occasion,
      item_ids: o.items.map((x) => x.id),
      extra_item_id: o.extra?.item.id ?? null,
      status: "suggested",
      reasons: o.reasons,
      weather: weather ? slimWeather(weather) : null,
    };
    try {
      if (planned) await outfitsApi.update(planned.id, row);
      else await outfitsApi.create({ ...row, user_id: me, source: "plan" });
      toast.success(`נשמר ל${OCCASION_BY_ID[occasion]?.label}, ${WHEN.find((w) => w.value === when).label}. יחכה לך בטאב "היום"`);
    } catch {
      /* useTable כבר הציג שגיאה */
    } finally {
      setSaving(null);
    }
  };

  if (!active.length)
    return <Empty icon={<Shirt size={28} />} title="הארון עוד ריק" text="אחרי שמתייגים כמה בגדים, אפשר לתכנן כאן תלבושות לערב ולימים הקרובים" />;

  const keyOf = (o) => o.items.map((x) => x.id).join();
  const plannedKey = planned?.item_ids.join();
  const byId = new Map(active.map((i) => [i.id, i]));
  const plannedOutfit =
    planned && !result.outfits.some((o) => keyOf(o) === plannedKey)
      ? {
          items: planned.item_ids.map((id) => byId.get(id)).filter(Boolean),
          extra: byId.get(planned.extra_item_id) ? { item: byId.get(planned.extra_item_id), reason: "לקחת איתך" } : null,
          reasons: planned.reasons ?? [],
        }
      : null;
  const list = plannedOutfit?.items.length ? [plannedOutfit, ...result.outfits.slice(0, count - 1)] : result.outfits;
  const occ = OCCASION_BY_ID[occasion];
  const whenLabel = WHEN.find((w) => w.value === when).label;

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Segmented value={when} onChange={pickWhen} options={WHEN} className="flex-1 min-w-0" />
        <Segmented value={count} onChange={setCount} options={COUNTS} className="w-[124px] shrink-0" />
      </div>
      {otherPlans.length > 0 && (
        <p className="text-[13px] text-muted px-1">
          כבר תכננת ל{whenLabel}: {otherPlans.map((o) => `${OCCASION_BY_ID[o.occasion]?.icon} ${OCCASION_BY_ID[o.occasion]?.label}`).join(", ")}
        </p>
      )}
      <WeatherCard weather={weather} state={weatherState} temps={temps} city={profile.city} when={whenLabel} />

      <div className="hscroll -mx-4 px-4">
        {OCCASIONS.filter((o) => when !== "tonight" || o.evening || o.id === "casual" || o.id === "workout").map((o) => (
          <button key={o.id} type="button" className="chip press shrink-0" data-on={occasion === o.id} onClick={() => (setOccasion(o.id), setAttempt(0))}>
            {o.icon} {o.label}
          </button>
        ))}
      </div>


      {result.warnings.length > 0 && (
        <div className="rounded-2xl bg-raised p-3 space-y-1">
          {result.warnings.map((w) => (
            <p key={w} className="text-[13px]">
              ⚠️ {w}
            </p>
          ))}
        </div>
      )}

      {result.outfits.length === 0 ? (
        <p className="card p-5 text-center text-[14px] text-muted">אין מספיק פריטים מתאימים ל{occ?.label}</p>
      ) : (
        <>
          <p className="text-[14px] text-muted px-1">
            {list.length < count
              ? `מצאתי ${list.length} תלבושות שונות באמת ל${occ?.label} (${whenLabel}). עם עוד בגדים בארון יהיו יותר`
              : `${list.length} תלבושות ל${occ?.label}, ${whenLabel}`}
          </p>
          {list.map((o, i) => {
            const isPlanned = plannedKey === keyOf(o);
            return (
              <div key={keyOf(o)} className={`card p-4 ${isPlanned ? "ring-2 ring-accent" : ""}`}>
                <p className="text-[15px] font-semibold mb-3">{isPlanned ? "✓ התוכנית שלך" : i === 0 ? "ההמלצה" : `אפשרות ${i + 1}`}</p>
                <div className="grid grid-cols-3 gap-2">
                  {o.items.map((it) => (
                    <ItemTile key={it.id} item={it} />
                  ))}
                  {o.extra && <ItemTile item={o.extra.item} badge="לקחת איתך" dashed />}
                </div>
                <ul className="mt-3 space-y-1">
                  {o.extra && (
                    <li className="flex gap-2 text-[13px]">
                      <span>🧥</span>
                      {o.extra.reason}
                    </li>
                  )}
                  {o.reasons.slice(0, 3).map((r) => (
                    <li key={r} className="flex gap-2 text-[13px] text-muted">
                      <Sparkles size={13} className="mt-1 shrink-0 text-accent-text" />
                      {r}
                    </li>
                  ))}
                </ul>
                <button type="button" className={`btn h-11 w-full mt-3 ${isPlanned ? "btn-soft" : "btn-primary"}`} disabled={saving !== null || isPlanned} onClick={() => choose(o, i)}>
                  {saving === i ? <Loader2 size={17} className="animate-spin" /> : isPlanned ? <Check size={17} /> : <CalendarCheck size={17} />}
                  {isPlanned ? "זו התוכנית" : "זה מה שאלבש"}
                </button>
              </div>
            );
          })}
          <button type="button" className="btn btn-soft h-11 w-full" onClick={() => setAttempt((a) => a + 1)}>
            <RefreshCw size={16} /> הצעות אחרות
          </button>
        </>
      )}
    </div>
  );
}

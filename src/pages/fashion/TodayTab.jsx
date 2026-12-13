import { useEffect, useMemo, useState } from "react";
import { Check, Loader2, RefreshCw, Shirt, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Empty, SectionTitle } from "../../components/ui";
import { todayStr } from "../../lib/format";
import { OCCASIONS, OCCASION_BY_ID, OCCASION_WINDOWS, fetchWeather, generateOutfits, itemLabel, occasionForDay, slimWeather, slotOf, wearOutfit, weatherText, windowTemps } from "../../lib/fashion";
import { ItemImage, ItemTile } from "./ItemImage";

// "היום": תלבושת לפי אירוע ומזג אוויר. "אחלה" רושם שנלבשה (לרוטציה), "משהו אחר" מחליף את העליון.
export default function TodayTab({ me, items, outfits, itemsApi, outfitsApi, profile, pushedId, goCloset }) {
  const today = todayStr();
  const active = useMemo(() => items.filter((i) => i.status === "active"), [items]);
  // ההצעה מהתראת הבוקר: לפי ?outfit=, או ההצעה של היום גם כשנכנסים בלי ללחוץ על ההתראה
  // תוכנית מטאב "תכנון" קודמת להצעת הבוקר. תוכנית לערב תופסת את המסך רק מ-15:00; לפני כן היא כרטיס קטן למטה
  const todays = outfits.filter((o) => o.for_date === today && o.status === "suggested");
  const isEvening = (o) => OCCASION_BY_ID[o.occasion]?.evening;
  const afternoon = new Date().getHours() >= 15;
  const plans = todays.filter((o) => o.source === "plan");
  const activePlan = plans.find((o) => !isEvening(o)) ?? (afternoon ? plans.find(isEvening) : null);
  const laterPlan = activePlan ? null : plans.find(isEvening);
  const pushed = pushedId ? todays.find((o) => o.id === pushedId) : activePlan ?? todays.find((o) => o.source === "push");
  // תוכנית לערב פעילה: מה שנלבש בבוקר לא מסתיר אותה
  const wornToday = outfits.find(
    (o) => o.for_date === today && o.status === "worn" && !(pushed?.source === "plan" && isEvening(pushed) && o.occasion !== pushed.occasion)
  );

  const [occasion, setOccasion] = useState(() => {
    const o = pushed?.occasion ?? occasionForDay(today, profile.weekly ?? undefined);
    return OCCASION_BY_ID[o] ? o : "casual"; // "none" = בלי התראה באותו יום; במסך מציגים יום-יום
  });
  const [weather, setWeather] = useState(null);
  const [weatherState, setWeatherState] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  const [excluded, setExcluded] = useState([]);
  const [locked, setLocked] = useState([]);
  const [sel, setSel] = useState(0);
  const [usePushed, setUsePushed] = useState(Boolean(pushed));
  const [changing, setChanging] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    setWeatherState("loading");
    fetchWeather({ lat: profile.lat, lon: profile.lon, timezone: profile.timezone })
      .then((w) => alive && (setWeather(w), setWeatherState("ok")))
      .catch(() => alive && setWeatherState("error"));
    return () => {
      alive = false;
    };
  }, [profile.lat, profile.lon, profile.timezone]);

  const result = useMemo(
    () =>
      generateOutfits(active, {
        occasion,
        weather,
        today,
        history: outfits,
        prefs: profile.prefs,
        lockedIds: locked,
        excludeIds: excluded,
        seed: `${me}|${attempt}`,
        count: 3,
        ignoreToday: true,
      }),
    [active, occasion, weather, today, outfits, profile.prefs, locked, excluded, me, attempt]
  );

  // ההצעה מהתראת הבוקר: אותם פריטים ונימוקים שנשלחו
  const pushedOutfit = useMemo(() => {
    if (!pushed || !usePushed) return null;
    const its = pushed.item_ids.map((id) => items.find((i) => i.id === id)).filter(Boolean);
    if (!its.length) return null;
    const extra = items.find((i) => i.id === pushed.extra_item_id);
    return { items: its, reasons: pushed.reasons ?? [], extra: extra ? { item: extra, reason: "לקחת איתך" } : null };
  }, [pushed, usePushed, items]);

  const outfit = pushedOutfit ?? result.outfits[sel] ?? result.outfits[0];
  const occ = OCCASION_BY_ID[occasion];
  const temps = weather ? windowTemps(weather, OCCASION_WINDOWS[occasion]?.window) : null;

  // נעילה אחת לכל חלק בתלבושת (שתי חולצות נעולות = אין צירוף אפשרי)
  const toggleLock = (it) =>
    setLocked((l) => {
      if (l.includes(it.id)) return l.filter((x) => x !== it.id);
      const slot = slotOf(it);
      return [...l.filter((id) => slotOf(items.find((x) => x.id === id) ?? {}) !== slot), it.id];
    });

  const pickOccasion = (id) => {
    setOccasion(id);
    setUsePushed(false);
    setSel(0);
    setExcluded([]);
    setLocked([]);
  };

  const another = async () => {
    if (!outfit) return;
    // נרשם כ"נדחה" - המנוע לומד מזה, והעליון / השמלה לא יוצעו שוב היום
    const main = outfit.items.find((i) => i.category === "top" || i.category === "onepiece");
    try {
      if (pushedOutfit && pushed) await outfitsApi.update(pushed.id, { status: "rejected" });
      else await outfitsApi.create({ user_id: me, for_date: today, occasion, item_ids: outfit.items.map((i) => i.id), status: "rejected", source: "app", reasons: outfit.reasons });
    } catch {}
    setUsePushed(false);
    if (main && !locked.includes(main.id)) setExcluded((x) => [...x, main.id]);
    setAttempt((a) => a + 1);
    setSel(0);
  };

  const wear = async () => {
    if (!outfit) return;
    setBusy(true);
    try {
      await wearOutfit({
        outfit,
        existingId: (pushedOutfit && pushed?.id) || (changing && wornToday?.id) || null,
        occasion,
        weather: weather && slimWeather(weather),
        userId: me,
        outfitsApi,
        itemsApi,
        items,
        outfits,
      });
      setChanging(false);
      toast.success("נרשם, שיהיה יום מוצלח 👌");
    } catch {
      /* useTable כבר הציג שגיאה */
    } finally {
      setBusy(false);
    }
  };

  if (!active.length)
    return (
      <Empty
        icon={<Shirt size={28} />}
        title="הארון עוד ריק"
        text="מצלמים את הבגדים, מתייגים בכמה נגיעות, ומכאן מקבלים תלבושת כל בוקר"
        action={
          <button type="button" className="btn btn-primary h-11 px-5" onClick={goCloset}>
            לארון
          </button>
        }
      />
    );

  return (
    <div className="space-y-4">
      <WeatherCard weather={weather} state={weatherState} temps={temps} city={profile.city} />

      <div className="hscroll -mx-4 px-4">
        {OCCASIONS.map((o) => (
          <button key={o.id} type="button" className="chip press shrink-0" data-on={occasion === o.id} onClick={() => pickOccasion(o.id)}>
            {o.icon} {o.label}
          </button>
        ))}
      </div>

      {wornToday && !changing ? (
        <WornCard outfit={wornToday} items={items} onChange={() => setChanging(true)} />
      ) : !outfit ? (
        <div className="card p-5 text-center space-y-2">
          <p className="font-semibold">{excluded.length > 0 ? `עברנו על כל האפשרויות ל${occ?.label}` : `אין מספיק פריטים ל${occ?.label}`}</p>
          {result.warnings.map((w) => (
            <p key={w} className="text-[14px] text-muted">
              {w}
            </p>
          ))}
          {excluded.length > 0 || locked.length > 0 ? (
            <button
              type="button"
              className="btn btn-soft h-10 px-4 mt-2"
              onClick={() => {
                setExcluded([]);
                setLocked([]);
                setSel(0);
              }}
            >
              להתחיל מחדש
            </button>
          ) : (
            <button type="button" className="btn btn-soft h-10 px-4 mt-2" onClick={goCloset}>
              הוספת בגדים
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[15px] font-semibold">
                {occ?.icon} {pushedOutfit ? (pushed.source === "plan" ? "התוכנית שלך" : "ההצעה מהבוקר") : `תלבושת ל${occ?.label}`}
              </p>
              {locked.length > 0 && (
                <button type="button" className="text-[13px] text-accent-text font-medium py-2.5 ps-3" onClick={() => setLocked([])}>
                  ביטול נעילות
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {outfit.items.map((it) => (
                <ItemTile
                  key={it.id}
                  item={it}
                  locked={locked.includes(it.id)}
                  onLock={pushedOutfit ? undefined : () => toggleLock(it)}
                />
              ))}
              {outfit.extra && <ItemTile item={outfit.extra.item} badge="לקחת איתך" dashed />}
            </div>

            {!pushedOutfit && result.warnings.length > 0 && (
              <div className="mt-3 rounded-2xl bg-raised p-3 space-y-1">
                {result.warnings.map((w) => (
                  <p key={w} className="text-[13px]">
                    ⚠️ {w}
                  </p>
                ))}
              </div>
            )}

            <ul className="mt-4 space-y-1.5">
              {outfit.extra && outfit.extra.reason !== "לקחת איתך" && (
                <li className="flex gap-2 text-[14px]">
                  <span>🧥</span>
                  {outfit.extra.reason}
                </li>
              )}
              {outfit.reasons.map((r) => (
                <li key={r} className="flex gap-2 text-[14px] text-muted">
                  <Sparkles size={14} className="mt-1 shrink-0 text-accent-text" />
                  {r}
                </li>
              ))}
            </ul>

            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 mt-4">
              <button type="button" className="btn btn-primary h-12 min-w-0 px-3" disabled={busy} onClick={wear}>
                {busy ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} strokeWidth={2.6} />} <span className="truncate">לובש/ת את זה</span>
              </button>
              <button type="button" className="btn btn-soft h-12 px-3" disabled={busy} onClick={another} aria-label="משהו אחר">
                <RefreshCw size={17} /> <span className="hidden min-[360px]:inline">משהו אחר</span>
              </button>
            </div>
            {!pushedOutfit && <p className="text-[12px] text-muted mt-2 text-center">נגיעה במנעול על פריט = לבנות את התלבושת סביבו</p>}
          </div>

          {!pushedOutfit && result.outfits.length > 1 && (
            <>
              <SectionTitle>עוד אפשרויות</SectionTitle>
              <div className="space-y-2">
                {result.outfits.map((o, i) =>
                  i === sel ? null : (
                    <button key={i} type="button" className="card press w-full p-3 flex items-center gap-2" onClick={() => setSel(i)}>
                      <div className="flex -space-x-2 space-x-reverse">
                        {o.items.map((it) => (
                          <ItemImage key={it.id} item={it} className="w-12 h-12 border-2 border-card" rounded="rounded-xl" />
                        ))}
                      </div>
                      <span className="flex-1 text-start text-[13px] text-muted line-clamp-2">{o.items.map(itemLabel).join(" · ")}</span>
                    </button>
                  )
                )}
              </div>
            </>
          )}
        </>
      )}

      {laterPlan && <LaterPlanCard plan={laterPlan} items={items} />}
    </div>
  );
}

// תוכנית לערב שנשמרה בטאב "תכנון": בבוקר רק תזכורת קטנה, מ-15:00 היא התלבושת הראשית
function LaterPlanCard({ plan, items }) {
  const its = plan.item_ids.map((id) => items.find((i) => i.id === id)).filter(Boolean);
  const occ = OCCASION_BY_ID[plan.occasion];
  return (
    <div className="card p-3 flex items-center gap-3">
      <div className="flex -space-x-2 space-x-reverse shrink-0">
        {its.slice(0, 4).map((it) => (
          <ItemImage key={it.id} item={it} className="w-11 h-11 border-2 border-card" rounded="rounded-xl" />
        ))}
      </div>
      <div className="min-w-0">
        <p className="text-[14px] font-semibold">
          {occ?.icon} הערב: התוכנית שלך ל{occ?.label}
        </p>
        <p className="text-[12px] text-muted truncate">{its.map(itemLabel).join(" · ")}</p>
      </div>
    </div>
  );
}

export function WeatherCard({ weather, state, temps, city, when }) {
  if (state === "loading") return <div className="skeleton h-[74px]" />;
  if (state === "error" || !weather)
    return <p className="card p-4 text-[14px] text-muted">אין תחזית כרגע. התלבושת מחושבת בלי מזג אוויר.</p>;
  return (
    <div className="card p-4 flex items-center gap-3">
      <span className="text-[34px] leading-none">{weather.icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-semibold truncate">
          {when ? `${when} · ` : ""}
          {city} · {weather.label}
        </p>
        <p className="text-[13px] text-muted truncate">{weatherText(weather).split(" · ").slice(1).join(" · ")}</p>
      </div>
      {temps && (
        <div className="text-end">
          <p className="num text-[26px] font-bold leading-none">{Math.round(temps.main)}°</p>
          <p className="text-[11px] text-muted mt-1">מורגש</p>
        </div>
      )}
    </div>
  );
}

function WornCard({ outfit, items, onChange }) {
  const its = outfit.item_ids.map((id) => items.find((i) => i.id === id)).filter(Boolean);
  return (
    <div className="card p-4">
      <p className="text-[15px] font-semibold mb-3">✓ היום לבשת ({OCCASION_BY_ID[outfit.occasion]?.label})</p>
      <div className="grid grid-cols-3 gap-2">
        {its.map((it) => (
          <ItemTile key={it.id} item={it} />
        ))}
      </div>
      <button type="button" className="btn btn-soft h-11 w-full mt-4" onClick={onChange}>
        החלפתי, להציע משהו אחר
      </button>
    </div>
  );
}

// אופנה: עזרים למסך (תמונות בגדים, העדפות, "לבשתי"). המנוע עצמו משותף עם פונקציית notify:
// supabase/functions/_shared/wardrobe/*
import { useEffect, useState } from "react";
import { supabase, isDemoMode } from "./supabase";
import { table } from "./db";
import { compressImage } from "./images";
import { todayStr } from "./format";

export * from "../../supabase/functions/_shared/wardrobe/taxonomy.js";
export { generateOutfits, closetStats, occasionForDay, slotOf, daysBetween } from "../../supabase/functions/_shared/wardrobe/engine.js";
export { fetchWeather, searchCity, weatherText, windowTemps, DEFAULT_LOCATION } from "../../supabase/functions/_shared/wardrobe/weather.js";
export { seasonFor, TREND_PROFILES } from "../../supabase/functions/_shared/wardrobe/trends.js";
export { STYLES, STYLE_BY_ID } from "../../supabase/functions/_shared/wardrobe/styles.js";

const BUCKET = "wardrobe";

// ---------- תמונות ----------

/** כיווץ, העלאה לתיקייה של המשתמש, ומחזיר את הנתיב. במצב הדגמה: תמונה קטנה כ-data URL. */
export async function uploadClothingPhoto(userId, file) {
  if (isDemoMode) {
    const small = await compressImage(file, 420, 0.8);
    return await new Promise((res) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.readAsDataURL(small);
    });
  }
  const blob = await compressImage(file, 1200, 0.85);
  // רק תמונה שעברה כיווץ מחדש (בלי EXIF / מיקום GPS). אם הדפדפן לא הצליח לפענח - לא מעלים את המקור
  if (blob === file) throw new Error("לא הצלחנו לעבד את התמונה. נסו לצלם שוב או לבחור תמונה אחרת");
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw error;
  return path;
}

export async function removeClothingPhoto(path) {
  if (!path || isDemoMode || path.startsWith("data:")) return;
  await supabase.storage.from(BUCKET).remove([path]);
}

// כתובות חתומות: נטענות בקבוצות ונשמרות לשעה
const urlCache = new Map();
const pending = new Map();
let batchTimer = null;

function flush() {
  batchTimer = null;
  const paths = [...pending.keys()];
  const waiters = new Map(pending);
  pending.clear();
  supabase.storage
    .from(BUCKET)
    .createSignedUrls(paths, 3600)
    .then(({ data }) => {
      for (const row of data ?? []) {
        if (row.signedUrl) urlCache.set(row.path, { url: row.signedUrl, expires: Date.now() + 3500_000 });
      }
      for (const [p, fns] of waiters) fns.forEach((fn) => fn(urlCache.get(p)?.url ?? null));
    })
    .catch(() => {
      for (const fns of waiters.values()) fns.forEach((fn) => fn(null));
    });
}

export function clothingUrl(path) {
  if (!path) return Promise.resolve(null);
  if (path.startsWith("data:")) return Promise.resolve(path);
  if (/^https?:/i.test(path)) return Promise.resolve(null); // רק תמונות מהבאקט שלנו, לא כתובות חיצוניות
  const hit = urlCache.get(path);
  if (hit && hit.expires > Date.now()) return Promise.resolve(hit.url);
  return new Promise((resolve) => {
    pending.set(path, [...(pending.get(path) ?? []), resolve]);
    batchTimer ??= setTimeout(flush, 30);
  });
}

export function useClothingUrl(path) {
  const [url, setUrl] = useState(() => (path?.startsWith("data:") ? path : urlCache.get(path)?.url ?? null));
  useEffect(() => {
    let alive = true;
    clothingUrl(path).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [path]);
  return url;
}

// ---------- העדפות ----------

export const DEFAULT_PREFS = { trendWeight: 1, rotation: 1, tempOffset: 0, dislikedColors: [], dislikedPatterns: [] };

export function profileFor(rows, userId) {
  const p = rows.find((r) => r.user_id === userId);
  return {
    city: "תל אביב",
    lat: 32.0853,
    lon: 34.7818,
    timezone: "Asia/Jerusalem",
    weekly: null,
    ...p,
    prefs: { ...DEFAULT_PREFS, ...(p?.prefs ?? {}) },
  };
}

export const saveProfile = (userId, patch) => table("fashion_profiles").upsert({ user_id: userId, ...patch }, "user_id");

// ---------- לבשתי ----------

/**
 * רושם שהתלבושת נלבשה היום: מעדכן/יוצר את רשומת התלבושת, ומעדכן לכל פריט מונה ותאריך אחרון.
 * outfitsApi / itemsApi = הפעולות מ-useTable (כדי שהמסך יתעדכן מיד).
 */
export async function wearOutfit({ outfit, existingId, occasion, weather, userId, outfitsApi, itemsApi, items, outfits = [] }) {
  const day = todayStr();
  const ids = outfit.items.map((i) => i.id);
  const row = { for_date: day, occasion, item_ids: ids, extra_item_id: outfit.extra?.item.id ?? null, status: "worn", reasons: outfit.reasons, weather: weather ? slimWeather(weather) : null };
  // החלפת תלבושת שכבר נרשמה: הפריטים שירדו ממנה לא נחשבים כנלבשו היום
  const old = existingId && outfits.find((o) => o.id === existingId);
  // קודם התלבושת, ורק אחריה המונים: אם השמירה נכשלה, המונים לא זזים
  if (existingId) await outfitsApi.update(existingId, row);
  else await outfitsApi.create({ ...row, user_id: userId, source: "app" });
  if (old?.status === "worn") await unwearItems(old, (old.item_ids ?? []).filter((id) => !ids.includes(id)), { outfits, items, itemsApi });
  for (const id of ids) {
    const it = items.find((x) => x.id === id);
    if (!it || it.last_worn_on === day) continue;
    await itemsApi.update(id, { wear_count: (it.wear_count ?? 0) + 1, last_worn_on: day });
  }
}

/** ביטול "נלבש" לפריטים של תלבושת (החלפה או מחיקה מההיסטוריה): מונה -1 ותאריך הלבישה הקודם. */
export async function unwearItems(outfit, ids, { outfits, items, itemsApi }) {
  for (const id of ids) {
    const it = items.find((x) => x.id === id);
    if (!it) continue;
    const patch = { wear_count: Math.max(0, (it.wear_count ?? 0) - 1) };
    if (it.last_worn_on === outfit.for_date) {
      const prev = outfits
        .filter((o) => o.id !== outfit.id && o.status === "worn" && o.item_ids?.includes(id) && o.for_date <= outfit.for_date)
        .map((o) => o.for_date)
        .sort()
        .pop();
      patch.last_worn_on = prev ?? null;
    }
    await itemsApi.update(id, patch);
  }
}

export function slimWeather(w) {
  const { hours, ...rest } = w;
  return rest;
}

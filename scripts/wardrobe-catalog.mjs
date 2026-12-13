// קטלוג הארון מחוץ לאפליקציה: מורידים את הפריטים שצולמו ועוד לא תויגו (status=draft),
// מסתכלים על התמונות (Claude או בן אדם), וכותבים את התיוג בחזרה בבת אחת.
//
//   node scripts/wardrobe-catalog.mjs pull [תיקייה]       -> <תיקייה>/<id>.jpg + drafts.json (ברירת מחדל wardrobe-drafts/, ב-.gitignore)
//   node scripts/wardrobe-catalog.mjs apply tags.json      -> מעדכן את הפריטים והופך אותם לפעילים
//   node scripts/wardrobe-catalog.mjs vocab                -> רשימת הסוגים / הצבעים / הדוגמאות המותרים
//
// tags.json: [{ "id": "...", "subcategory": "tshirt", "color": "white", "color2": null, "pattern": "solid", "name": null }]
// category, formality ו-warmth נגזרים מהסוג. מפתח: SUPABASE_SERVICE_KEY (service role / secret) - רק בסביבה, לעולם לא ב-VITE_*.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { COLOR_BY_ID, COLORS, FIT_BY_ID, PATTERN_BY_ID, PATTERNS, SUB_BY_ID, SUBCATEGORIES, defaultsFor } from "../supabase/functions/_shared/wardrobe/taxonomy.js";

const URL_ = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_KEY || "";
const headers = { apikey: KEY, authorization: `Bearer ${KEY}`, "content-type": "application/json" };

async function api(path, init = {}) {
  const res = await fetch(`${URL_}${path}`, { ...init, headers: { ...headers, ...init.headers } });
  if (!res.ok) throw new Error(`${init.method ?? "GET"} ${path}: ${res.status} ${await res.text()}`);
  return res;
}

async function pull(dir = "wardrobe-drafts") {
  await mkdir(dir, { recursive: true });
  const drafts = await (await api("/rest/v1/wardrobe_items?status=eq.draft&select=id,user_id,image_path,color,color2,created_at&order=created_at")).json();
  const people = await (await api("/rest/v1/profiles?select=user_id,name")).json().catch(() => []);
  const nameOf = new Map(people.map((p) => [p.user_id, p.name]));
  const out = [];
  for (const d of drafts) {
    const file = `${d.id}.jpg`;
    // רק נתיב בתיקייה של הבעלים בבאקט (בלי ../ או כתובות אחרות), כי הבקשה יוצאת עם מפתח השירות
    const safe = typeof d.image_path === "string" && new RegExp(`^${d.user_id}/[A-Za-z0-9._-]+\\.(jpe?g|png|webp)$`).test(d.image_path) && !d.image_path.includes("..");
    if (d.image_path && !safe) console.warn(`מדלג על נתיב חשוד: ${d.id}`);
    if (safe) {
      const img = await api(`/storage/v1/object/wardrobe/${d.image_path}`);
      await writeFile(join(dir, file), Buffer.from(await img.arrayBuffer()));
    }
    out.push({ id: d.id, owner: nameOf.get(d.user_id) ?? d.user_id, file: safe ? file : null, detected_color: d.color, detected_color2: d.color2 });
  }
  await writeFile(join(dir, "drafts.json"), JSON.stringify(out, null, 2));
  console.log(`${out.length} פריטים לתיוג -> ${dir}/`);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const level = (v) => v == null || (Number.isInteger(v) && v >= 1 && v <= 5);

// הכל נבדק מראש מול הטקסונומיה ומגבלות הטבלה, כדי שלא ייכשל באמצע
function validate(t) {
  const errs = [];
  if (!t || typeof t !== "object") return ["שורה לא תקינה"];
  if (!UUID.test(t.id ?? "")) errs.push("id חסר או לא תקין");
  if (t.fit && !FIT_BY_ID[t.fit]) errs.push(`גזרה לא מוכרת: ${t.fit}`);
  if (!level(t.formality)) errs.push(`רשמיות צריכה להיות 1-5: ${t.formality}`);
  if (!level(t.warmth)) errs.push(`חמימות צריכה להיות 1-5: ${t.warmth}`);
  if (t.name != null && (typeof t.name !== "string" || t.name.length > 80)) errs.push("שם עד 80 תווים");
  if (!SUB_BY_ID[t.subcategory]) errs.push(`סוג לא מוכר: ${t.subcategory}`);
  if (!COLOR_BY_ID[t.color]) errs.push(`צבע לא מוכר: ${t.color}`);
  if (t.color2 && !COLOR_BY_ID[t.color2]) errs.push(`צבע משני לא מוכר: ${t.color2}`);
  if (t.pattern && !PATTERN_BY_ID[t.pattern]) errs.push(`דוגמה לא מוכרת: ${t.pattern}`);
  return errs;
}

async function apply(file) {
  const tags = JSON.parse(await readFile(file, "utf8"));
  if (!Array.isArray(tags)) throw new Error("הקובץ צריך להכיל מערך");
  const bad = tags.map((t) => [t?.id, validate(t)]).filter(([, e]) => e.length);
  const seen = new Set();
  for (const t of tags) if (seen.has(t?.id)) bad.push([t.id, ["id כפול בקובץ"]]); else seen.add(t?.id);
  if (bad.length) {
    for (const [id, e] of bad) console.error(id, e.join(", "));
    throw new Error(`${bad.length} שורות לא תקינות, לא עודכן כלום`);
  }
  let n = 0;
  const skipped = [];
  for (const t of tags) {
    const d = defaultsFor(t.subcategory);
    const patch = {
      category: d.category,
      subcategory: t.subcategory,
      color: t.color,
      color2: t.color2 ?? null,
      pattern: t.pattern ?? "solid",
      formality: t.formality ?? d.formality,
      warmth: t.warmth ?? d.warmth,
      ...(t.name ? { name: t.name } : {}),
      ...(t.fit ? { fit: t.fit } : {}),
      status: "active",
    };
    // רק פריט שעדיין טיוטה: אם תויג בינתיים באפליקציה, לא דורסים
    let res;
    try {
      res = await api(`/rest/v1/wardrobe_items?id=eq.${encodeURIComponent(t.id)}&status=eq.draft&select=id`, {
        method: "PATCH",
        body: JSON.stringify(patch),
        headers: { prefer: "return=representation" },
      });
    } catch (e) {
      console.error(`נעצר ב-${t.id}. עודכנו עד כאן ${n} פריטים (אפשר להריץ שוב: מה שכבר עודכן ידולג)`);
      throw e;
    }
    if ((await res.json()).length) n++;
    else skipped.push(t.id);
  }
  console.log(`עודכנו ${n} פריטים`);
  if (skipped.length) console.log(`דולגו ${skipped.length} (לא קיימים או כבר תויגו באפליקציה): ${skipped.join(", ")}`);
}

function vocab() {
  console.log("סוגים:", SUBCATEGORIES.map((s) => `${s.id}=${s.label}`).join(", "));
  console.log("צבעים:", COLORS.map((c) => `${c.id}=${c.label}`).join(", "));
  console.log("דוגמאות:", PATTERNS.map((p) => `${p.id}=${p.label}`).join(", "));
}

const [cmd, arg] = process.argv.slice(2);
if (cmd !== "vocab" && (!KEY || !URL_)) {
  console.error("חסרים SUPABASE_URL ו-SUPABASE_SERVICE_KEY");
  process.exit(1);
}
const run = { pull: () => pull(arg), apply: () => apply(arg), vocab }[cmd];
if (!run) {
  console.error("שימוש: pull [dir] | apply tags.json | vocab");
  process.exit(1);
}
await run();

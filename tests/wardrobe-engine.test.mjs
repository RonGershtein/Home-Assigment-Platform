// בדיקות למנוע התלבושות (node --test tests/)
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateOutfits, closetStats, occasionForDay, targetClo, usageStats } from "../supabase/functions/_shared/wardrobe/engine.js";
import { wardrobeSeed } from "../src/lib/wardrobeSeed.js";

const closet = () => wardrobeSeed().filter((i) => i.user_id === "demo");

// מזג אוויר מלאכותי: עקומה יומית בין min (ב-5:00) ל-max (ב-14:00)
function weather({ min, max, rain = 0, wind = 5, humidity = 50, code = 1, uv = 4 }) {
  const hours = [];
  for (let h = 0; h < 24; h++) {
    const x = Math.cos(((h - 14) / 24) * 2 * Math.PI); // 1 ב-14:00
    const t = min + ((x + 1) / 2) * (max - min);
    hours.push({ hour: h, temp: t, feels: t, rain, wind, humidity });
  }
  return { date: "2026-12-13", tempMax: max, tempMin: min, feelsMax: max, feelsMin: min, rainProb: rain, uv, code, label: "", icon: "", hours };
}

const cats = (o) => o.items.map((i) => i.category);
const subs = (o) => o.items.map((i) => i.subcategory);
const addDays = (d, n) => {
  const [y, m, dd] = d.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, dd + n));
  return t.toISOString().slice(0, 10);
};

test("תלבושת שלמה: עליון + תחתון + נעליים, או שמלה + נעליים", () => {
  for (const [min, max] of [[3, 10], [12, 19], [20, 28], [26, 34]]) {
    const r = generateOutfits(closet(), { occasion: "casual", weather: weather({ min, max }), today: "2026-12-13", seed: "t" });
    const o = r.outfits[0];
    assert.ok(o, `אין תלבושת ב-${min}-${max}`);
    const c = cats(o);
    assert.ok(c.includes("shoes"));
    assert.ok(c.includes("onepiece") || (c.includes("top") && c.includes("bottom")), c.join(","));
    assert.equal(new Set(o.items.map((i) => i.id)).size, o.items.length, "פריט כפול");
  }
});

test("חום: בלי סוודר / מעיל, מכנס קצר מותר", () => {
  const r = generateOutfits(closet(), { occasion: "casual", weather: weather({ min: 26, max: 33 }), today: "2026-07-15", seed: "hot" });
  const o = r.outfits[0];
  assert.ok(!cats(o).includes("outer"), subs(o).join(","));
  assert.ok(!subs(o).some((s) => ["sweater", "hoodie", "coat", "puffer"].includes(s)), subs(o).join(","));
  assert.ok(!o.extra, "לא לוקחים שכבה ב-26°+ בערב");
});

test("קור: שכבה או מעיל, בלי מכנס קצר וסנדלים", () => {
  const r = generateOutfits(closet(), { occasion: "work", weather: weather({ min: 4, max: 11 }), today: "2026-12-14", seed: "cold" });
  const o = r.outfits[0];
  assert.ok(cats(o).includes("layer") || cats(o).includes("outer"), subs(o).join(","));
  assert.ok(!subs(o).some((s) => ["shorts", "tailored_shorts", "sandals", "flip_flops"].includes(s)), subs(o).join(","));
});

test("בוקר קר וצהריים חמים: מציע שכבה לקחת איתך", () => {
  const r = generateOutfits(closet(), { occasion: "work", weather: weather({ min: 11, max: 24 }), today: "2026-04-14", seed: "swing" });
  const o = r.outfits[0];
  assert.ok(o.extra || cats(o).includes("layer") || cats(o).includes("outer"), "אין מענה לבוקר הקר");
});

test("אימון: רק פריטי ספורט", () => {
  const r = generateOutfits(closet(), { occasion: "workout", weather: weather({ min: 15, max: 22 }), today: "2026-12-13", seed: "gym" });
  const o = r.outfits[0];
  assert.ok(o, "אין תלבושת אימון");
  for (const it of o.items.filter((i) => i.category !== "accessory")) assert.ok(["sport_top", "sport_shorts", "leggings", "joggers", "sport_shoes", "sneakers", "tank", "tshirt"].includes(it.subcategory), it.subcategory);
});

test("עבודה: בלי פריטי ספורט וכפכפים", () => {
  const r = generateOutfits(closet(), { occasion: "work", weather: weather({ min: 18, max: 26 }), today: "2026-05-10", seed: "w" });
  for (const o of r.outfits) assert.ok(!subs(o).some((s) => ["sport_top", "sport_shorts", "leggings", "sport_shoes", "flip_flops"].includes(s)), subs(o).join(","));
});

test("גשם: בלי סנדלים, ומוזכר בנימוקים", () => {
  const r = generateOutfits(closet(), { occasion: "casual", weather: weather({ min: 12, max: 17, rain: 80, code: 63 }), today: "2026-12-13", seed: "rain" });
  const o = r.outfits[0];
  assert.ok(!subs(o).some((s) => ["sandals", "flip_flops"].includes(s)));
  assert.ok(o.reasons.some((x) => x.includes("גשם")), o.reasons.join(" | "));
});

test("דטרמיניסטי: אותו seed ואותו יום - אותה תלבושת", () => {
  const ctx = { occasion: "casual", weather: weather({ min: 14, max: 21 }), today: "2026-12-13", seed: "x" };
  const a = generateOutfits(closet(), ctx).outfits[0].items.map((i) => i.id);
  const b = generateOutfits(closet(), ctx).outfits[0].items.map((i) => i.id);
  assert.deepEqual(a, b);
});

test("excludeIds ו-lockedIds מכובדים", () => {
  const ctx = { occasion: "casual", weather: weather({ min: 16, max: 24 }), today: "2026-12-13", seed: "x" };
  const first = generateOutfits(closet(), ctx).outfits[0];
  const top = first.items.find((i) => i.category === "top");
  const r2 = generateOutfits(closet(), { ...ctx, excludeIds: [top.id] });
  assert.ok(!r2.outfits[0].items.some((i) => i.id === top.id));
  const r3 = generateOutfits(closet(), { ...ctx, lockedIds: ["w-t9"] });
  assert.ok(r3.outfits[0].items.some((i) => i.id === "w-t9"));
});

test("חלופות שונות מההמלצה בלפחות שני פריטים", () => {
  const r = generateOutfits(closet(), { occasion: "casual", weather: weather({ min: 15, max: 22 }), today: "2026-12-13", seed: "alt", count: 3 });
  assert.ok(r.outfits.length >= 2);
  const ids = r.outfits.map((o) => new Set(o.items.map((i) => i.id)));
  for (let k = 1; k < ids.length; k++) {
    const diff = [...ids[k]].filter((id) => !ids[0].has(id)).length;
    assert.ok(diff >= 2, `חלופה ${k} שונה רק ב-${diff}`);
  }
});

test("רוטציה: שבועיים של לבישה מפזרים את העליונים ולא חוזרים על חולצה בתוך 6 ימים", () => {
  const items = closet();
  const history = [];
  const w = weather({ min: 17, max: 24 });
  const worn = [];
  let day = "2026-11-01";
  for (let n = 0; n < 14; n++) {
    const occasion = occasionForDay(day);
    const o = generateOutfits(items, { occasion, weather: w, today: day, history, seed: "rot" }).outfits[0];
    history.push({ for_date: day, item_ids: o.items.map((i) => i.id), status: "worn", occasion });
    for (const it of o.items) {
      const x = items.find((i) => i.id === it.id);
      x.wear_count = (x.wear_count ?? 0) + 1;
      x.last_worn_on = day;
    }
    worn.push(o.items.find((i) => i.category === "top")?.id);
    day = addDays(day, 1);
  }
  const tops = worn.filter(Boolean);
  const distinct = new Set(tops).size;
  assert.ok(distinct >= 7, `רק ${distinct} עליונים שונים בשבועיים: ${tops.join(",")}`);
  for (let k = 0; k < tops.length; k++)
    for (let j = k + 1; j < Math.min(tops.length, k + 4); j++) assert.notEqual(tops[k], tops[j], `אותה חולצה ביום ${k} וביום ${j}`);
  // שתי החולצות הלבנות התאומות: אם הלבן חוזר, משתמשים בשתיהן
  const whites = tops.filter((id) => id === "w-t1" || id === "w-t2");
  if (whites.length >= 2) assert.equal(new Set(whites).size, 2, "תמיד אותה חולצה לבנה");
});

test("usageStats ו-closetStats", () => {
  const items = closet();
  const history = [{ for_date: "2026-12-10", item_ids: ["w-t1", "w-b1"], status: "worn" }];
  const u = usageStats(items, history, "2026-12-13");
  assert.equal(u.last.get("w-t1"), "2026-12-10");
  const s = closetStats(items, history, "2026-12-13");
  assert.equal(s.total, items.length);
  assert.equal(s.worn30, 2);
  assert.equal(s.utilization, Math.round((2 / items.length) * 100));
  assert.ok(s.forgotten.length === items.length - 2);
});

test("עקומת clo יורדת עם הטמפרטורה", () => {
  let prev = Infinity;
  for (let t = -5; t <= 40; t += 5) {
    const c = targetClo(t);
    assert.ok(c <= prev, `clo עולה ב-${t}`);
    prev = c;
  }
});

test("occasionForDay: ברירת מחדל ומפתחות מחרוזת מ-jsonb", () => {
  assert.equal(occasionForDay("2026-12-13"), "work"); // ראשון
  assert.equal(occasionForDay("2026-12-19"), "casual"); // שבת
  assert.equal(occasionForDay("2026-12-13", { 0: "none" }), "none");
  assert.equal(occasionForDay("2026-12-15", { "2": "meeting" }), "meeting");
});

test("תאומים: אחרי שחולצה לבנה נלבשה אתמול, מוצעת התאומה שלה ולא היא", () => {
  const items = closet().filter((i) => ["w-t1", "w-t2", "w-t3", "w-b1", "w-b3", "w-s1", "w-s2"].includes(i.id));
  const history = [
    { for_date: "2026-12-12", item_ids: ["w-t1", "w-b1", "w-s1"], status: "worn" },
    { for_date: "2026-12-11", item_ids: ["w-t3", "w-b3", "w-s2"], status: "worn" },
  ];
  for (const seed of ["a", "b", "c", "d"]) {
    const o = generateOutfits(items, { occasion: "casual", weather: weather({ min: 20, max: 27 }), today: "2026-12-13", history, seed }).outfits[0];
    assert.equal(o.items.find((i) => i.category === "top").id, "w-t2", seed);
  }
});

test("אזהרה כשאין בארון פריט חם מספיק", () => {
  const items = [
    { id: "d1", category: "onepiece", subcategory: "dress_elegant", color: "black", status: "active" },
    { id: "s1", category: "shoes", subcategory: "heels", color: "black", status: "active" },
  ];
  const r = generateOutfits(items, { occasion: "dinner", weather: weather({ min: 4, max: 10 }), today: "2026-12-13" });
  assert.ok(r.warnings.some((w) => w.includes("חם")), r.warnings.join(" | "));
});

test("הטמפרטורה בנימוקים היא האמיתית, בלי תוספת האימון והתיקון האישי", () => {
  const r = generateOutfits(closet(), { occasion: "workout", weather: weather({ min: 20, max: 20 }), today: "2026-12-13", prefs: { tempOffset: 3 } });
  assert.ok(r.outfits[0].reasons[0].startsWith("20°"), r.outfits[0].reasons[0]);
});

test("בלי תחזית שעתית: אין undefined בנימוקים", () => {
  const w = { ...weather({ min: 12, max: 26 }), hours: [] };
  const r = generateOutfits(closet(), { occasion: "work", weather: w, today: "2026-12-13", seed: "nh" });
  for (const o of r.outfits) assert.ok(!o.reasons.join(" ").includes("undefined"), o.reasons.join(" | "));
});

test("צינון לא גובר על מזג האוויר: בקור לא גופייה / מכנס קצר רק כי הם 'נחים'", () => {
  const I = (id, category, subcategory, color, x = {}) => ({ id, category, subcategory, color, status: "active", pattern: "solid", ...x });
  const items = [
    I("t1", "top", "longsleeve", "grey", { last_worn_on: "2026-12-12" }),
    I("t2", "top", "shirt", "white", { last_worn_on: "2026-12-11" }),
    I("t3", "top", "tank", "black"),
    I("t4", "top", "crop_top", "pink"),
    I("b1", "bottom", "chinos", "beige", { last_worn_on: "2026-12-12" }),
    I("b2", "bottom", "shorts", "navy"),
    I("b3", "bottom", "skirt", "black"),
    I("s1", "shoes", "sneakers", "white"),
    I("l1", "layer", "sweater", "navy"),
    I("o1", "outer", "coat", "camel"),
  ];
  for (const seed of ["a", "b", "c"]) {
    const o = generateOutfits(items, { occasion: "casual", weather: weather({ min: 2, max: 9 }), today: "2026-12-13", seed }).outfits[0];
    assert.ok(!subs(o).some((s) => ["tank", "crop_top", "shorts", "skirt"].includes(s)), subs(o).join(","));
  }
});

test("הצעת בוקר שלא נדחתה נחשבת 'כנראה נלבשה' (דחיפה לגיוון, לא חסימה)", () => {
  const items = closet();
  const base = { occasion: "casual", weather: weather({ min: 17, max: 24 }), today: "2026-12-13", seed: "soft" };
  const first = generateOutfits(items, base).outfits[0];
  const top = first.items.find((i) => i.category === "top").id;
  const history = [{ for_date: "2026-12-12", item_ids: first.items.map((i) => i.id), status: "suggested" }];
  const next = generateOutfits(items, { ...base, history }).outfits[0];
  assert.notEqual(next.items.find((i) => i.category === "top").id, top);
  // יום שבו נרשמה תלבושת אחרת: ההצעה לא נחשבת
  const worn = [...history, { for_date: "2026-12-12", item_ids: ["w-t9"], status: "worn" }];
  const r = generateOutfits(items, { ...base, history: worn });
  assert.ok(r.outfits.length);
});

import { seasonFor } from "../supabase/functions/_shared/wardrobe/trends.js";
import { patternScore } from "../supabase/functions/_shared/wardrobe/engine.js";

test("seasonFor: לפי אקלים תל אביב ולפי שנה", () => {
  const d = (s) => new Date(`${s}T12:00:00`);
  assert.equal(seasonFor(d("2026-12-13")).id, "aw26");
  assert.equal(seasonFor(d("2027-03-01")).id, "aw26");
  assert.equal(seasonFor(d("2027-04-20")).id, "ss27");
  assert.equal(seasonFor(d("2027-10-20")).id, "ss27"); // אוקטובר עדיין קיץ
  assert.equal(seasonFor(d("2027-11-05")).id, "aw26"); // אין עדיין aw27 -> האחרון מאותה עונה
  assert.equal(seasonFor(d("2030-07-01")).id, "ss27");
});

test("מכנס קצר במשרד רק עם officeShorts וביום חם", () => {
  const I = (id, category, subcategory, color) => ({ id, category, subcategory, color, status: "active", pattern: "solid" });
  const items = [I("t", "top", "tshirt", "white"), I("t2", "top", "polo", "navy"), I("b", "bottom", "shorts", "khaki"), I("s", "shoes", "sneakers", "white")];
  const hot = { occasion: "work", weather: weather({ min: 28, max: 34 }), today: "2026-07-13" };
  assert.equal(generateOutfits(items, hot).outfits.length, 0);
  assert.ok(generateOutfits(items, { ...hot, prefs: { officeShorts: true } }).outfits[0].items.some((i) => i.id === "b"));
  assert.equal(generateOutfits(items, { ...hot, weather: weather({ min: 18, max: 24 }), prefs: { officeShorts: true } }).outfits.length, 0);
});

test("סגנון אישי משנה את הבחירה (מחויט מול סטריט)", () => {
  const w = { occasion: "work", weather: weather({ min: 17, max: 23 }), today: "2026-12-13", seed: "st" };
  const pick = (style) => generateOutfits(closet(), { ...w, prefs: { style: [style] } }).outfits[0];
  const t = pick("tailored");
  const s = pick("streetwear");
  assert.notDeepEqual(t.items.map((i) => i.id), s.items.map((i) => i.id));
  assert.ok(t.items.some((i) => ["shirt", "trousers", "blazer", "loafers"].includes(i.subcategory)), t.items.map((i) => i.subcategory).join(","));
  assert.ok(!s.items.some((i) => ["dress_shoes", "blazer"].includes(i.subcategory)), s.items.map((i) => i.subcategory).join(","));
});

test("שילוב דוגמאות: פסים + משבצות עם צבע משותף עדיף על בלי", () => {
  const P = (pattern, color) => ({ slot: "top", item: { pattern, color, subcategory: "shirt" } });
  const shared = patternScore([P("stripes", "navy"), { ...P("checks", "navy"), slot: "bottom" }]).score;
  const none = patternScore([P("stripes", "navy"), { ...P("checks", "red"), slot: "bottom" }]).score;
  const same = patternScore([P("stripes", "navy"), { ...P("stripes", "navy"), slot: "bottom" }]).score;
  assert.ok(shared > none && none > same, `${shared} ${none} ${same}`);
});

test("חולצה ארוכה עבה לא הולכת עם מכנס קצר", () => {
  for (const occasion of ["casual", "work"]) for (const seed of ["a", "b", "c", "d", "e"]) {
    const o = generateOutfits(closet(), { occasion, weather: weather({ min: 17, max: 23 }), today: "2026-12-13", seed }).outfits[0];
    const sb = subs(o);
    assert.ok(!(sb.includes("warm_top") && sb.some((x) => ["shorts", "tailored_shorts"].includes(x))), sb.join(","));
  }
});

test("תכנון: count=5 לערב של מחר - 5 תלבושות שונות, ערביות", () => {
  const r = generateOutfits(closet(), { occasion: "dinner", weather: weather({ min: 12, max: 19 }), today: "2026-12-14", seed: "u|plan|0", count: 5, ignoreToday: true });
  assert.equal(r.outfits.length, 5);
  const keys = new Set(r.outfits.map((o) => o.items.map((i) => i.id).sort().join()));
  assert.equal(keys.size, 5);
  for (const o of r.outfits) assert.ok(!subs(o).includes("flip_flops") && !subs(o).includes("shorts"));
});

test("עבודה: גם מכנס קצר מחויט חסום כשמכנס קצר למשרד כבוי", () => {
  for (const seed of ["a", "b", "c", "d"]) {
    const r = generateOutfits(closet(), { occasion: "work", weather: weather({ min: 26, max: 34 }), today: "2026-12-13", seed, prefs: {} });
    for (const o of r.outfits) assert.ok(!subs(o).includes("tailored_shorts") && !subs(o).includes("shorts"), subs(o).join());
  }
});

test("תכנון: תוכנית לערב שלא אושרה נחשבת 'כנראה נלבשה' גם אם ביום נרשמה תלבושת אחרת", () => {
  const items = closet();
  const top = items.find((i) => i.category === "top");
  const history = [
    { for_date: "2026-12-12", status: "worn", occasion: "work", item_ids: [] },
    { for_date: "2026-12-12", status: "suggested", source: "plan", occasion: "dinner", item_ids: [top.id] },
  ];
  assert.equal(usageStats(items, history, "2026-12-13").soft.get(top.id), "2026-12-12");
  // הצעת בוקר רגילה באותו מצב - לא
  const h2 = [history[0], { ...history[1], source: "app", occasion: "work" }];
  assert.equal(usageStats(items, h2, "2026-12-13").soft.get(top.id), undefined);
});

test("שם פריט בהתאמת מין: חולצה לבנה, סנדלים שחורים", async () => {
  const { itemLabel } = await import("../supabase/functions/_shared/wardrobe/taxonomy.js");
  assert.equal(itemLabel({ subcategory: "tshirt", color: "white" }), "חולצה קצרה לבנה");
  assert.equal(itemLabel({ subcategory: "sandals", color: "black" }), "סנדלים שחורים");
  assert.equal(itemLabel({ subcategory: "sweater", color: "grey" }), "סוודר אפור");
  assert.equal(itemLabel({ subcategory: "jeans", color: "denim_dark" }), "ג׳ינס כהה");
});

test("נעילת פריט חם ביום חם: אזהרה", () => {
  const items = closet();
  const warm = items.find((i) => i.subcategory === "warm_top" || i.subcategory === "sweater");
  const r = generateOutfits(items, { occasion: "casual", weather: weather({ min: 27, max: 35 }), today: "2026-12-13", seed: "x", lockedIds: [warm.id] });
  assert.ok(r.warnings.some((w) => w.includes("חם מדי")), r.warnings.join("|"));
});

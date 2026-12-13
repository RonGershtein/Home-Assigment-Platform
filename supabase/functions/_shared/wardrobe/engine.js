// מנוע התלבושות: דטרמיניסטי, בלי LLM. JavaScript טהור, משותף לאפליקציה ולפונקציית notify (Deno).
//
// איך זה עובד:
// 1. מסננים פריטים לפי האירוע (רשמיות, ספורט, פריטים חסומים).
// 2. לכל פריט ציון אישי: התאמה לרשמיות, למזג האוויר, טרנדים, העדפות, ובעיקר רוטציה
//    (פריט שלא נלבש הרבה זמן עולה למעלה, פריט שנלבש אתמול יורד).
// 3. בונים צירופים (עליון + שכבה? + מעיל? + מכנס + נעליים, או שמלה + נעליים) מהמועמדים הטובים בכל משבצת.
// 4. ציון לצירוף: בידוד (clo) מול הטמפרטורה המורגשת, הרמוניית צבעים, דוגמאות, אחידות רשמיות,
//    חידוש מול תלבושות אחרונות, ולמידה מ"אחלה" / "משהו אחר".
// 5. בוחרים את הטוב (עם קצת אקראיות לפי seed), מציעים חלופות שונות, ושכבה "לקחת איתך" אם הבוקר/הערב קרים.

import {
  SUB_BY_ID, COLOR_BY_ID, PATTERN_BY_ID, OCCASION_BY_ID, OCCASION_WINDOWS, CLO, BASE_CLO,
  DEFAULT_WEEKLY_OCCASIONS, itemLabel,
} from './taxonomy.js'
import { seasonFor } from './trends.js'
import { chosenStyles } from './styles.js'
import { windowTemps, isRainy } from './weather.js'

// ---------- כלים ----------

function hashStr(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
export function makeRng(seed) {
  let a = hashStr(String(seed)) || 1
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const dayNum = (s) => {
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number)
  return Date.UTC(y, m - 1, d) / 86400000
}
export const daysBetween = (a, b) => Math.round(dayNum(b) - dayNum(a))

// ---------- בידוד ----------

// כמה clo צריך לפי טמפרטורה מורגשת (בחוץ, הליכה קלה, מעבר בין פנים לחוץ).
// מבוסס על טבלאות ASHRAE 55 ועל המלצות לבוש לפי טמפרטורה. ראה docs/fashion-research.md.
// אמצעי הטווחים מטבלת הטמפרטורות במחקר (UTCI מותאם למה שלובשים בישראל בחום).
export const CLO_TARGETS = [
  [-5, 2.1], [0, 1.9], [4.5, 1.52], [9.5, 1.25], [14, 1.02], [18, 0.82],
  [22, 0.55], [26, 0.45], [30, 0.34], [34, 0.28], [40, 0.25],
]
export function targetClo(t) {
  const T = CLO_TARGETS
  if (t <= T[0][0]) return T[0][1]
  for (let i = 1; i < T.length; i++) {
    if (t <= T[i][0]) {
      const [t0, c0] = T[i - 1]
      const [t1, c1] = T[i]
      return c0 + ((t - t0) / (t1 - t0)) * (c1 - c0)
    }
  }
  return T[T.length - 1][1]
}

const SLOT_OF = { top: 'top', layer: 'layer', outer: 'outer', bottom: 'bottom', onepiece: 'onepiece', shoes: 'shoes' }
export const slotOf = (item) => SLOT_OF[item.category] || null

export function formalityOf(item) {
  return Number(item.formality ?? SUB_BY_ID[item.subcategory]?.f ?? 3)
}
export function cloOf(item) {
  const sub = SUB_BY_ID[item.subcategory]
  const base = CLO[item.subcategory] ?? ({ top: 0.15, layer: 0.28, outer: 0.45, bottom: 0.22, onepiece: 0.25, shoes: 0.03 }[item.category] ?? 0.1)
  const defW = sub?.w ?? 2
  const w = Number(item.warmth ?? defW)
  return base * clamp(1 + (w - defW) * 0.22, 0.5, 1.8)
}
const isNeutral = (c) => !!COLOR_BY_ID[c]?.neutral
const isDenim = (it) => it.material === 'denim' || it.color === 'denim_light' || it.color === 'denim_dark'

// ---------- שימוש בארון (רוטציה) ----------

/** מתי כל פריט נלבש לאחרונה וכמה פעמים ב-60 הימים האחרונים, מתוך ההיסטוריה + השדות בפריט. */
export function usageStats(items, history = [], today) {
  const last = new Map()
  const count60 = new Map()
  const suggested14 = new Map()
  // "כנראה נלבש": הצעה מיום קודם שלא נדחתה ולא נרשמה במקומה תלבושת אחרת. לא כלל ברזל, רק דחיפה לגיוון
  const soft = new Map()
  const worn = history.filter((o) => o.status === 'worn')
  const wornDays = new Set(worn.map((o) => o.for_date))
  const wornSlots = new Set(worn.map((o) => `${o.for_date}|${o.occasion}`))
  for (const it of items) if (it.last_worn_on) last.set(it.id, it.last_worn_on)
  for (const o of history) {
    if (o.status !== 'suggested' || !o.for_date) continue
    // תוכנית לערב לא "נמחקת" בגלל שנרשמה תלבושת יום באותו תאריך
    if (o.source === 'plan' ? wornSlots.has(`${o.for_date}|${o.occasion}`) : wornDays.has(o.for_date)) continue
    const age = daysBetween(o.for_date, today)
    if (age < 1 || age > 14) continue
    for (const id of o.item_ids || []) if (!soft.get(id) || soft.get(id) < o.for_date) soft.set(id, o.for_date)
  }
  for (const o of history) {
    if (!o.for_date) continue
    const age = daysBetween(o.for_date, today)
    if (o.status !== 'worn') {
      if (age >= 0 && age <= 14) for (const id of o.item_ids || []) suggested14.set(id, (suggested14.get(id) || 0) + 1)
      continue
    }
    for (const id of o.item_ids || []) {
      const prev = last.get(id)
      if (!prev || prev < o.for_date) last.set(id, o.for_date)
      if (age >= 0 && age <= 60) count60.set(id, (count60.get(id) || 0) + 1)
    }
  }
  return { last, count60, suggested14, soft }
}

// צינון לפי סוג פריט (בימים): כמה זמן "לא נוגעים" בפריט אחרי שנלבש. ג'ינס חוזרים מהר, חולצות ושמלות לא.
const COOLDOWN = { top: 6, onepiece: 10, layer: 5, bottom: 4, outer: 1, shoes: 1 }
const cooldownOf = (item) => (item.subcategory === 'jeans' ? 2 : COOLDOWN[slotOf(item)] ?? 3)
const ROTATION_SLOT_WEIGHT = { top: 1, onepiece: 1, layer: 0.8, bottom: 0.7, outer: 0.3, shoes: 0.35 }

/**
 * ציון רוטציה: שלילי בתוך תקופת הצינון, חיובי לפריט שנשכח (21+ יום) או שעוד לא נלבש,
 * ודחיפה לפריטים שנלבשו פחות מהממוצע בקטגוריה. כך כל ערימת החולצות נכנסת לשימוש, לא רק 4 העליונות.
 */
function rotationScore(item, usage, today, catAvg) {
  const lastDay = usage.last.get(item.id)
  const days = lastDay ? daysBetween(lastDay, today) : Infinity
  const cd = cooldownOf(item)
  let s
  if (days < cd) s = -0.4 - 2.6 * (1 - days / cd)
  else if (days === Infinity) s = 1.0
  else if (days >= 21) s = Math.min(1.2, 0.6 + (days - 21) / 30)
  else s = 0.6 * ((days - cd) / Math.max(1, 21 - cd))
  // הצעה שלא נדחתה: חצי מקנס הצינון (אם היא אחרי הלבישה האחרונה הידועה)
  const softDay = usage.soft?.get(item.id)
  if (softDay && (!lastDay || softDay > lastDay)) {
    const sd = daysBetween(softDay, today)
    if (sd < cd) s = Math.min(s, 0.5 * (-0.4 - 2.6 * (1 - sd / cd)))
  }
  const n = usage.count60.get(item.id) || 0
  s += clamp((catAvg - n) * 0.2, -0.8, 0.8)
  // הוצע הרבה לאחרונה ולא נלבש: קנס מתון (מגוון יותר, לפי TrendGen 2026)
  s -= Math.min(0.6, (usage.suggested14.get(item.id) || 0) * 0.15)
  return { score: s * (ROTATION_SLOT_WEIGHT[slotOf(item)] ?? 0.5), days }
}

// ---------- סינון לפי אירוע ----------

// פריטים רגילים שאפשר להתאמן בהם כשאין ספורטיביים (עם קנס קטן)
const WORKOUT_OK = new Set(['tshirt', 'tank', 'shorts', 'sneakers'])
const SPORT_LAYERS = new Set(['hoodie', 'sweatshirt', 'sport_layer'])
const SPORT_OUTERS = new Set(['windbreaker', 'puffer', 'light_jacket'])

export function allowedFor(item, occ, opts = {}) {
  const sub = SUB_BY_ID[item.subcategory]
  const slot = slotOf(item)
  if (!slot) return false
  if (occ.sport) {
    if (slot === 'onepiece') return false
    if (slot === 'top' || slot === 'bottom' || slot === 'shoes') return !!sub?.sport || WORKOUT_OK.has(item.subcategory)
    if (slot === 'layer') return !!sub?.sport || SPORT_LAYERS.has(item.subcategory)
    if (slot === 'outer') return !!sub?.sport || SPORT_OUTERS.has(item.subcategory)
  }
  // מכנס קצר במשרד בימים חמים (נפוץ בהייטק בישראל), רק אם הופעל בהעדפות
  const isShorts = item.subcategory === 'shorts' || item.subcategory === 'tailored_shorts'
  if (occ.id === 'work' && isShorts) {
    if (!(opts.prefs?.officeShorts && (opts.T ?? 0) >= 28)) return false
  } else if (occ.blocked?.includes(item.subcategory) || occ.blocked?.includes(item.pattern)) return false
  // ארוחת שישי צנועה: בלי חצאית קצרה ובלי בדים שקופים
  if (occ.id === 'shabbat' && opts.prefs?.shabbatModest && (item.subcategory === 'skirt' || item.tags?.includes('sheer'))) return false
  const f = formalityOf(item)
  // נעליים ומעילים סלחניים יותר ברשמיות
  const tol = slot === 'outer' || slot === 'shoes' ? 1.5 : 1
  return f >= occ.f[0] - tol && f <= occ.f[1] + tol
}

// ---------- ציון פריט ----------

const WARM_MATERIALS = new Set(['wool', 'cashmere', 'corduroy', 'velvet', 'fleece', 'shearling', 'knit'])

function trendScore(item, trends) {
  if (!trends) return { score: 0, why: null }
  const parts = [
    ['color', (trends.colors?.[item.color] ?? 0) * 0.5 + (trends.colors?.[item.color2] ?? 0) * 0.15],
    ['pattern', (trends.patterns?.[item.pattern] ?? 0) * 0.4],
    ['sub', (trends.subcategories?.[item.subcategory] ?? 0) * 0.5],
    ['material', (trends.materials?.[item.material] ?? 0) * 0.4],
    ['fit', (trends.fits?.[item.fit] ?? 0) * 0.4],
    ['tags', (item.tags || []).reduce((s, t) => s + (trends.tags?.[t] ?? 0), 0) * 0.4],
  ]
  const score = clamp(parts.reduce((s, [, v]) => s + v, 0), -1.2, 1.2)
  const best = parts.reduce((a, b) => (b[1] > a[1] ? b : a))
  return { score, why: best[1] >= 0.2 ? best[0] : null }
}

const SHORT_TOPS = new Set(['tshirt', 'tank', 'polo', 'crop_top', 'sport_top'])

function itemScore(item, ctx) {
  const { occ, temps, rainy, prefs, trends, trendWeight, styles = [] } = ctx
  const slot = slotOf(item)
  const sub = SUB_BY_ID[item.subcategory] || {}
  let s = 0
  const f = formalityOf(item)
  s -= Math.max(0, occ.f[0] - f, f - occ.f[1]) * 1.2
  s -= Math.abs(f - occ.ideal) * 0.3

  // טווח טמפרטורה: שכבות ומעילים נבדקים מול הקצה הקר (אפשר להוריד), השאר מול הבסיס
  const T = slot === 'layer' || slot === 'outer' ? temps.low : temps.main
  if (sub.minT != null && T < sub.minT) s -= (sub.minT - T) * (slot === 'bottom' || slot === 'shoes' ? 0.7 : 0.35)
  if (sub.maxT != null && temps.main > sub.maxT) s -= (temps.main - sub.maxT) * 0.3

  if (rainy && (slot === 'shoes' || slot === 'outer')) {
    if (item.subcategory === 'sandals' || item.subcategory === 'flip_flops') s -= 2
    if (item.material === 'suede') s -= 1
    if (item.tags?.includes('waterproof') || item.subcategory === 'boots' || item.subcategory === 'chelsea') s += 0.4
  }
  if (temps.main >= 28 && slot !== 'shoes') {
    if (item.material === 'linen') s += 0.4
    if (WARM_MATERIALS.has(item.material)) s -= 0.8
    if (item.material === 'leather') s -= 0.5
    if (item.material === 'denim' && slot !== 'bottom') s -= 0.2
  }
  if (temps.humidity >= 65 && temps.main >= 25 && slot !== 'shoes') {
    if (item.material === 'linen') s += 0.5
    else if (item.material === 'cotton') s += 0.15
    if (item.material === 'synthetic' || item.material === 'silk') s -= 0.5
  }
  if (slot === 'outer' && temps.wind >= 20 && temps.low < 20 && ['leather_jacket', 'windbreaker', 'trench', 'puffer', 'coat'].includes(item.subcategory)) s += 0.4
  if (rainy && slot === 'shoes' && item.color === 'white') s -= 0.4
  if (occ.id === 'shabbat' && slot === 'top' && ['shirt', 'casual_shirt', 'blouse'].includes(item.subcategory) && ['white', 'cream'].includes(item.color)) s += 0.5
  if (occ.id === 'formal' && slot === 'onepiece' && ['white', 'cream'].includes(item.color)) s -= 2
  if (temps.main <= 12) {
    if (WARM_MATERIALS.has(item.material)) s += 0.3
    if (item.material === 'linen') s -= 0.6
  }

  if (prefs.dislikedColors?.includes(item.color)) s -= 4
  if (prefs.dislikedPatterns?.includes(item.pattern)) s -= 4
  if (item.favorite) s += 0.4

  const tr = trendScore(item, trends)
  s += tr.score * trendWeight

  if (occ.bold && (item.tags?.includes('statement') || (item.color && !isNeutral(item.color)) || PATTERN_BY_ID[item.pattern]?.bold)) s += 0.25
  if (occ.id === 'work' && item.pattern === 'graphic') s -= 1
  // פריטי ספורט מחוץ לאימון (נעלי ריצה עם צ'ינו): מותר, אבל לא עדיף
  if (!occ.sport && sub.sport) s -= 0.7
  if (item.subcategory === 'shorts' && occ.id === 'work') s -= 0.3 // מותר רק עם officeShorts
  // שרוול לפי טמפרטורה: ארוכה דקה עד ~26° (במשרד ממוזג גם יותר), ארוכה עבה בימים קרירים
  if (item.subcategory === 'longsleeve' && temps.main > 26 && occ.id !== 'work') s -= (temps.main - 26) * 0.25
  if (item.subcategory === 'warm_top' && temps.main <= 16) s += 0.3

  // סגנון אישי: חזק מטרנד (0.8), ממוצע של הסגנונות שנבחרו
  let style = 0
  for (const st of styles) style += trendScore(item, st).score
  if (styles.length) style = (style / styles.length) * 0.8
  s += style
  if (occ.sport && !sub.sport && (slot === 'top' || slot === 'bottom' || slot === 'shoes')) s -= 0.8
  return { score: s, trendWhy: tr.why, trend: tr.score, style }
}

// ---------- ציון צירוף ----------

// זוגות קלאסיים שעובדים (מהמחקר), בלי קשר לטרנד
const GOOD_PAIRS = [
  ['navy', 'white'], ['navy', 'camel'], ['navy', 'grey'], ['navy', 'burgundy'], ['navy', 'brown'], ['black', 'white'], ['black', 'camel'],
  ['black', 'red'], ['grey', 'pink'], ['olive', 'cream'], ['olive', 'rust'], ['brown', 'light_blue'], ['brown', 'blue'], ['brown', 'pink'],
  ['rust', 'denim_dark'], ['rust', 'denim_light'], ['camel', 'white'], ['burgundy', 'grey'], ['sage', 'cream'], ['lilac', 'grey'],
  ['cream', 'navy'], ['khaki', 'navy'], ['denim_dark', 'white'], ['charcoal', 'light_blue'], ['burgundy', 'cream'], ['mustard', 'navy'],
  ['pink', 'navy'], ['sage', 'white'], ['olive', 'khaki'], ['teal', 'cream'], ['teal', 'navy'], ['orange', 'navy'],
  ['brown', 'cream'], ['olive', 'navy'], ['khaki', 'light_blue'], ['camel', 'denim_dark'], ['teal', 'brown'],
]
// חצי-ניטרליים: משתלבים כמעט כמו ניטרלי, לא "נספרים" כצבע בולט מלא
const SEMI_NEUTRAL = new Set(['olive', 'burgundy', 'light_blue', 'rust'])
// אדום-ורוד כבר לא "אסור" (שילוב מרכזי ב-2026-27)
const BAD_PAIRS = [['red', 'green'], ['orange', 'purple'], ['fuchsia', 'orange']]
const EARTHY = new Set(['beige', 'camel', 'brown', 'cream', 'khaki', 'olive', 'rust', 'mustard', 'burgundy', 'sage'])
const DEEP_EARTH = new Set(['brown', 'camel', 'rust', 'olive', 'burgundy'])

// בהירות (0-100) מצבע ה-hex של הצבע בטקסונומיה
function lightness(colorId) {
  const hex = COLOR_BY_ID[colorId]?.hex
  if (!hex || !hex.startsWith('#')) return null
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  return Math.round(((Math.max(r, g, b) + Math.min(r, g, b)) / 2) * 100)
}

function hueDiff(a, b) {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

export function colorHarmony(pieces, trends, trendWeight = 1) {
  const main = pieces.filter((p) => p.slot !== 'shoes')
  const colors = main.map((p) => p.item.color).filter(Boolean)
  const shoeColor = pieces.find((p) => p.slot === 'shoes')?.item.color
  const accents = [...new Set([...colors, shoeColor].filter((c) => c && !isNeutral(c)))]
  let score = 0
  let note = ''
  const n = accents.length
  if (n === 0) {
    score += 0.4
    note = 'בסיס ניטרלי נקי'
  } else if (n === 1) {
    score += 0.7
    note = `${COLOR_BY_ID[accents[0]]?.label || ''} כצבע בולט אחד על בסיס ניטרלי`
  } else if (n === 2) {
    const [a, b] = accents.map((c) => COLOR_BY_ID[c] || {})
    if (accents.includes('multi')) score -= 0.9
    else if (BAD_PAIRS.some(([x, y]) => accents.includes(x) && accents.includes(y))) score -= 1
    else {
      if (a.earth && b.earth) {
        score += 0.4
        note = 'שילוב גווני אדמה'
      } else if (a.soft && b.soft) {
        score += 0.2
        note = 'שני גווני פסטל'
      }
      const d = hueDiff(a.hue ?? 0, b.hue ?? 0)
      if (d <= 35) {
        score += 0.3
        note ||= 'צבעים שכנים בגלגל הצבעים'
      } else if (d >= 150) {
        score += 0.1
        note ||= 'צבעים משלימים'
      } else if (d >= 90) score -= 0.3
      else score -= 0.2
    }
  } else {
    const semi = accents.filter((c) => SEMI_NEUTRAL.has(c)).length
    score -= (semi ? 0.5 : 1.0) * (n - 2)
  }
  if (n === 2 && accents.some((c) => SEMI_NEUTRAL.has(c)) && score < 0.2) score = 0.2

  // טונאלי: כמה פריטים מאותה משפחת גוונים (בז'-חום-קאמל, או אותו צבע לא-ניטרלי)
  const distinct = new Set(colors)
  // טונאלי בגווני אדמה רק עם גוון עמוק אחד לפחות (כולו בז׳ / קרם = "יוקרה שקטה" שיוצאת)
  const allEarthy = colors.length >= 2 && colors.every((c) => EARTHY.has(c)) && colors.some((c) => DEEP_EARTH.has(c))
  const monoAccent = colors.length >= 2 && distinct.size <= 2 && [...distinct].some((c) => !isNeutral(c)) && colors.filter((c) => !isNeutral(c)).length >= 2
  if ((allEarthy || monoAccent) && trends?.tonal) {
    // טונאלי עובד כשיש ניגוד בטקסטורה (חומרים שונים); בלי זה - חצי בונוס
    // ניגוד: חומרים שונים (אם תויגו), או ניגוד בהירות בין הפריטים (אין צורך לתייג בד)
    const mats = new Set(main.map((p) => p.item.material).filter(Boolean))
    const L = main.map((p) => lightness(p.item.color)).filter((x) => x != null)
    const contrast = mats.size >= 2 || (L.length >= 2 && Math.max(...L) - Math.min(...L) >= 25)
    score += trends.tonal * trendWeight * (contrast ? 1 : 0.5)
    note = allEarthy ? 'מראה טונאלי בגווני אדמה (טרנד העונה)' : 'מראה מונוכרומטי (טרנד העונה)'
  }

  // צבע בולט שחוזר בשני פריטים (למשל בנעליים) קושר את הלוק
  const allList = [...colors, shoeColor].filter(Boolean)
  if (accents.some((c) => allList.filter((x) => x === c).length >= 2)) score += 0.15
  // שחור + חום בשני פריטים גדולים בלי ניטרלי שלישי: עדיף להימנע
  const big = main.filter((p) => p.slot !== 'outer').map((p) => p.item.color)
  if (big.includes('black') && big.includes('brown') && !big.some((c) => c !== 'black' && c !== 'brown' && isNeutral(c))) score -= 0.15

  const all = new Set([...colors, shoeColor].filter(Boolean))
  for (const [x, y] of GOOD_PAIRS) {
    if (all.has(x) && all.has(y)) {
      score += 0.3
      if (!note || n === 0) note = `${COLOR_BY_ID[x]?.label} עם ${COLOR_BY_ID[y]?.label}, שילוב קלאסי`
      break
    }
  }
  // זוגות צבעים שבאופנה העונה
  let pairs = 0
  for (const [x, y] of trends?.pairs || []) {
    if (pairs < 2 && all.has(x) && all.has(y)) {
      score += 0.35 * trendWeight
      pairs++
      if (!note || n === 0) note = `${COLOR_BY_ID[x]?.label} עם ${COLOR_BY_ID[y]?.label}, שילוב שבאופנה העונה`
    }
  }
  return { score, note }
}

export function patternScore(pieces) {
  const pat = pieces.filter((p) => p.slot !== 'shoes' && p.item.pattern && p.item.pattern !== 'solid')
  const bold = pat.filter((p) => PATTERN_BY_ID[p.item.pattern]?.bold)
  let score = 0
  let note = ''
  if (bold.length >= 3) score -= 2
  else if (bold.length === 2) {
    // שילוב דוגמאות (מגמה 2026-27): עובד כשיש צבע משותף ומשפחות שונות. אותה משפחה / גרפי - עדיין לא
    const [a, b] = bold.map((p) => p.item)
    const [fa, fb] = [a, b].map((it) => PATTERN_BY_ID[it.pattern].family)
    const shared = [a.color, a.color2].filter(Boolean).some((c) => c === b.color || c === b.color2)
    if (fa === fb) score -= 1.5
    else if (a.pattern === 'graphic' || b.pattern === 'graphic' || a.pattern === 'camo' || b.pattern === 'camo') score -= 1.2
    else if (!shared) score -= 1.0
    else {
      const fams = new Set([fa, fb])
      score -= fams.has('stripes') && fams.has('checks') ? 0.3 : fams.has('stripes') ? 0.4 : 0.5
      note = 'שילוב דוגמאות עם צבע משותף'
    }
  } else if (bold.length === 1) {
    score += 0.2
    note = `${PATTERN_BY_ID[bold[0].item.pattern].label} אחד, שאר הפריטים חלקים`
    // דוגמה עדינה ממשפחה אחרת (פסים דקים, פפיטה, טקסטורה) לצדה: קני מידה שונים
    const fam = PATTERN_BY_ID[bold[0].item.pattern].family
    if (pat.some((p) => !PATTERN_BY_ID[p.item.pattern]?.bold && PATTERN_BY_ID[p.item.pattern]?.family !== fam)) {
      score += 0.1
      note = 'שילוב דוגמאות בקני מידה שונים'
    }
  }
  if (pieces.some((p) => p.item.pattern === 'graphic') && pieces.some((p) => formalityOf(p.item) >= 4)) score -= 0.8
  return { score, note }
}

function pairKey(a, b) {
  return a < b ? `${a}|${b}` : `${b}|${a}`
}

/** למידה מהיסטוריה: זוגות פריטים שאישרתם מקבלים בונוס, זוגות שדחיתם קנס. דועך עם הזמן. */
export function pairAffinity(history, today) {
  const map = new Map()
  for (const o of history) {
    // לבישה = אישור עדין בלבד (אחרת המנוע "מתאהב" בצירוף וחוזר עליו); דחייה = קנס
    const w = o.status === 'worn' ? 0.3 : o.status === 'rejected' ? -0.7 : 0
    if (!w || !o.for_date) continue
    const decay = Math.pow(0.5, Math.max(0, daysBetween(o.for_date, today)) / 60)
    const ids = o.item_ids || []
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const k = pairKey(ids[i], ids[j])
      map.set(k, (map.get(k) || 0) + w * decay)
    }
  }
  return map
}

// נעליים לפי מכנס (מהמחקר: Mr Porter, ECCO). חסר = ניטרלי
const SHOE_BY_BOTTOM = {
  chinos: { loafers: 0.4, sneakers: 0.2, chelsea: 0.2, dress_shoes: 0.2 },
  trousers: { loafers: 0.4, dress_shoes: 0.4, heels: 0.4, flats: 0.2, sandals: -0.5, sport_shoes: -0.6 },
  jeans: { sneakers: 0.3, chelsea: 0.3, boots: 0.3, dress_shoes: -0.3 },
  linen_pants: { loafers: 0.4, sandals: 0.4, boots: -0.5 },
  sweatpants: { sneakers: 0.3, sport_shoes: 0.2, loafers: -0.6, dress_shoes: -0.6, chelsea: -0.6, boots: -0.6, heels: -0.6, flats: -0.6 },
  cargo: { sneakers: 0.3, boots: 0.3, dress_shoes: -0.5 },
  skirt: { flats: 0.3, sandals: 0.3, heels: 0.3 },
  midi_skirt: { flats: 0.3, sandals: 0.3, heels: 0.3, boots: 0.2 },
  tailored_shorts: { loafers: 0.3, sandals: 0.2, sneakers: 0.2 },
}
const OPEN_FRONT = new Set(['cardigan', 'overshirt', 'blazer', 'vest', 'light_jacket', 'denim_jacket', 'leather_jacket', 'bomber', 'trench'])
const PULLOVERS = new Set(['sweater', 'hoodie', 'sweatshirt'])
const isStatement = (it) =>
  it.tags?.includes('statement') || it.tags?.includes('embellished') || !!PATTERN_BY_ID[it.pattern]?.bold ||
  (it.color && !isNeutral(it.color) && !SEMI_NEUTRAL.has(it.color) && !COLOR_BY_ID[it.color]?.soft && !COLOR_BY_ID[it.color]?.earth)

const SHORT_BOTTOMS = new Set(['shorts', 'tailored_shorts', 'sport_shorts', 'skirt'])
const OPEN_SHOES = new Set(['sandals', 'flip_flops'])
const signature = (it) => `${it.subcategory}:${it.color}`

function comboScore(pieces, ctx) {
  const { temps, occ, affinity, recent, trends, trendWeight } = ctx
  const parts = {}
  // ממוצע ציוני הפריטים
  parts.items = pieces.reduce((s, p) => s + p.score, 0) / pieces.length
  // רוטציה: סכום (לא ממוצע), כדי שפריט שנלבש לפני יומיים לא "יתחבא" בין שאר הפריטים.
  // בשכבות ומעילים (אופציונליים) רק הקנס נספר, אחרת המנוע היה מוסיף שכבה רק כי היא "לא נלבשה"
  // הבונוס החיובי מוגבל (0.5 לפריט) כדי שפריט "שלא נלבש" לא ינצח התאמה למזג האוויר; הקנס לא מוגבל
  parts.rotation = pieces.reduce((s, p) => s + (p.slot === 'layer' || p.slot === 'outer' ? Math.min(0, p.rot) : Math.min(0.5, p.rot)), 0)
  // אי-התאמה של פריט בודד (חום, חומר, רשמיות) נספרת במלואה ולא נבלעת בממוצע
  parts.misfit = pieces.reduce((s, p) => s + Math.min(0, p.score + 1), 0)

  // בידוד מול טמפרטורה
  const clo = BASE_CLO + pieces.reduce((s, p) => s + p.clo, 0)
  const target = targetClo(temps.main)
  const diff = clo - target
  const T = temps.main
  parts.warmth = diff < 0 ? diff * (T < 18 ? 6 : 3.5) : -diff * (T >= 24 ? 7 : T >= 18 ? 4 : 2.5)
  const hasOuter = pieces.some((p) => p.slot === 'outer')
  const layer = pieces.find((p) => p.slot === 'layer')
  if (T >= 24 && hasOuter) parts.warmth -= 2
  if (T >= 26 && layer && !(layer.item.subcategory === 'blazer' && occ.f[1] >= 4)) parts.warmth -= 1.2

  // אחידות רשמיות
  const fs = pieces.filter((p) => p.slot !== 'outer').map((p) => formalityOf(p.item))
  const range = Math.max(...fs) - Math.min(...fs)
  const mean = fs.reduce((a, b) => a + b, 0) / fs.length
  parts.formality = -Math.max(0, range - 2) * 1.2 - Math.abs(mean - occ.ideal) * 0.6

  const color = colorHarmony(pieces, trends, trendWeight)
  const pattern = patternScore(pieces)
  parts.color = color.score
  parts.pattern = pattern.score

  // ג'ינס על ג'ינס (עליון/שכבה/מעיל + מכנס)
  const denimUp = pieces.filter((p) => p.slot !== 'bottom' && p.slot !== 'shoes' && isDenim(p.item))
  const bottom = pieces.find((p) => p.slot === 'bottom')
  if (denimUp.length && bottom && isDenim(bottom.item)) parts.denim = denimUp.some((p) => p.item.color !== bottom.item.color) ? -0.2 : -0.6

  // נעליים מול מכנס
  const shoes = pieces.find((p) => p.slot === 'shoes')
  if (shoes && bottom) {
    const shortB = ['shorts', 'tailored_shorts', 'sport_shorts'].includes(bottom.item.subcategory)
    if (shortB && ['dress_shoes', 'boots'].includes(shoes.item.subcategory)) parts.shoes = -0.8
    else parts.shoes = SHOE_BY_BOTTOM[bottom.item.subcategory]?.[shoes.item.subcategory] ?? 0
  } else if (shoes && pieces.some((p) => p.slot === 'onepiece')) {
    parts.shoes = ['flats', 'sandals', 'heels', 'loafers'].includes(shoes.item.subcategory) ? 0.3 : 0
  }

  // שרוול קצר בקור בלי שום שכבה מעליו
  const topP = pieces.find((p) => p.slot === 'top')
  if (topP && SHORT_TOPS.has(topP.item.subcategory) && T < 18 && !layer && !hasOuter) parts.sleeves = -0.6

  // יום עם פער גדול: שכבה פתוחה (קרדיגן, אוברשירט, ז׳קט) קלה להוריד, עדיפה על סוודר
  if (layer && temps.high - temps.low >= 6 && temps.low < 22) parts.layering = OPEN_FRONT.has(layer.item.subcategory) ? 0.3 : PULLOVERS.has(layer.item.subcategory) ? -0.2 : 0

  // לכל היותר פריט בולט אחד (שניים באירוע ערב / דייט)
  const statements = pieces.filter((p) => isStatement(p.item)).length
  const maxSt = occ.bold ? 2 : 1
  if (statements > maxSt) parts.statement = -0.5 * (statements - maxSt)

  // לוק עקבי לסגנון האישי: 3 פריטים ומעלה שמתאימים לו
  if (pieces.filter((p) => (p.style ?? 0) >= 0.2).length >= 3) parts.style = 0.3

  // עקביות עונתית: לא סוודר / מעיל עם מכנס קצר או סנדלים, ולא מגפיים עם מכנס קצר
  const shortLegs = bottom && SHORT_BOTTOMS.has(bottom.item.subcategory)
  const openShoes = shoes && OPEN_SHOES.has(shoes.item.subcategory)
  const warmUp = pieces.some((p) => (p.slot === 'layer' && p.clo >= 0.25) || p.slot === 'outer' || p.item.subcategory === 'warm_top')
  if (warmUp && (shortLegs || openShoes)) parts.season = -1.6
  if (shortLegs && shoes && ['chelsea', 'boots'].includes(shoes.item.subcategory)) parts.season = (parts.season || 0) - 0.8

  // פרופורציות: עליון אוברסייז + מכנס רחב = הרבה נפח
  const top = pieces.find((p) => p.slot === 'top')
  const bFit = bottom?.item.fit
  const tFit = top?.item.fit
  if (tFit === 'oversized' && ['wide', 'barrel', 'oversized'].includes(bFit)) parts.proportion = occ.f[0] >= 2 && occ.id !== 'casual' ? -0.6 : -0.3
  else if (tFit === 'oversized' && ['slim', 'skinny', 'straight'].includes(bFit)) parts.proportion = 0.25
  else if (['wide', 'barrel'].includes(bFit) && ['slim', 'regular', 'cropped'].includes(tFit)) parts.proportion = 0.2

  // למידה מאישורים / דחיות
  let aff = 0
  for (let i = 0; i < pieces.length; i++) for (let j = i + 1; j < pieces.length; j++) aff += affinity.get(pairKey(pieces[i].item.id, pieces[j].item.id)) || 0
  parts.feedback = clamp(aff * 0.6, -1.5, 0.4)

  // חידוש: לא לחזור על תלבושת (או על "אותו לוק" עם פריטים זהים) מהשבועות האחרונים
  const ids = new Set(pieces.filter((p) => p.slot !== 'shoes' && p.slot !== 'outer').map((p) => p.item.id))
  const sigs = new Set(pieces.filter((p) => p.slot !== 'shoes' && p.slot !== 'outer').map((p) => signature(p.item)))
  let novelty = 0
  for (const r of recent) {
    const fade = 1 - r.age / 31
    const overlap = [...ids].filter((id) => r.ids.has(id)).length / Math.max(1, ids.size)
    if (overlap >= 0.6) novelty -= 2 * fade
    const sigOverlap = [...sigs].filter((s) => r.sigs.has(s)).length / Math.max(1, sigs.size)
    if (sigOverlap >= 0.75 && overlap < 0.6) novelty -= 0.8 * fade
  }
  parts.novelty = novelty

  if (ctx.rainy && !hasOuter && T < 24) parts.rain = -0.4

  const score = Object.values(parts).reduce((a, b) => a + (b || 0), 0)
  return { score, parts, clo, target, colorNote: color.note, patternNote: pattern.note }
}

// ---------- בחירת אירוע לפי יום ----------

export function occasionForDay(dateStr, weekly = DEFAULT_WEEKLY_OCCASIONS) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  return weekly?.[dow] || weekly?.[String(dow)] || DEFAULT_WEEKLY_OCCASIONS[dow]
}

// ---------- המנוע ----------

const K = { top: 7, layer: 5, outer: 5, bottom: 6, shoes: 4, onepiece: 5 }

/**
 * יוצר תלבושות.
 * @param {Array} items  הפריטים של המשתמש (status active בלבד ייבחרו)
 * @param {object} ctx
 *   occasion   מזהה אירוע (work / casual / workout / dinner / night_out / formal)
 *   weather    תוצאה של fetchWeather (אופציונלי)
 *   today      "YYYY-MM-DD"
 *   history    תלבושות קודמות [{ item_ids, status: worn|rejected|suggested, for_date }]
 *   prefs      { dislikedColors, dislikedPatterns, trendWeight (0-2), rotation (0-2) }
 *   lockedIds  פריטים שחייבים להיות בתלבושת ("לבנות סביב הפריט הזה")
 *   excludeIds פריטים שלא להציע (למשל אחרי "משהו אחר")
 *   seed       לגיוון: אותו seed = אותה תוצאה
 *   count      כמה תלבושות להחזיר (הראשונה היא ההמלצה)
 * @returns {{ outfits: Array, warnings: string[], temps, trends }}
 */
export function generateOutfits(items, ctx = {}) {
  const today = ctx.today || new Date().toISOString().slice(0, 10)
  const styles = chosenStyles(ctx.prefs)
  const baseOcc = OCCASION_BY_ID[ctx.occasion] || OCCASION_BY_ID.casual
  // הסגנון מזיז את רמת הלבוש האידיאלית (מחויט למעלה, סטריט למטה), בתוך הטווח של האירוע
  const fShift = styles.length && !baseOcc.sport ? styles.reduce((a, st) => a + (st.formality || 0), 0) / styles.length : 0
  const occ = fShift && baseOcc.f ? { ...baseOcc, ideal: clamp(baseOcc.ideal + fShift, baseOcc.f[0], baseOcc.f[1]) } : baseOcc
  const win = OCCASION_WINDOWS[occ.id] || { window: [8, 20], carry: true }
  // תיקון אישי ("קר לי" / "חם לי", ±°C) ולאימון: מתלבשים כאילו חם יותר (גוף בתנועה)
  const shift = (Number(ctx.prefs?.tempOffset) || 0) + (occ.sport ? 8 : 0)
  const raw = windowTemps(ctx.weather, win.window)
  const temps = { ...raw, main: raw.main + shift, low: raw.low + shift, high: raw.high + shift, uv: ctx.weather?.uv ?? null, shift }
  const rainy = isRainy(ctx.weather, temps.rain)
  const prefs = ctx.prefs || {}
  const trends = ctx.trends || seasonFor(new Date(dayNum(today) * 86400000))
  const trendWeight = prefs.trendWeight ?? 1
  const rotationWeight = prefs.rotation ?? 1
  const rng = makeRng(`${ctx.seed ?? ''}|${today}|${occ.id}`)
  const history = ctx.history || []
  const locked = new Set(ctx.lockedIds || [])
  const excluded = new Set((ctx.excludeIds || []).filter((id) => !locked.has(id)))

  const usable = items.filter((it) => (it.status ?? 'active') === 'active' && slotOf(it) && !excluded.has(it.id))
  const usage = usageStats(items, history, today)
  // ממוצע שימוש לקטגוריה (לאיזון הרוטציה)
  const catAvg = {}
  for (const it of usable) {
    const c = (catAvg[it.category] ||= { n: 0, sum: 0 })
    c.n++
    c.sum += usage.count60.get(it.id) || 0
  }

  const sctx = { occ, temps, rainy, prefs, trends, trendWeight, styles }
  const scored = usable
    .filter((it) => locked.has(it.id) || allowedFor(it, occ, { prefs, T: temps.main }))
    .map((it) => {
      const base = itemScore(it, sctx)
      const avg = catAvg[it.category].sum / catAvg[it.category].n
      const rot = rotationScore(it, usage, today, avg)
      return { item: it, slot: slotOf(it), score: base.score, trendWhy: base.trendWhy, trend: base.trend, style: base.style, rot: rot.score * rotationWeight, days: rot.days, clo: cloOf(it), noise: rng() * 0.8 }
    })

  const bySlot = {}
  for (const p of scored) (bySlot[p.slot] ||= []).push(p)
  const lockedBySlot = {}
  for (const p of scored) if (locked.has(p.item.id)) lockedBySlot[p.slot] = p
  const cands = (slot) => {
    if (lockedBySlot[slot]) return [lockedBySlot[slot]]
    let list = bySlot[slot] || []
    // באימון: פריט רגיל (טי-שירט, סניקרס) רק כשאין בארון פריט ספורט לאותו חלק
    if (occ.sport && list.some((p) => SUB_BY_ID[p.item.subcategory]?.sport)) list = list.filter((p) => SUB_BY_ID[p.item.subcategory]?.sport || !WORKOUT_OK.has(p.item.subcategory))
    // צינון קשיח לחולצות, שמלות ומכנסיים: אם יש מספיק פריטים "נחים", לא מציעים את מה שנלבש ממש עכשיו
    // "נח" = לא נלבש בתקופת הצינון *וגם* מתאים למזג האוויר ולאירוע (לא גופייה בקור רק כי היא לא נלבשה)
    if (slot === 'top' || slot === 'onepiece' || slot === 'bottom') {
      const bestFit = Math.max(...list.map((p) => p.score))
      const rested = list.filter((p) => !(p.days < cooldownOf(p.item)) && p.score >= bestFit - 1.5)
      if (rested.length >= 1) list = rested
    }
    return list.slice().sort((a, b) => b.score + b.rot + b.noise - (a.score + a.rot + a.noise)).slice(0, K[slot])
  }

  // תלבושות אחרונות לחישוב חידוש
  const recent = history
    .filter((o) => o.for_date && (o.status === 'worn' || o.status === 'suggested') && daysBetween(o.for_date, today) >= 0 && daysBetween(o.for_date, today) <= 30)
    .map((o) => {
      const its = (o.item_ids || []).map((id) => items.find((i) => i.id === id)).filter(Boolean).filter((i) => i.category !== 'shoes' && i.category !== 'outer')
      return { age: daysBetween(o.for_date, today), ids: new Set(its.map((i) => i.id)), sigs: new Set(its.map(signature)) }
    })
    .filter((r) => r.ids.size && !(r.age === 0 && ctx.ignoreToday))
  const affinity = pairAffinity(history, today)
  const cctx = { temps, occ, affinity, recent, trends, trendWeight, rainy }

  const tops = cands('top')
  const layers = [null, ...cands('layer')]
  const outers = [null, ...cands('outer')]
  const bottoms = cands('bottom')
  const shoes = cands('shoes')
  const ones = occ.sport ? [] : cands('onepiece')
  const warnings = []
  if (!shoes.length) warnings.push(occ.sport ? 'אין נעלי ספורט מתויגות בארון' : 'אין נעליים מתאימות בארון לאירוע הזה')
  const separatesOk = tops.length && bottoms.length && shoes.length
  if (!separatesOk && !ones.length) {
    if (!tops.length) warnings.push(occ.sport ? 'אין חולצות ספורט מתויגות' : 'אין חולצות מתאימות לאירוע הזה')
    if (!bottoms.length) warnings.push(occ.sport ? 'אין מכנסי ספורט מתויגים' : 'אין מכנסיים / חצאיות מתאימים לאירוע הזה')
  }

  const lockOne = lockedBySlot.onepiece
  const lockSep = lockedBySlot.top || lockedBySlot.bottom
  const combos = []
  const push = (pieces) => {
    const r = comboScore(pieces, cctx)
    combos.push({ pieces, ...r, score: r.score + pieces.reduce((s, p) => s + p.noise * 0.25, 0) / pieces.length })
  }
  for (const l of layers) for (const o of outers) for (const s of shoes) {
    if (!lockOne) for (const t of tops) for (const b of bottoms) push([t, l, o, b, s].filter(Boolean))
    if (!lockSep) for (const d of ones) push([d, l, o, s].filter(Boolean))
  }
  // פריט נעול שלא נכנס לאף צירוף (למשל מעיל נעול) - מסננים צירופים בלעדיו
  const mustHave = [...locked].filter((id) => scored.some((p) => p.item.id === id))
  const valid = combos.filter((c) => mustHave.every((id) => c.pieces.some((p) => p.item.id === id)))
  valid.sort((a, b) => b.score - a.score)

  if (!valid.length) return { outfits: [], warnings: warnings.length ? warnings : ['אין מספיק פריטים מתויגים כדי להרכיב תלבושת'], temps, trends, occasion: occ.id }

  // בחירה: דגימה משוקללת מבין הטובים (גיוון בין לחיצות "משהו אחר"), ואז חלופות שונות
  const best = valid[0].score
  const top6 = valid.slice(0, 6).filter((c) => c.score >= best - 1)
  const weights = top6.map((c) => Math.exp((c.score - best) / 0.35))
  let r = rng() * weights.reduce((a, b) => a + b, 0)
  let first = top6[0]
  for (let i = 0; i < top6.length; i++) {
    r -= weights[i]
    if (r <= 0) {
      first = top6[i]
      break
    }
  }
  const chosen = [first]
  const count = ctx.count ?? 3
  const mainIds = (c) => c.pieces.filter((p) => p.slot !== 'shoes' && p.slot !== 'outer').map((p) => p.item.id)
  for (const c of valid) {
    if (chosen.length >= count) break
    if (chosen.includes(c)) continue
    const ids = mainIds(c)
    if (chosen.every((x) => ids.filter((id) => mainIds(x).includes(id)).length <= Math.max(0, ids.length - 2))) chosen.push(c)
  }

  if (temps.known !== false && first.clo - first.target < -0.4 && temps.main < 20)
    warnings.push(
      lockedBySlot.top || lockedBySlot.bottom || lockedBySlot.onepiece
        ? 'התלבושת קלילה מדי למזג האוויר, אולי בלי הנעילה?'
        : first.pieces.some((p) => p.slot === 'layer') && first.pieces.some((p) => p.slot === 'outer')
          ? 'קר מאוד: גם עם השכבות כדאי צעיף, כפפות וגופייה תרמית'
          : scored.some((p) => (p.slot === 'layer' || p.slot === 'outer') && p.clo >= 0.3)
          ? 'התלבושת קלילה למזג האוויר, כדאי להוסיף שכבה חמה'
          : 'חסר בארון פריט חם מספיק למזג האוויר הזה (סוודר / ז׳קט / מעיל)'
    )
  else if (temps.known !== false && first.clo - first.target > 0.45 && locked.size)
    warnings.push('הפריט הנעול חם מדי למזג האוויר של היום')
  if (temps.known !== false)
    for (const p of first.pieces)
      if (locked.has(p.item.id) && SUB_BY_ID[p.item.subcategory]?.minT != null && temps.main < SUB_BY_ID[p.item.subcategory].minT - 3)
        warnings.push(`${itemLabel(p.item)} קליל מדי ל-${Math.round(temps.main - (temps.shift || 0))}°`)
      else if (locked.has(p.item.id) && SUB_BY_ID[p.item.subcategory]?.maxT != null && temps.main > SUB_BY_ID[p.item.subcategory].maxT + 3)
        warnings.push(`${itemLabel(p.item)} חם מדי ל-${Math.round(temps.main - (temps.shift || 0))}°`)
  if (warnings.some((w) => w.endsWith('°') && w.includes(' חם מדי ל-'))) warnings.splice(warnings.indexOf('הפריט הנעול חם מדי למזג האוויר של היום'), warnings.includes('הפריט הנעול חם מדי למזג האוויר של היום') ? 1 : 0)
  const outfits = chosen.map((c) => finish(c, { scored, temps, occ, win, rainy, trends, today, hasHistory: usage.last.size > 0 }))
  return { outfits, warnings, temps, trends, occasion: occ.id }
}

// ---------- הסבר + שכבה לקחת ----------

const SLOT_ORDER = { outer: 0, layer: 1, top: 2, onepiece: 2, bottom: 3, shoes: 4 }
const TREND_WHY = {
  color: (it, tr) => `${COLOR_BY_ID[it.color]?.label}: מהצבעים הבולטים של ${tr.label}`,
  pattern: (it, tr) => `${PATTERN_BY_ID[it.pattern]?.label}: באופנה ב${tr.label}`,
  sub: (it, tr) => `${SUB_BY_ID[it.subcategory]?.label}: מהפריטים המובילים של ${tr.label}`,
  material: (it, tr) => `טקסטורה שבאופנה ב${tr.label}`,
  fit: (it, tr) => `גזרה שבאופנה ב${tr.label}`,
  tags: (it, tr) => `באופנה ב${tr.label}`,
}
const hh = (h) => `${String(h).padStart(2, '0')}:00`
const verb = (it) => itemLabel(it)

function finish(c, { scored, temps, occ, win, rainy, trends, hasHistory }) {
  const pieces = [...c.pieces].sort((a, b) => SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot])
  const reasons = []

  // מזג אוויר
  // לתצוגה: הטמפרטורה האמיתית (בלי התיקון האישי / תוספת האימון)
  const shown = (t) => Math.round(t - (temps.shift || 0))
  const T = shown(temps.main)
  const top = pieces.find((p) => p.slot === 'top')
  const bottom = pieces.find((p) => p.slot === 'bottom')
  const layer = pieces.find((p) => p.slot === 'layer')
  const outer = pieces.find((p) => p.slot === 'outer')
  const shortSleeve = top && ['tshirt', 'tank', 'polo', 'crop_top', 'sport_top'].includes(top.item.subcategory)
  const shortLegs = bottom && ['shorts', 'tailored_shorts', 'sport_shorts', 'skirt'].includes(bottom.item.subcategory)
  const sleeves = top ? (shortSleeve ? 'שרוול קצר' : 'שרוול ארוך') : ''
  const over = [layer && SUB_BY_ID[layer.item.subcategory]?.label, outer && SUB_BY_ID[outer.item.subcategory]?.label].filter(Boolean).join(' ו')
  const legs = bottom ? (shortLegs ? 'מכנס קצר' : ['skirt', 'midi_skirt'].includes(bottom.item.subcategory) ? 'חצאית' : 'מכנס ארוך') : ''
  const look = [over ? `${sleeves ? `${sleeves} עם ` : ''}${over}` : sleeves, legs].filter(Boolean).join(', ')
  if (temps.known !== false) reasons.push(`${T}° מורגש${look ? `, ${look}` : ''}`)

  // שכבה לקחת: הקצה הקר של החלון דורש יותר בידוד
  let extra = null
  if (win.carry && temps.known !== false) {
    const need = targetClo(temps.low) - c.clo
    const inOutfit = new Set(pieces.map((p) => p.item.id))
    // שכבה לקחת רק כשהקצה הקר באמת קריר (מתחת ל-22°), ואם כבר יש שכבה - רק כשחסר הרבה
    if (temps.low < 22 && need >= (layer ? 0.25 : 0.15) && (temps.high - temps.low >= 6 || need >= 0.25) && !outer) {
      const options = scored
        .filter((p) => (p.slot === 'layer' || p.slot === 'outer') && !inOutfit.has(p.item.id) && !(p.slot === 'layer' && layer))
        .map((p) => ({ p, fit: -Math.abs(p.clo - need) * 3 + p.score + p.rot * 0.3 + (OPEN_FRONT.has(p.item.subcategory) ? 0.3 : 0) }))
        .sort((a, b) => b.fit - a.fit)
      if (options[0]) {
        const when = temps.lowHour != null && temps.lowHour < 12 ? `בבוקר (${hh(temps.lowHour)})` : temps.lowHour != null ? `בערב (${hh(temps.lowHour)})` : 'בקצוות היום'
        extra = { item: options[0].p.item, reason: `${when} מורגש ${shown(temps.low)}°, כדאי לקחת ${verb(options[0].p.item)}` }
      }
    } else if (occ.id === 'work' && temps.main >= 26 && !layer && !outer) {
      const light = scored.filter((p) => p.slot === 'layer' && p.clo <= 0.3 && !inOutfit.has(p.item.id)).sort((a, b) => b.score + b.rot - (a.score + a.rot))[0]
      if (light) extra = { item: light.item, reason: `למשרד הממוזג: ${verb(light.item)} בתיק` }
    }
    if ((layer || outer) && temps.high - temps.main >= 5) {
      const at = temps.highHour != null ? `בשעה ${hh(temps.highHour)}` : 'בצהריים'
      reasons.push(`${at} כבר ${shown(temps.high)}°, אפשר להוריד את ה${layer ? 'שכבה' : 'מעיל'}`)
    }
  }

  if (c.colorNote) reasons.push(c.colorNote)
  if (c.patternNote) reasons.push(c.patternNote)
  if (temps.uv >= 8 && !occ.evening) reasons.push(`UV גבוה (${temps.uv}), משקפי שמש וכובע`)
  const shoesP = pieces.find((p) => p.slot === 'shoes')
  const closed = shoesP && !OPEN_SHOES.has(shoesP.item.subcategory)
  if (rainy) reasons.push(`צפוי גשם (${temps.rain}%)${closed ? ', נעליים סגורות' : ''}${outer ? ' ומעיל' : ''}, ולא לשכוח מטרייה`)

  // רוטציה: הפריט שהכי הרבה זמן לא נלבש
  const forgotten = pieces.filter((p) => p.slot !== 'shoes').sort((a, b) => (b.days === Infinity ? 1e9 : b.days) - (a.days === Infinity ? 1e9 : a.days))[0]
  if (forgotten && forgotten.days === Infinity && hasHistory) reasons.push(`${verb(forgotten.item)} עוד לא נלבש/ה דרך האפליקציה, הגיע הזמן`)
  else if (forgotten && forgotten.days !== Infinity && forgotten.days >= 10) reasons.push(`${verb(forgotten.item)} לא נלבש/ה כבר ${forgotten.days} ימים`)

  // טרנד
  const trendy = pieces.filter((p) => p.trendWhy && p.trend >= 0.25).sort((a, b) => b.trend - a.trend)[0]
  if (trendy && trends) reasons.push(TREND_WHY[trendy.trendWhy](trendy.item, trends))

  return {
    items: pieces.map((p) => p.item),
    slots: Object.fromEntries(pieces.map((p) => [p.slot, p.item.id])),
    extra,
    reasons: reasons.slice(0, 5),
    score: Math.round(c.score * 100) / 100,
    clo: Math.round(c.clo * 100) / 100,
    targetClo: Math.round(c.target * 100) / 100,
    parts: c.parts,
  }
}

// ---------- תמונת מצב של הארון ----------

/** סטטיסטיקה לארון: כמה פריטים, כמה נלבשו ב-30 יום, מה נשכח, מה הכי נלבש. */
export function closetStats(items, history, today) {
  const active = items.filter((i) => (i.status ?? 'active') === 'active' && slotOf(i))
  const usage = usageStats(items, history, today)
  const withDays = active.map((it) => {
    const last = usage.last.get(it.id)
    return { item: it, days: last ? daysBetween(last, today) : null, count: usage.count60.get(it.id) || 0 }
  })
  const worn30 = withDays.filter((x) => x.days != null && x.days <= 30).length
  const forgotten = withDays
    // פריט שעוד לא נלבש נחשב "נשכח" רק אם הוא בארון יותר מחודש
    .filter((x) => (x.days == null ? !x.item.created_at || daysBetween(String(x.item.created_at).slice(0, 10), today) > 30 : x.days > 30))
    .sort((a, b) => (b.days ?? 1e9) - (a.days ?? 1e9))
  const most = withDays.filter((x) => x.count > 0).sort((a, b) => b.count - a.count).slice(0, 5)
  const byCategory = {}
  for (const it of active) byCategory[it.category] = (byCategory[it.category] || 0) + 1
  return {
    total: active.length,
    drafts: items.filter((i) => i.status === 'draft').length,
    laundry: items.filter((i) => i.status === 'laundry').length,
    worn30,
    utilization: active.length ? Math.round((worn30 / active.length) * 100) : 0,
    forgotten,
    most,
    byCategory,
  }
}

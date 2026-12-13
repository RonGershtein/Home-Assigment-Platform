// סגנונות לבוש אישיים (מהמחקר, דצמבר 2026). כל אחד בוחר עד שניים בהעדפות (prefs.style).
// אותו מבנה כמו פרופיל טרנד (משקלים -1..1 לסוגים / צבעים / דוגמאות / גזרות / תגיות),
// ועוד formality: הזזה של רמת הלבוש האידיאלית (±0.5) בתוך הטווח של האירוע.
// הסגנון חזק מטרנד, אבל לא גובר על מזג אוויר או רמת לבוש של האירוע.

export const STYLES = [
  {
    id: 'smart_casual', label: 'סמארט קז׳ואל', hint: 'הייטק תל אביבי: טי-שירט נקי, אוברשירט, ג׳ינס / צ׳ינו, סניקרס',
    subcategories: { tshirt: 0.3, polo: 0.4, casual_shirt: 0.5, overshirt: 0.5, jeans: 0.4, chinos: 0.4, sneakers: 0.4, longsleeve: 0.2 },
    colors: { white: 0.3, navy: 0.3, grey: 0.2, khaki: 0.2, denim_dark: 0.2 },
    patterns: { graphic: -0.4, camo: -0.5 },
  },
  {
    id: 'minimal', label: 'מינימליסטי', hint: 'קוויט לאקז׳רי: גוונים שקטים, גזרה נקייה, בלי לוגו',
    formality: 0.3,
    subcategories: { knit_top: 0.5, sweater: 0.4, trousers: 0.5, shirt: 0.4, trench: 0.5, coat: 0.4, loafers: 0.5, flats: 0.3, hoodie: -0.4 },
    colors: { cream: 0.5, beige: 0.4, camel: 0.5, grey: 0.3, charcoal: 0.4, black: 0.3, navy: 0.3, fuchsia: -0.5, orange: -0.4, yellow: -0.4 },
    patterns: { graphic: -0.8, camo: -0.8, animal: -0.5, print: -0.4, checks: -0.2 },
    tags: { statement: -0.5, distressed: -0.5, embellished: -0.4 },
  },
  {
    id: 'old_money', label: 'אולד מאני / פרפי', hint: 'פולו, מכופתרת, צ׳ינו, קרדיגן, מוקסינים',
    formality: 0.3,
    subcategories: { polo: 0.5, shirt: 0.5, chinos: 0.5, linen_pants: 0.4, cardigan: 0.5, blazer: 0.5, loafers: 0.7, midi_skirt: 0.3, sneakers: -0.2, hoodie: -0.5 },
    colors: { navy: 0.5, cream: 0.5, white: 0.4, camel: 0.4, brown: 0.3, light_blue: 0.4, burgundy: 0.3 },
    patterns: { stripes: 0.3, checks: 0.3, graphic: -0.8, camo: -0.8 },
    fits: { slim: 0.2, skinny: -0.4, oversized: -0.3 },
  },
  {
    id: 'scandi', label: 'סקנדינבי', hint: 'גוונים בהירים ורכים, מכנס רפוי, טרנץ׳, נעליים שטוחות',
    subcategories: { trousers: 0.3, shirt: 0.3, trench: 0.4, cardigan: 0.4, jeans: 0.3, flats: 0.4, loafers: 0.3, knit_top: 0.3 },
    colors: { cream: 0.5, beige: 0.5, brown: 0.3, khaki: 0.3, grey: 0.3, black: 0.3, fuchsia: -0.4, multi: -0.5 },
    patterns: { animal: -0.4 },
    fits: { wide: 0.3, straight: 0.2 },
  },
  {
    id: 'streetwear', label: 'סטריט', hint: 'קפוצ׳ון, קרגו, סניקרס, הדפסים, גזרה רחבה',
    formality: -0.4,
    subcategories: { hoodie: 0.7, sweatshirt: 0.6, tshirt: 0.4, cargo: 0.6, jeans: 0.3, sneakers: 0.6, bomber: 0.6, loafers: -0.4, dress_shoes: -0.7, blazer: -0.4, trousers: -0.3 },
    colors: { black: 0.4, grey: 0.3, olive: 0.4, white: 0.3 },
    patterns: { graphic: 0.6, camo: 0.3 },
    fits: { oversized: 0.4, wide: 0.4, skinny: -0.5 },
    tags: { chunky: 0.4 },
  },
  {
    id: 'athleisure', label: 'אתלז׳ר', hint: 'נוחות ספורטיבית גם מחוץ לאימון',
    formality: -0.4,
    subcategories: { sport_layer: 0.5, sweatpants: 0.5, leggings: 0.4, sneakers: 0.5, hoodie: 0.4, sport_shoes: 0.3, sweatshirt: 0.3, dress_shoes: -0.6 },
    colors: { black: 0.3, grey: 0.4, navy: 0.3, cream: 0.3 },
  },
  {
    id: 'utility', label: 'יוטיליטי / וורקוור', hint: 'אוברשירט, קרגו, מגפונים, גווני זית וחאקי',
    subcategories: { overshirt: 0.7, cargo: 0.7, chinos: 0.4, boots: 0.5, chelsea: 0.4, light_jacket: 0.3 },
    colors: { olive: 0.6, khaki: 0.6, beige: 0.3, navy: 0.3, brown: 0.4, rust: 0.4 },
    tags: { embellished: -0.4, sheer: -0.4 },
  },
  {
    id: 'coastal', label: 'ים תיכוני', hint: 'פשתן, לבן ותכלת, סנדלים, מכופתרת פתוחה',
    subcategories: { linen_pants: 0.7, casual_shirt: 0.5, polo: 0.4, tailored_shorts: 0.5, dress_casual: 0.5, sandals: 0.5, loafers: 0.3 },
    colors: { white: 0.5, cream: 0.5, light_blue: 0.5, navy: 0.3, sage: 0.4 },
    patterns: { stripes: 0.3 },
    materials: { linen: 0.6 },
  },
  {
    id: 'tailored', label: 'מחויט / עסקי', hint: 'מכופתרת, מכנס מחויט, בלייזר, נעלי עור',
    formality: 0.5,
    subcategories: { shirt: 0.6, trousers: 0.6, blazer: 0.7, knit_top: 0.4, loafers: 0.5, dress_shoes: 0.5, heels: 0.3, flats: 0.3, sneakers: -0.3, shorts: -0.7, hoodie: -0.6 },
    colors: { navy: 0.4, grey: 0.4, charcoal: 0.4, white: 0.4, light_blue: 0.4 },
    patterns: { pinstripe: 0.4, graphic: -0.6 },
  },
  {
    id: 'romantic', label: 'רומנטי', hint: 'בלאוזות, חצאית מידי, פסטלים, בלרינות',
    subcategories: { blouse: 0.6, midi_skirt: 0.6, dress_casual: 0.4, flats: 0.5, knit_dress: 0.3, cargo: -0.5 },
    colors: { cream: 0.4, butter: 0.4, pink: 0.5, lilac: 0.5, sage: 0.3, brown: 0.2 },
    patterns: { floral: 0.5, dots: 0.4, graphic: -0.7, camo: -0.7 },
    tags: { pleated: 0.4, sheer: 0.2 },
    materials: { lace: 0.3 },
  },
  {
    id: 'colorful', label: 'צבעוני', hint: 'בסיס רגוע ועוד פריט או שניים בצבע חזק',
    colors: { purple: 0.5, blue: 0.5, orange: 0.5, pink: 0.4, teal: 0.5, red: 0.3 },
    tags: { statement: 0.4 },
  },
]

export const STYLE_BY_ID = Object.fromEntries(STYLES.map((s) => [s.id, s]))

/** הסגנונות שבחר המשתמש (עד שניים, רק מזהים מוכרים). */
export function chosenStyles(prefs) {
  const raw = Array.isArray(prefs?.style) ? prefs.style : prefs?.style ? [prefs.style] : []
  return raw.filter((id) => STYLE_BY_ID[id]).slice(0, 2).map((id) => STYLE_BY_ID[id])
}

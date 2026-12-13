// טקסונומיה משותפת: קטגוריות, צבעים, דוגמאות, חומרים ואירועים.
// הקובץ הזה הוא JavaScript טהור בלי תלויות, ומיובא גם מהאפליקציה (Vite)
// וגם מפונקציות ה-Edge (Deno). אל תוסיף כאן import של ספריות.

// ---------- קטגוריות ----------
// slot: איפה הפריט יושב בתלבושת.
//   top = עליון בסיסי, layer = שכבת ביניים (סוודר / בלייזר), outer = מעיל,
//   bottom = מכנס / חצאית, onepiece = שמלה / אוברול, shoes = נעליים,
//   accessory = אקססוריז (נשמר בקטלוג, עדיין לא נבחר ע"י המנוע).
export const CATEGORIES = [
  { id: 'top', label: 'עליון', icon: '👕' },
  { id: 'layer', label: 'שכבה', icon: '🧶' },
  { id: 'outer', label: 'מעיל / ז׳קט', icon: '🧥' },
  { id: 'bottom', label: 'מכנס / חצאית', icon: '👖' },
  { id: 'onepiece', label: 'שמלה / אוברול', icon: '👗' },
  { id: 'shoes', label: 'נעליים', icon: '👟' },
  { id: 'accessory', label: 'אקססוריז', icon: '👜' },
]

// תתי-קטגוריות עם ברירות מחדל: f = רשמיות 1-5, w = חמימות 1-5,
// sport = פריט ספורט, minT / maxT = טווח טמפרטורה (מורגשת) שבו הפריט הגיוני.
// basic = מוצג בתיוג המהיר (השאר תחת "עוד סוגים"). בלי בד: החום נקבע מהסוג (קצרה / ארוכה דקה / ארוכה עבה).
export const SUBCATEGORIES = [
  // עליון
  { id: 'tshirt', cat: 'top', label: 'חולצה קצרה', f: 2, w: 1, basic: true },
  { id: 'longsleeve', cat: 'top', label: 'חולצה ארוכה דקה', f: 2, w: 2, basic: true },
  { id: 'warm_top', cat: 'top', label: 'חולצה ארוכה עבה', f: 2, w: 3, maxT: 21, basic: true },
  { id: 'shirt', cat: 'top', label: 'חולצה מכופתרת', f: 4, w: 2, basic: true },
  { id: 'tank', cat: 'top', label: 'גופייה', f: 1, w: 1, minT: 22 },
  { id: 'polo', cat: 'top', label: 'פולו', f: 3, w: 1 },
  { id: 'casual_shirt', cat: 'top', label: 'חולצה מכופתרת קז׳ואל', f: 3, w: 2 },
  { id: 'blouse', cat: 'top', label: 'חולצה מחויטת / בלאוזה', f: 4, w: 1 },
  { id: 'knit_top', cat: 'top', label: 'סריג דק', f: 3, w: 2 },
  { id: 'crop_top', cat: 'top', label: 'קרופ טופ', f: 2, w: 1, minT: 20 },
  { id: 'sport_top', cat: 'top', label: 'חולצת ספורט', f: 1, w: 1, sport: true },
  // שכבה
  { id: 'sweater', cat: 'layer', label: 'סוודר', f: 3, w: 3, maxT: 20, basic: true },
  { id: 'cardigan', cat: 'layer', label: 'קרדיגן', f: 3, w: 2, maxT: 23, basic: true },
  { id: 'sweatshirt', cat: 'layer', label: 'סווטשירט', f: 2, w: 3, maxT: 21 },
  { id: 'hoodie', cat: 'layer', label: 'קפוצ׳ון', f: 1, w: 3, maxT: 21, basic: true },
  { id: 'blazer', cat: 'layer', label: 'בלייזר', f: 5, w: 2, maxT: 26, basic: true },
  { id: 'vest', cat: 'layer', label: 'וסט / אפודה', f: 3, w: 2, maxT: 22 },
  { id: 'overshirt', cat: 'layer', label: 'אוברשירט', f: 2, w: 2, maxT: 24 },
  { id: 'sport_layer', cat: 'layer', label: 'שכבת ספורט', f: 1, w: 2, sport: true, maxT: 20 },
  // מעיל / ז'קט
  { id: 'light_jacket', cat: 'outer', label: 'ז׳קט קל', f: 2, w: 2, maxT: 22, basic: true },
  { id: 'denim_jacket', cat: 'outer', label: 'ז׳קט ג׳ינס', f: 2, w: 2, maxT: 22 },
  { id: 'leather_jacket', cat: 'outer', label: 'ז׳קט עור', f: 3, w: 3, maxT: 20, basic: true },
  { id: 'bomber', cat: 'outer', label: 'בומבר', f: 2, w: 3, maxT: 19 },
  { id: 'trench', cat: 'outer', label: 'טרנץ׳', f: 4, w: 3, maxT: 19 },
  { id: 'coat', cat: 'outer', label: 'מעיל', f: 4, w: 4, maxT: 15, basic: true },
  { id: 'puffer', cat: 'outer', label: 'מעיל פוך', f: 2, w: 5, maxT: 12, basic: true },
  { id: 'windbreaker', cat: 'outer', label: 'מעיל רוח / ספורט', f: 1, w: 2, sport: true, maxT: 20 },
  // מכנס / חצאית
  { id: 'jeans', cat: 'bottom', label: 'ג׳ינס', f: 2, w: 3, basic: true },
  { id: 'chinos', cat: 'bottom', label: 'מכנס ארוך', f: 3, w: 2, basic: true },
  { id: 'trousers', cat: 'bottom', label: 'מכנס מחויט', f: 4, w: 2, basic: true },
  { id: 'cargo', cat: 'bottom', label: 'מכנס דגמ״ח / קרגו', f: 2, w: 2 },
  { id: 'linen_pants', cat: 'bottom', label: 'מכנס פשתן', f: 3, w: 1, minT: 20 },
  { id: 'shorts', cat: 'bottom', label: 'מכנס קצר', f: 1, w: 1, minT: 23, basic: true },
  { id: 'tailored_shorts', cat: 'bottom', label: 'מכנס קצר מחויט', f: 2, w: 1, minT: 23 },
  { id: 'sweatpants', cat: 'bottom', label: 'טרנינג', f: 1, w: 3, maxT: 24, basic: true },
  { id: 'skirt', cat: 'bottom', label: 'חצאית קצרה', f: 3, w: 1, minT: 18, basic: true },
  { id: 'midi_skirt', cat: 'bottom', label: 'חצאית מידי / מקסי', f: 3, w: 2, basic: true },
  { id: 'sport_shorts', cat: 'bottom', label: 'מכנס ספורט קצר', f: 1, w: 1, sport: true, minT: 16, basic: true },
  { id: 'leggings', cat: 'bottom', label: 'טייץ / מכנס ספורט ארוך', f: 1, w: 2, sport: true, basic: true },
  // שמלה / אוברול
  { id: 'dress_casual', cat: 'onepiece', label: 'שמלה יומיומית', f: 2, w: 1, minT: 18, basic: true },
  { id: 'dress_elegant', cat: 'onepiece', label: 'שמלה ערב / אלגנטית', f: 5, w: 1, basic: true },
  { id: 'knit_dress', cat: 'onepiece', label: 'שמלה עבה / סריג', f: 3, w: 3, maxT: 20, basic: true },
  { id: 'jumpsuit', cat: 'onepiece', label: 'אוברול', f: 3, w: 2 },
  // נעליים
  { id: 'sneakers', cat: 'shoes', label: 'סניקרס', f: 2, w: 2, basic: true },
  { id: 'sport_shoes', cat: 'shoes', label: 'נעלי ספורט / ריצה', f: 1, w: 2, sport: true, basic: true },
  { id: 'loafers', cat: 'shoes', label: 'מוקסינים / לואפרס', f: 4, w: 2 },
  { id: 'dress_shoes', cat: 'shoes', label: 'נעליים אלגנטיות', f: 5, w: 2, basic: true },
  { id: 'boots', cat: 'shoes', label: 'מגפיים', f: 3, w: 4, maxT: 20, basic: true },
  { id: 'chelsea', cat: 'shoes', label: 'מגפוני צ׳לסי', f: 3, w: 3, maxT: 22 },
  { id: 'sandals', cat: 'shoes', label: 'סנדלים', f: 1, w: 1, minT: 22, basic: true },
  { id: 'flip_flops', cat: 'shoes', label: 'כפכפים', f: 1, w: 1, minT: 24, basic: true },
  { id: 'heels', cat: 'shoes', label: 'עקבים', f: 5, w: 1, basic: true },
  { id: 'flats', cat: 'shoes', label: 'נעליים שטוחות / בלרינות', f: 3, w: 1, basic: true },
  // אקססוריז
  { id: 'bag', cat: 'accessory', label: 'תיק', f: 3, w: 1 },
  { id: 'belt', cat: 'accessory', label: 'חגורה', f: 3, w: 1 },
  { id: 'hat', cat: 'accessory', label: 'כובע', f: 2, w: 1 },
  { id: 'scarf', cat: 'accessory', label: 'צעיף', f: 3, w: 3 },
  { id: 'jewelry', cat: 'accessory', label: 'תכשיט / שעון', f: 3, w: 1 },
]

// ---------- צבעים ----------
// neutral = משתלב כמעט עם הכל. earth = גוון אדמה (משתלב טוב עם ניטרליים ועם אחרים מאותה משפחה).
// hue = גוון בתלת-מאה מעלות, לחישוב הרמוניה בין צבעים "חזקים".
export const COLORS = [
  { id: 'black', label: 'שחור', hex: '#111111', neutral: true },
  { id: 'white', label: 'לבן', hex: '#fafafa', neutral: true },
  { id: 'cream', label: 'שמנת / אוף-וויט', hex: '#efe9dc', neutral: true },
  { id: 'grey', label: 'אפור', hex: '#9ca3af', neutral: true },
  { id: 'charcoal', label: 'אפור כהה', hex: '#3f4146', neutral: true },
  { id: 'navy', label: 'נייבי', hex: '#1f2a44', neutral: true },
  { id: 'beige', label: 'בז׳', hex: '#d6c3a5', neutral: true },
  { id: 'camel', label: 'קאמל', hex: '#b5844f', neutral: true, earth: true },
  { id: 'brown', label: 'חום', hex: '#6b4429', neutral: true, earth: true },
  { id: 'denim_light', label: 'ג׳ינס בהיר', hex: '#8fb0d4', neutral: true },
  { id: 'denim_dark', label: 'ג׳ינס כהה', hex: '#2e4a72', neutral: true },
  { id: 'khaki', label: 'חאקי', hex: '#a69a6f', neutral: true, earth: true },
  { id: 'olive', label: 'זית', hex: '#5b6236', earth: true, hue: 70 },
  { id: 'sage', label: 'מרווה', hex: '#a3b18a', earth: true, hue: 90 },
  { id: 'green', label: 'ירוק', hex: '#2f7a46', hue: 140 },
  { id: 'teal', label: 'טורקיז', hex: '#1c8c8c', hue: 180 },
  { id: 'light_blue', label: 'תכלת', hex: '#a9cbe8', hue: 205, soft: true },
  { id: 'blue', label: 'כחול', hex: '#2453c4', hue: 220 },
  { id: 'purple', label: 'סגול', hex: '#6b3fa0', hue: 275 },
  { id: 'lilac', label: 'לילך', hex: '#c8b4e0', hue: 270, soft: true },
  { id: 'pink', label: 'ורוד', hex: '#f2b8c6', hue: 345, soft: true },
  { id: 'fuchsia', label: 'פוקסיה', hex: '#c2185b', hue: 335 },
  { id: 'burgundy', label: 'בורדו', hex: '#6d1f2f', earth: true, hue: 350 },
  { id: 'red', label: 'אדום', hex: '#c62828', hue: 0 },
  { id: 'rust', label: 'חלודה / טרקוטה', hex: '#a4502a', earth: true, hue: 20 },
  { id: 'orange', label: 'כתום', hex: '#ef7d1a', hue: 30 },
  { id: 'mustard', label: 'חרדל', hex: '#c99a1e', earth: true, hue: 45 },
  { id: 'yellow', label: 'צהוב', hex: '#f5d547', hue: 52, soft: true },
  { id: 'butter', label: 'צהוב חמאה', hex: '#f3e4a2', hue: 50, soft: true },
  { id: 'multi', label: 'צבעוני / רב-צבעי', hex: 'conic', hue: null },
]

// ---------- דוגמאות ----------
// bold = דוגמה "חזקה" (לא יותר מאחת בתלבושת). family = לזיהוי התנגשויות.
export const PATTERNS = [
  { id: 'solid', label: 'חלק', bold: false },
  { id: 'texture', label: 'טקסטורה עדינה (סריג, קורדרוי)', bold: false },
  { id: 'pinstripe', label: 'פסים דקים', bold: false, family: 'stripes' },
  { id: 'stripes', label: 'פסים', bold: true, family: 'stripes' },
  { id: 'checks', label: 'משבצות', bold: true, family: 'checks' },
  { id: 'houndstooth', label: 'פפיטה / הרינגבון', bold: false, family: 'checks' },
  { id: 'floral', label: 'פרחוני', bold: true, family: 'print' },
  { id: 'dots', label: 'נקודות', bold: true, family: 'print' },
  { id: 'animal', label: 'חיות (נמר, זברה)', bold: true, family: 'print' },
  { id: 'print', label: 'הדפס אחר', bold: true, family: 'print' },
  { id: 'graphic', label: 'הדפס גרפי / לוגו', bold: true, family: 'graphic' },
  { id: 'camo', label: 'הסוואה', bold: true, family: 'print' },
]

// ---------- חומרים ----------
export const MATERIALS = [
  { id: 'cotton', label: 'כותנה' },
  { id: 'linen', label: 'פשתן' },
  { id: 'denim', label: 'ג׳ינס' },
  { id: 'wool', label: 'צמר' },
  { id: 'knit', label: 'סריג' },
  { id: 'cashmere', label: 'קשמיר' },
  { id: 'fleece', label: 'פליז' },
  { id: 'leather', label: 'עור' },
  { id: 'suede', label: 'זמש' },
  { id: 'corduroy', label: 'קורדרוי' },
  { id: 'velvet', label: 'קטיפה' },
  { id: 'silk', label: 'משי / סאטן' },
  { id: 'lace', label: 'תחרה' },
  { id: 'shearling', label: 'פרווה / שרלינג' },
  { id: 'synthetic', label: 'סינתטי / טכני' },
  { id: 'nylon', label: 'ניילון' },
]

// ---------- גזרה ----------
export const FITS = [
  { id: 'skinny', label: 'צמוד מאוד (סקיני)' },
  { id: 'slim', label: 'צר' },
  { id: 'regular', label: 'רגיל' },
  { id: 'straight', label: 'ישר' },
  { id: 'wide', label: 'רחב' },
  { id: 'barrel', label: 'חבית (באראל)' },
  { id: 'oversized', label: 'אוברסייז' },
  { id: 'cropped', label: 'קצר / קרופ' },
]

// ---------- תגיות נוספות ----------
export const TAGS = [
  { id: 'distressed', label: 'קרוע / משופשף' },
  { id: 'chunky', label: 'מסיבי (סוליה עבה)' },
  { id: 'sheer', label: 'שקוף' },
  { id: 'statement', label: 'פריט בולט' },
  { id: 'waterproof', label: 'עמיד למים' },
  { id: 'cropped', label: 'קצר' },
  { id: 'pleated', label: 'קפלים' },
  { id: 'fringe', label: 'פרנזים' },
  { id: 'embellished', label: 'נצנצים / עיטורים' },
]

// ---------- אירועים ----------
// f = טווח רשמיות [min, max], ideal = רשמיות אידיאלית.
// blocked = תתי-קטגוריות שלא נכנסות. sport = תלבושת ספורט בלבד.
// evening = לחשב לפי טמפרטורת ערב. bold = בונוס לפריט בולט / צבע.
export const OCCASIONS = [
  {
    // עבודה בסגנון ישראלי (הייטק / משרד קז'ואל): ג'ינס או צ'ינו, טי-שירט איכותי / פולו / מכופתרת, סניקרס נקיים
    id: 'work', label: 'עבודה', icon: '💼', f: [2, 3], ideal: 2.6,
    blocked: ['tank', 'crop_top', 'shorts', 'sport_shorts', 'sweatpants', 'leggings', 'flip_flops', 'sport_top', 'sport_layer', 'sport_shoes', 'windbreaker'],
  },
  {
    id: 'meeting', label: 'פגישה חשובה', icon: '🤝', f: [3, 4], ideal: 3.5,
    blocked: ['tank', 'crop_top', 'shorts', 'tailored_shorts', 'sport_shorts', 'sweatpants', 'leggings', 'flip_flops', 'sandals', 'sport_top', 'sport_layer', 'sport_shoes', 'windbreaker', 'hoodie', 'sweatshirt', 'graphic'],
  },
  {
    id: 'casual', label: 'יום-יום', icon: '☕', f: [1, 3], ideal: 2,
    blocked: ['sport_top', 'sport_layer', 'sport_shorts', 'leggings', 'dress_elegant', 'heels', 'dress_shoes'],
  },
  {
    id: 'workout', label: 'אימון', icon: '🏋️', f: [1, 1], ideal: 1, sport: true,
  },
  {
    id: 'dinner', label: 'מסעדה', icon: '🍽️', f: [2, 4], ideal: 3, evening: true,
    blocked: ['tank', 'shorts', 'sport_shorts', 'sweatpants', 'leggings', 'flip_flops', 'sport_top', 'sport_layer', 'sport_shoes', 'windbreaker', 'hoodie'],
  },
  {
    id: 'date', label: 'דייט', icon: '💫', f: [2, 4], ideal: 3.2, evening: true, bold: true,
    blocked: ['tank', 'shorts', 'sport_shorts', 'sweatpants', 'leggings', 'flip_flops', 'sport_top', 'sport_layer', 'sport_shoes', 'windbreaker', 'hoodie', 'sweatshirt'],
  },
  {
    id: 'night_out', label: 'יציאה', icon: '🎉', f: [2, 4], ideal: 3, evening: true, bold: true,
    blocked: ['sweatpants', 'sport_shorts', 'leggings', 'sport_top', 'sport_layer', 'sport_shoes', 'windbreaker', 'flip_flops'],
  },
  {
    // ארוחת שישי: חולצה מכופתרת (לבנה מקבלת בונוס) + צ'ינו, שמלה
    id: 'shabbat', label: 'ארוחת שישי', icon: '🕯️', f: [3, 4], ideal: 3, evening: true,
    blocked: ['tank', 'crop_top', 'shorts', 'sport_shorts', 'sweatpants', 'leggings', 'flip_flops', 'sport_top', 'sport_layer', 'sport_shoes', 'windbreaker', 'hoodie', 'graphic'],
  },
  {
    // חתונה / אירוע ערב בישראל: בדרך כלל רשמיות 4, חליפה ועניבה נדירות. נשים: בלי לבן
    id: 'formal', label: 'חתונה / אירוע', icon: '🥂', f: [3, 5], ideal: 4, evening: true,
    blocked: ['tshirt', 'tank', 'crop_top', 'shorts', 'tailored_shorts', 'sport_shorts', 'sweatpants', 'leggings', 'cargo', 'flip_flops', 'sneakers', 'sport_top', 'sport_layer', 'sport_shoes', 'windbreaker', 'hoodie', 'sweatshirt', 'puffer', 'graphic'],
  },
]

// חלון השעות שבו לובשים את התלבושת לכל אירוע (לחישוב בוקר קר / צהריים חם / ערב קריר)
// carry = האם להציע שכבה "לקחת איתך" כשהקצוות של החלון קרים בהרבה מהבסיס.
export const OCCASION_WINDOWS = {
  work: { window: [7, 19], carry: true },
  casual: { window: [9, 21], carry: true },
  workout: { window: [6, 21], carry: false },
  dinner: { window: [19, 23], carry: true },
  night_out: { window: [20, 23], carry: true },
  formal: { window: [18, 23], carry: true },
  meeting: { window: [8, 18], carry: true },
  date: { window: [19, 23], carry: true },
  shabbat: { window: [18, 23], carry: true },
}

// ---------- בידוד (clo) ----------
// ערכי בידוד טיפוסיים לבגד לפי ASHRAE 55 / ISO 9920 (ערכים מעוגלים). הפריט האמיתי מתוקן לפי
// "חמימות" שהמשתמש נתן (1-5) ביחס לחמימות ברירת המחדל של תת-הקטגוריה.
export const CLO = {
  tshirt: 0.08, warm_top: 0.32, tank: 0.1, polo: 0.17, shirt: 0.25, casual_shirt: 0.25, blouse: 0.19, longsleeve: 0.18, knit_top: 0.22, crop_top: 0.05, sport_top: 0.07,
  sweater: 0.3, cardigan: 0.25, sweatshirt: 0.34, hoodie: 0.36, blazer: 0.36, vest: 0.13, overshirt: 0.34, sport_layer: 0.25,
  light_jacket: 0.3, denim_jacket: 0.35, leather_jacket: 0.4, bomber: 0.4, trench: 0.45, coat: 0.6, puffer: 0.65, windbreaker: 0.3,
  jeans: 0.24, chinos: 0.22, trousers: 0.22, cargo: 0.22, linen_pants: 0.15, shorts: 0.06, tailored_shorts: 0.08, sweatpants: 0.28,
  skirt: 0.14, midi_skirt: 0.23, sport_shorts: 0.05, leggings: 0.12,
  dress_casual: 0.23, dress_elegant: 0.25, knit_dress: 0.45, jumpsuit: 0.3,
  sneakers: 0.03, sport_shoes: 0.03, loafers: 0.03, dress_shoes: 0.03, boots: 0.1, chelsea: 0.06, sandals: 0.02, flip_flops: 0.01, heels: 0.02, flats: 0.02,
}
export const BASE_CLO = 0.06 // תחתונים + גרביים

// לוח שבועי ברירת מחדל (0 = ראשון, כמו Date.getDay()).
export const DEFAULT_WEEKLY_OCCASIONS = { 0: 'work', 1: 'work', 2: 'work', 3: 'work', 4: 'work', 5: 'casual', 6: 'casual' }
export const WEEKDAYS_HE = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת']

// ---------- עזרים ----------
const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]))
export const CATEGORY_BY_ID = byId(CATEGORIES)
export const SUB_BY_ID = byId(SUBCATEGORIES)
export const COLOR_BY_ID = byId(COLORS)
export const PATTERN_BY_ID = byId(PATTERNS)
export const MATERIAL_BY_ID = byId(MATERIALS)
export const FIT_BY_ID = byId(FITS)
export const TAG_BY_ID = byId(TAGS)
export const OCCASION_BY_ID = byId(OCCASIONS)

export const subcategoriesOf = (cat) => SUBCATEGORIES.filter((s) => s.cat === cat)

/** שם תצוגה לפריט: השם שנתן המשתמש, או "טי-שירט נייבי" וכו'. */
export function itemLabel(item) {
  if (item.name) return item.name
  const sub = SUB_BY_ID[item.subcategory]?.label || CATEGORY_BY_ID[item.category]?.label || 'פריט'
  // "ג׳ינס" + "ג׳ינס כהה" = "ג׳ינס כהה" (בלי כפילות)
  if (item.subcategory === 'jeans' && String(item.color).startsWith('denim')) return COLOR_BY_ID[item.color].label
  const color = colorWord(item.color, GENDER[item.subcategory])
  return color ? `${sub} ${color}` : sub
}

// התאמת מין ומספר: "חולצה לבנה", "סנדלים שחורים", "נעליים אלגנטיות שחורות"
const GENDER = {
  tshirt: 'f', longsleeve: 'f', warm_top: 'f', shirt: 'f', tank: 'f', casual_shirt: 'f', blouse: 'f', sport_top: 'f',
  sport_layer: 'f', skirt: 'f', midi_skirt: 'f', dress_casual: 'f', dress_elegant: 'f', knit_dress: 'f', belt: 'f',
  sneakers: 'fp', sport_shoes: 'fp', dress_shoes: 'fp', flats: 'fp',
  loafers: 'mp', boots: 'mp', chelsea: 'mp', sandals: 'mp', flip_flops: 'mp', heels: 'mp',
}
const INFLECT = {
  black: ['שחור', 'שחורה', 'שחורים', 'שחורות'],
  white: ['לבן', 'לבנה', 'לבנים', 'לבנות'],
  grey: ['אפור', 'אפורה', 'אפורים', 'אפורות'],
  charcoal: ['אפור כהה', 'אפורה כהה', 'אפורים כהים', 'אפורות כהות'],
  green: ['ירוק', 'ירוקה', 'ירוקים', 'ירוקות'],
  blue: ['כחול', 'כחולה', 'כחולים', 'כחולות'],
  purple: ['סגול', 'סגולה', 'סגולים', 'סגולות'],
  pink: ['ורוד', 'ורודה', 'ורודים', 'ורודות'],
  red: ['אדום', 'אדומה', 'אדומים', 'אדומות'],
  orange: ['כתום', 'כתומה', 'כתומים', 'כתומות'],
  yellow: ['צהוב', 'צהובה', 'צהובים', 'צהובות'],
  brown: ['חום', 'חומה', 'חומים', 'חומות'],
}
const FORM = { m: 0, f: 1, mp: 2, fp: 3 }
export function colorWord(color, gender = 'm') {
  const forms = INFLECT[color]
  return forms ? forms[FORM[gender] ?? 0] : COLOR_BY_ID[color]?.label
}

/** ערכי ברירת מחדל לפריט לפי תת-הקטגוריה. */
export function defaultsFor(subcategory) {
  const s = SUB_BY_ID[subcategory]
  return s ? { category: s.cat, formality: s.f, warmth: s.w } : {}
}

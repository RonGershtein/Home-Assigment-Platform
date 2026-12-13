// פרופיל טרנדים עונתי. נבנה מסקירת טרנדים (דצמבר 2026), ראה docs/fashion-research.md למקורות.
// המנוע נותן בונוס / קנס קטן לפי הטבלאות כאן, כך שהטרנדים "מטים" את הבחירה
// אבל לא גוברים על כללי הבסיס (רשמיות, מזג אוויר, צבעים).
//
// ערכים: מספר בין -1 ל-1. חיובי = באופנה, שלילי = פחות באופנה.
// לעדכון עונה: הוסף פרופיל חדש ל-TREND_PROFILES ועדכן את seasonFor().

export const TREND_PROFILES = {
  'ss26': {
    id: 'ss26',
    label: 'אביב-קיץ 2026',
    updated: '2026-12-13',
    summary: [
      'צבע השנה של פנטון: Cloud Dancer, אוף-וויט רך. לבן ושמנת בכל מקום.',
      'סגול ולילך הם צבע העונה (גם אצל גברים), לצד כחול קובלט וכחול קרחי, צהוב חמאה, אדום עגבנייה וליים.',
      'טיילורינג רך וזורם, מכנסיים רחבים, חולצות בשרוול קצר.',
      'מכנסיים קצרים, קצרים יותר מבעבר, גם מחויטים, עם לואפרס.',
      'פרפ עם טוויסט: חולצה חצי מוכנסת, סוודר קולג׳ על הכתפיים.',
      'דוגמאות: נקודות, משבצות, הדפסי חיות, פרחים, פסים.',
      'נשים: בייבידול, תחרה, שקיפויות, פפלום, פרנזים.',
      'נעליים: סניקרס רטרו דקים, לואפרס (גם בלי עקב סגור), סנדלים.',
    ],
    colors: {
      white: 0.6, cream: 0.8, purple: 0.6, lilac: 0.7, blue: 0.6, light_blue: 0.5, butter: 0.6, yellow: 0.3,
      red: 0.3, fuchsia: 0.3, brown: 0.4, beige: 0.3, black: 0.2, sage: 0.3, green: 0.3, navy: 0.2,
    },
    patterns: { stripes: 0.4, dots: 0.4, checks: 0.3, animal: 0.3, floral: 0.3, pinstripe: 0.3, graphic: -0.3, camo: -0.3 },
    subcategories: {
      tailored_shorts: 0.6, linen_pants: 0.5, loafers: 0.6, casual_shirt: 0.4, polo: 0.4, knit_top: 0.3,
      blazer: 0.3, overshirt: 0.2, sandals: 0.2, light_jacket: 0.2, dress_casual: 0.3, midi_skirt: 0.3,
      sneakers: 0.2, cargo: 0.1,
    },
    materials: { linen: 0.6, lace: 0.4, silk: 0.3, cotton: 0.1, nylon: 0.1 },
    fits: { wide: 0.6, barrel: 0.5, straight: 0.4, oversized: 0.2, skinny: -0.7, slim: -0.1 },
    tags: { distressed: -0.6, chunky: -0.5, sheer: 0.3, fringe: 0.2, pleated: 0.3 },
    pairs: [['navy', 'cream'], ['white', 'blue'], ['brown', 'light_blue'], ['brown', 'blue'], ['khaki', 'white'], ['lilac', 'grey'], ['butter', 'navy'], ['brown', 'pink']],
    tonal: 0.3,
  },

  'aw26': {
    id: 'aw26',
    label: 'סתיו-חורף 2026/27',
    updated: '2026-12-13',
    summary: [
      'חום שוקולד הוא הצבע הדומיננטי, לצד שחור, אקרו, פחם, זית, בורדו/אוקסבלאד וגווני אבני חן (סגול מלכותי, אודם, אמטיסט).',
      'זמש הוא הטקסטורה של העונה, לצד עור, קטיפה, סאטן, שרלינג וסריגים עבים.',
      'מראה טונאלי: חום על חום, בורדו מכף רגל ועד ראש, בתנאי שיש ניגוד בטקסטורה.',
      'מעילים: מעיל צמר ארוך, טרנץ׳, ז׳קט עור, מעילי פרווה ושרלינג.',
      'מכנסיים רחבים וגבוהים (כשליש מהלוקים במסלולים של הגברים), ג׳ינס באראל ורחב, ג׳ינס כהה.',
      'משבצות, טרטן והריטג׳; וסטים סרוגים.',
      'נעליים: לואפרס זמש דקים, מגפוני צ׳לסי ומגפיים גבוהים, סניקרס רטרו דקים. סניקרס מסיביים יוצאים.',
      'יוצא: סקיני כברירת מחדל, ג׳ינס קרוע, מינימליזם "יוקרה שקטה" בבז׳. ג׳ינס באראל מתקרר, הישר-הרפוי עולה.',
      'השילוב של העונה: נייבי עם חום. גם אדום וזית, וסגול עם אדום.',
    ],
    colors: {
      brown: 0.9, purple: 0.6, burgundy: 0.6, black: 0.5, red: 0.5, olive: 0.5, cream: 0.5, navy: 0.4, charcoal: 0.4,
      camel: 0.4, green: 0.4, denim_dark: 0.4, rust: 0.3, mustard: 0.3, light_blue: 0.2, pink: 0.2, grey: 0.1,
      teal: 0, orange: -0.1, khaki: -0.1, denim_light: -0.2, beige: -0.4,
    },
    patterns: { checks: 0.6, houndstooth: 0.5, pinstripe: 0.4, texture: 0.4, animal: 0.4, floral: 0.3, stripes: 0.3, dots: 0.1, graphic: -0.4, camo: -0.4 },
    subcategories: {
      loafers: 0.8, chelsea: 0.5, boots: 0.4, trench: 0.6, coat: 0.7, leather_jacket: 0.5, vest: 0.5, blazer: 0.4,
      sweater: 0.4, cardigan: 0.3, trousers: 0.5, knit_dress: 0.3, midi_skirt: 0.3, sneakers: 0.1, shirt: 0.2, jeans: 0.2,
      knit_top: 0.2, sweatshirt: 0.1, warm_top: 0.2, puffer: 0.1, hoodie: -0.1, sweatpants: -0.2, cargo: -0.2,
    },
    materials: { suede: 0.8, leather: 0.5, velvet: 0.4, silk: 0.3, shearling: 0.5, corduroy: 0.4, wool: 0.4, cashmere: 0.4, knit: 0.3 },
    fits: { straight: 0.6, wide: 0.4, barrel: 0.2, slim: 0.1, regular: 0.1, oversized: 0.1, skinny: -0.5 },
    tags: { statement: 0.3, fringe: 0.3, embellished: 0.2, distressed: -0.5, chunky: -0.5 },
    pairs: [['navy', 'brown'], ['brown', 'pink'], ['burgundy', 'brown'], ['purple', 'red'], ['red', 'olive'], ['olive', 'brown'], ['camel', 'charcoal'], ['cream', 'brown'], ['brown', 'light_blue'], ['navy', 'burgundy']],
    tonal: 0.5,
  },

  'ss27': {
    id: 'ss27',
    label: 'אביב-קיץ 2027',
    updated: '2026-12-13',
    summary: [
      'צבע השנה של פנטון ל-2027: Aqua Splash, טורקיז-מים בהיר. לצדו כחול עז (Luminous Blue של WGSN).',
      'הצבע חוזר והבז׳ יוצא: סגול, אדום, ורוד, כתום וטורקיז; שילובים כמו סגול-אדום, טורקיז-חום, כחול-כתום.',
      'גברים: פרפי צבעוני (פולו בגווני סורבה), ברמודה ומכנס קצר מחויט, חולצה מכופתרת קצרה, עליון צבעוני על חאקי.',
      'נשים: חצאית עד הברך ומידי, סריגה פתוחה / קרושה, שילוב הדפסים, מטאלי.',
      'גזרה: ג׳ינס ישר-רפוי במקום באראל; רחב עדיין קיים.',
      'דוגמאות: פרחים ופסים מובילים; "אותו הדפס בקנה מידה שונה".',
    ],
    colors: {
      teal: 0.8, blue: 0.7, purple: 0.5, red: 0.5, pink: 0.5, light_blue: 0.5, white: 0.5, orange: 0.4, lilac: 0.4,
      green: 0.4, butter: 0.3, yellow: 0.3, cream: 0.3, rust: 0.3, brown: 0.3, navy: 0.3, khaki: 0.2, sage: 0.2,
      fuchsia: 0.2, denim_light: 0.2, multi: 0.1, black: 0, grey: -0.2, charcoal: -0.2, beige: -0.4,
    },
    patterns: { floral: 0.5, stripes: 0.5, dots: 0.3, checks: 0.3, texture: 0.3, pinstripe: 0.2, print: 0.2, animal: 0.1, houndstooth: -0.1, graphic: -0.3, camo: -0.4 },
    subcategories: {
      tailored_shorts: 0.6, polo: 0.6, casual_shirt: 0.5, midi_skirt: 0.5, linen_pants: 0.4, knit_top: 0.4, loafers: 0.4,
      shorts: 0.3, blouse: 0.3, sandals: 0.3, sneakers: 0.3, flats: 0.3, dress_casual: 0.3, light_jacket: 0.3, skirt: 0.2,
      overshirt: 0.2, cardigan: 0.2, cargo: -0.2, sweatpants: -0.2,
    },
    materials: { linen: 0.5, silk: 0.3, lace: 0.2 },
    fits: { straight: 0.6, wide: 0.4, regular: 0.2, slim: 0.1, cropped: 0.1, barrel: 0, oversized: 0, skinny: -0.5 },
    tags: { sheer: 0.4, statement: 0.3, embellished: 0.2, pleated: 0.2, fringe: 0.1, chunky: -0.4, distressed: -0.5 },
    pairs: [['purple', 'red'], ['teal', 'brown'], ['red', 'teal'], ['teal', 'purple'], ['blue', 'orange'], ['pink', 'red'], ['teal', 'navy'], ['khaki', 'pink'], ['butter', 'navy'], ['blue', 'white']],
    tonal: 0.3,
  },
}

/**
 * איזה פרופיל טרנדים חל בתאריך נתון, לפי האקלים בתל אביב: קיץ 15.4-31.10, חורף 1.11-14.4.
 * לפי שנה (ss27, aw27...), ואם אין פרופיל לשנה הזאת - האחרון שיש מאותה עונה.
 */
export function seasonFor(date = new Date()) {
  const y = date.getFullYear()
  const m = date.getMonth() + 1
  const d = date.getDate()
  const summer = (m > 4 || (m === 4 && d >= 15)) && m <= 10
  const yy = summer ? y % 100 : (m >= 11 ? y : y - 1) % 100
  const kind = summer ? 'ss' : 'aw'
  for (let k = yy; k >= yy - 5; k--) if (TREND_PROFILES[`${kind}${k}`]) return TREND_PROFILES[`${kind}${k}`]
  return TREND_PROFILES[summer ? 'ss27' : 'aw26']
}

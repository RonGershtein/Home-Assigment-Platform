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
      'יוצא: סקיני כברירת מחדל, ג׳ינס קרוע, מינימליזם "יוקרה שקטה" בבז׳.',
    ],
    colors: {
      brown: 0.9, burgundy: 0.8, black: 0.4, cream: 0.4, charcoal: 0.4, olive: 0.4, purple: 0.6, camel: 0.5,
      navy: 0.3, denim_dark: 0.4, mustard: 0.3, rust: 0.3, green: 0.3, pink: 0.2, red: 0.2, beige: -0.2,
      denim_light: -0.2, orange: -0.2,
    },
    patterns: { checks: 0.7, houndstooth: 0.5, texture: 0.4, animal: 0.3, pinstripe: 0.3, stripes: 0.1, graphic: -0.4, camo: -0.3 },
    subcategories: {
      loafers: 0.8, chelsea: 0.5, boots: 0.4, trench: 0.6, coat: 0.7, leather_jacket: 0.5, vest: 0.5, blazer: 0.4,
      sweater: 0.4, cardigan: 0.3, trousers: 0.5, knit_dress: 0.3, midi_skirt: 0.3, sneakers: 0.1,
      puffer: 0.1, hoodie: -0.1, sweatpants: -0.2,
    },
    materials: { suede: 0.8, leather: 0.5, velvet: 0.4, silk: 0.3, shearling: 0.5, corduroy: 0.4, wool: 0.4, cashmere: 0.4, knit: 0.3 },
    fits: { wide: 0.6, barrel: 0.6, straight: 0.4, oversized: 0.2, skinny: -0.7, slim: -0.1 },
    tags: { distressed: -0.6, chunky: -0.5, statement: 0.2, fringe: 0.2 },
    pairs: [['brown', 'pink'], ['burgundy', 'brown'], ['camel', 'cream'], ['brown', 'black'], ['navy', 'black'], ['burgundy', 'navy'], ['camel', 'charcoal'], ['olive', 'brown'], ['brown', 'light_blue']],
    tonal: 0.5,
  },
}

/** איזה פרופיל טרנדים חל בתאריך נתון. אפריל-ספטמבר = קיץ, אוקטובר-מרץ = חורף. */
export function seasonFor(date = new Date()) {
  const m = date.getMonth() + 1
  return m >= 4 && m <= 9 ? TREND_PROFILES.ss26 : TREND_PROFILES.aw26
}

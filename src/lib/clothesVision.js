// זיהוי סוג הבגד והדוגמה מתמונה - במכשיר, בלי שרת ובלי LLM (אותו מודל MobileCLIP של זיהוי האוכל).
// התמונה מושווית לווקטורי טקסט מוכנים מראש לכל תת-קטגוריה ודוגמה (src/lib/clothesEmbeddings.json,
// נוצר ב-node scripts/build-clothes-embeddings.mjs). אם הקובץ עוד לא נוצר - הזיהוי פשוט לא זמין,
// והמסך נשאר עם תיוג ידני וזיהוי צבע מהפיקסלים.
// foodVision (ומודל התמונה) נטען רק כשבאמת מזהים - לא כשנכנסים למסך האופנה

// import.meta.glob מחזיר {} כשהקובץ לא קיים, כך שה-build לא נשבר
const files = import.meta.glob("./clothesEmbeddings.json");
const loader = files["./clothesEmbeddings.json"];
export const clothesVisionAvailable = Boolean(loader);

let cache = null;
async function labels() {
  if (cache) return cache;
  const { default: emb } = await loader();
  const raw = Uint8Array.from(atob(emb.data), (c) => c.charCodeAt(0));
  const int8 = new Int8Array(raw.buffer);
  const { dim, keys, scales } = emb;
  cache = keys.map((key, i) => {
    const v = new Float32Array(dim);
    for (let j = 0; j < dim; j++) v[j] = int8[i * dim + j] * scales[i];
    return { key, v };
  });
  return cache;
}

function softmaxTop(scored, k) {
  const max = Math.max(...scored.map((x) => x.sim));
  const ex = scored.map((x) => Math.exp((x.sim - max) * 100));
  const sum = ex.reduce((a, b) => a + b, 0);
  return scored.map((x, i) => ({ key: x.key, score: ex[i] / sum })).sort((a, b) => b.score - a.score).slice(0, k);
}

/**
 * מחזיר { subcategory: [{key, score}], pattern: [{key, score}] } או null אם הזיהוי לא זמין.
 * מפתחות בקובץ: "sub:tshirt", "pattern:stripes".
 */
export async function recognizeClothing(fileOrBlob) {
  if (!loader) return null;
  const { imageEmbedding } = await import("./foodVision");
  const [v, labs] = await Promise.all([imageEmbedding(fileOrBlob), labels()]);
  const group = (prefix) =>
    labs
      .filter((l) => l.key.startsWith(prefix))
      .map(({ key, v: l }) => {
        let s = 0;
        for (let j = 0; j < l.length; j++) s += l[j] * v[j];
        return { key: key.slice(prefix.length), sim: s };
      });
  return { subcategory: softmaxTop(group("sub:"), 3), pattern: softmaxTop(group("pattern:"), 2) };
}

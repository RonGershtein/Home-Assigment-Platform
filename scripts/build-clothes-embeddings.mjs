// יוצר את src/lib/clothesEmbeddings.json: הטבעת טקסט (MobileCLIP S0) לכל תת-קטגוריה ודוגמה, בדחיסת int8.
// בדפדפן נטען רק מודל התמונה (אותו של זיהוי האוכל), והתמונה מושווית לווקטורים האלה.
// מריצים פעם אחת (ואחרי כל שינוי בטקסונומיה):  node scripts/build-clothes-embeddings.mjs
// צריך גישה ל-huggingface.co (מוריד את מודל הטקסט בפעם הראשונה).
import { AutoTokenizer, CLIPTextModelWithProjection } from "@huggingface/transformers";
import { writeFileSync } from "node:fs";
import { SUB_LABELS, PATTERN_LABELS } from "./clothes-labels.mjs";
import { SUBCATEGORIES, PATTERNS } from "../supabase/functions/_shared/wardrobe/taxonomy.js";

const MODEL = "Xenova/mobileclip_s0";
const TEMPLATES = ["a photo of {}.", "a product photo of {}.", "a photo of {} lying flat on a bed.", "a photo of {} on a hanger."];

const tokenizer = await AutoTokenizer.from_pretrained(MODEL);
const textModel = await CLIPTextModelWithProjection.from_pretrained(MODEL, { dtype: "fp32" });
const norm = (v) => { const n = Math.hypot(...v); return v.map((x) => x / n); };

const entries = [
  ...SUBCATEGORIES.map((s) => {
    if (!SUB_LABELS[s.id]) throw new Error(`missing English label for subcategory ${s.id}`);
    return [`sub:${s.id}`, SUB_LABELS[s.id]];
  }),
  ...PATTERNS.map((p) => {
    if (!PATTERN_LABELS[p.id]) throw new Error(`missing English label for pattern ${p.id}`);
    return [`pattern:${p.id}`, PATTERN_LABELS[p.id]];
  }),
];

const keys = [];
const vectors = [];
for (const [key, label] of entries) {
  const texts = TEMPLATES.map((t) => t.replace("{}", label));
  const { text_embeds } = await textModel(tokenizer(texts, { padding: "max_length", truncation: true }));
  const dim = text_embeds.dims[1];
  const avg = new Array(dim).fill(0);
  for (let i = 0; i < texts.length; i++) {
    const v = norm(Array.from(text_embeds.data.slice(i * dim, (i + 1) * dim)));
    for (let j = 0; j < dim; j++) avg[j] += v[j] / texts.length;
  }
  keys.push(key);
  vectors.push(norm(avg));
}
const dim = vectors[0].length;
const scales = [];
const bytes = new Int8Array(keys.length * dim);
vectors.forEach((v, i) => {
  const s = Math.max(...v.map(Math.abs)) / 127;
  scales.push(s);
  for (let j = 0; j < dim; j++) bytes[i * dim + j] = Math.round(v[j] / s);
});
const out = { model: MODEL, dim, keys, scales: scales.map((s) => +s.toExponential(5)), data: Buffer.from(bytes.buffer).toString("base64") };
writeFileSync(new URL("../src/lib/clothesEmbeddings.json", import.meta.url), JSON.stringify(out));
console.log(`wrote ${keys.length} embeddings x ${dim} → src/lib/clothesEmbeddings.json`);

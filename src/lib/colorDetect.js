// זיהוי הצבע של בגד מתמונה, בלי מודל: מקטינים ל-64px, מעריכים את צבע הרקע מהשוליים,
// מקבצים (k-means) את הפיקסלים שאינם רקע ובוחרים את הצבע הקרוב בפלטה (במרחב Lab).
// מחזיר { color, color2 } עם מזהים מ-COLORS, או null אם לא הצליח.
import { COLORS } from "../../supabase/functions/_shared/wardrobe/taxonomy.js";

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToLab([r, g, b]) {
  const lin = (c) => {
    c /= 255;
    return c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92;
  };
  const R = lin(r), G = lin(g), B = lin(b);
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  const z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const PALETTE = COLORS.filter((c) => c.hex.startsWith("#")).map((c) => ({ id: c.id, lab: rgbToLab(hexToRgb(c.hex)) }));

export function nearestColor(rgb) {
  const lab = rgbToLab(rgb);
  let best = null;
  for (const p of PALETTE) {
    const d = dist(lab, p.lab);
    if (!best || d < best.d) best = { id: p.id, d };
  }
  return best.id;
}

export async function detectColors(fileOrBlob) {
  const bmp = await createImageBitmap(fileOrBlob).catch(() => null);
  if (!bmp) return null;
  const S = 64;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(bmp, 0, 0, S, S);
  bmp.close?.();
  const { data } = ctx.getImageData(0, 0, S, S);
  const px = (x, y) => {
    const i = (y * S + x) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  };

  // רקע: ממוצע השוליים (בגד מצולם על מיטה / קיר / רצפה)
  const border = [];
  for (let i = 0; i < S; i++) border.push(px(i, 0), px(i, S - 1), px(0, i), px(S - 1, i));
  const bgLab = rgbToLab(border.reduce((a, c) => [a[0] + c[0], a[1] + c[1], a[2] + c[2]], [0, 0, 0]).map((v) => v / border.length));

  // פיקסלים של הבגד: משוקלל למרכז, רחוקים מהרקע
  const pts = [];
  for (let y = 4; y < S - 4; y++)
    for (let x = 4; x < S - 4; x++) {
      const rgb = px(x, y);
      const lab = rgbToLab(rgb);
      if (dist(lab, bgLab) < 14) continue;
      const w = 1 - Math.hypot(x - S / 2, y - S / 2) / (S * 0.75);
      pts.push({ lab, rgb, w: Math.max(0.15, w) });
    }
  if (pts.length < 60) return null;

  // k-means עם 3 מרכזים
  let centers = [pts[0], pts[Math.floor(pts.length / 2)], pts[pts.length - 1]].map((p) => p.lab.slice());
  let assign = new Array(pts.length).fill(0);
  for (let it = 0; it < 8; it++) {
    assign = pts.map((p) => {
      let bi = 0;
      for (let k = 1; k < centers.length; k++) if (dist(p.lab, centers[k]) < dist(p.lab, centers[bi])) bi = k;
      return bi;
    });
    centers = centers.map((c, k) => {
      let sw = 0;
      const acc = [0, 0, 0];
      pts.forEach((p, i) => {
        if (assign[i] !== k) return;
        sw += p.w;
        acc[0] += p.lab[0] * p.w;
        acc[1] += p.lab[1] * p.w;
        acc[2] += p.lab[2] * p.w;
      });
      return sw ? acc.map((v) => v / sw) : c;
    });
  }
  const weights = centers.map((_, k) => pts.reduce((s, p, i) => s + (assign[i] === k ? p.w : 0), 0));
  const total = weights.reduce((a, b) => a + b, 0);
  const order = weights.map((w, k) => ({ k, share: w / total })).sort((a, b) => b.share - a.share);
  const rgbOf = (k) => {
    const members = pts.filter((_, i) => assign[i] === k);
    return [0, 1, 2].map((j) => members.reduce((s, p) => s + p.rgb[j], 0) / Math.max(1, members.length));
  };
  const color = nearestColor(rgbOf(order[0].k));
  const second = order[1] && order[1].share > 0.28 ? nearestColor(rgbOf(order[1].k)) : null;
  return { color, color2: second && second !== color ? second : null };
}

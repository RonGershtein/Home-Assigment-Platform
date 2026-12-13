import { Lock, LockOpen } from "lucide-react";
import { CATEGORY_BY_ID, COLOR_BY_ID, itemLabel, useClothingUrl } from "../../lib/fashion";

// רקע לפריט בלי תמונה: הצבע של הפריט + אייקון הקטגוריה
function swatch(color) {
  const c = COLOR_BY_ID[color];
  if (!c) return "hsl(var(--raised))";
  if (c.hex === "conic") return "conic-gradient(#e53935, #fdd835, #43a047, #1e88e5, #8e24aa, #e53935)";
  return c.hex;
}

export function ItemImage({ item, className = "", rounded = "rounded-2xl" }) {
  const url = useClothingUrl(item?.image_path);
  if (url) return <img src={url} alt={itemLabel(item)} loading="lazy" className={`object-cover bg-raised ${rounded} ${className}`} />;
  return (
    <div className={`grid place-items-center ring-1 ring-inset ring-line ${rounded} ${className}`} style={{ background: swatch(item?.color) }} aria-label={itemLabel(item ?? {})}>
      <span className="text-[28px] drop-shadow-sm">{CATEGORY_BY_ID[item?.category]?.icon ?? "👕"}</span>
    </div>
  );
}

// אריח פריט בתלבושת: תמונה, שם, ואפשרות "לנעול" (לבנות את התלבושת סביבו)
export function ItemTile({ item, locked, onLock, badge, onClick, dashed }) {
  return (
    <div className={`relative ${dashed ? "rounded-2xl border-2 border-dashed p-1" : ""}`}>
      <button type="button" className="press block w-full text-start" onClick={onClick}>
        <ItemImage item={item} className="w-full aspect-square" />
        <p className="mt-1.5 text-[13px] font-medium leading-tight line-clamp-2">{itemLabel(item)}</p>
      </button>
      {badge && <span className="absolute top-2 start-2 rounded-full bg-black/65 text-white text-[11px] font-medium px-2 py-0.5">{badge}</span>}
      {onLock && (
        <button
          type="button"
          onClick={onLock}
          aria-pressed={locked}
          aria-label={locked ? "ביטול נעילה" : "לבנות את התלבושת סביב הפריט הזה"}
          className={`press absolute top-1 end-1 grid place-items-center w-10 h-10 rounded-full ${locked ? "bg-accent text-accent-ink" : "bg-black/45 text-white"}`}
        >
          {locked ? <Lock size={15} /> : <LockOpen size={15} />}
        </button>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { Bell, Car, ChefHat, Gift, Landmark, ListChecks, Receipt, Scale, Shirt, ShoppingCart, Ticket } from "lucide-react";
import { useNutritionHidden } from "./nutritionVisibility";
import { useFashionHidden } from "./fashionVisibility";

// כל המדורים שאפשר לשים בסרגל התחתון (בית ו"עוד" קבועים). הבחירה נשמרת במכשיר.
export const SECTIONS = {
  shopping: { to: "/shopping", label: "קניות", icon: ShoppingCart, hint: "רשימת הקניות של הבית" },
  tasks: { to: "/tasks", label: "מטלות", icon: ListChecks, hint: "מה צריך לעשות ומתי" },
  money: { to: "/money", label: "כסף", icon: Landmark, hint: 'עו"ש, קופות, פיקדונות', match: ["/money", "/budget"] },
  budget: { to: "/budget", label: "תקציב", icon: Receipt, hint: "הכנסות והוצאות לפי קטגוריות" },
  nutrition: { to: "/nutrition", label: "תזונה", icon: Scale, hint: "משקל של שנינו, יומן אוכל, BMI ויעד קלוריות" },
  vouchers: { to: "/vouchers", label: "שוברים", icon: Ticket, hint: "לפי תוקף, קודים ואתרים" },
  gifts: { to: "/gifts", label: "מתנות", icon: Gift, hint: "מה קיבלנו בחתונה ומה נתנו באירועים" },
  recipes: { to: "/recipes", label: "מתכונים", icon: ChefHat, hint: "לינקים ומה אהבנו" },
  cars: { to: "/cars", label: "רכבים", icon: Car, hint: "טסט, ביטוח, טיפולים ותמונות לכל רכב" },
  fashion: { to: "/fashion", label: "אופנה", icon: Shirt, hint: "תלבושת להיום מתוך הארון שלך" },
  notifications: { to: "/notifications", label: "התראות", icon: Bell, hint: "מה נשלח, מתי, ומה כבוי" },
};
export const SECTION_ORDER = ["shopping", "tasks", "money", "budget", "nutrition", "vouchers", "gifts", "recipes", "cars", "fashion", "notifications"];
export const DEFAULT_TABS = ["shopping", "tasks", "money"];

const KEY = "homesync:tabs";
const EVENT = "tabs-change";

export function loadTabs() {
  try {
    const arr = JSON.parse(localStorage.getItem(KEY) || "null");
    if (Array.isArray(arr) && arr.length === 3 && arr.every((k) => SECTIONS[k]) && new Set(arr).size === 3) return arr;
  } catch {}
  return DEFAULT_TABS;
}

export function saveTabs(tabs) {
  try {
    if (tabs.join() === DEFAULT_TABS.join()) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify(tabs));
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

export function useTabs() {
  const [tabs, setTabs] = useState(loadTabs);
  useEffect(() => {
    const sync = () => setTabs(loadTabs());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return [tabs, saveTabs];
}

// מדורים שהמשתמש הסתיר במכשיר הזה (תזונה, אופנה)
export function useHiddenSections() {
  const [nutrition] = useNutritionHidden();
  const [fashion] = useFashionHidden();
  return [nutrition && "nutrition", fashion && "fashion"].filter(Boolean);
}

// הסרגל בפועל: מדור מוסתר מוחלף במדור הראשון מברירת המחדל שעוד לא בסרגל.
// hidden: מערך מפתחות (או true = תזונה, לתאימות לאחור)
export function effectiveTabs(tabs, hidden) {
  const set = new Set(hidden === true ? ["nutrition"] : Array.isArray(hidden) ? hidden : []);
  if (!tabs.some((k) => set.has(k))) return tabs;
  const out = [];
  for (const k of tabs) {
    if (!set.has(k)) out.push(k);
    else out.push(DEFAULT_TABS.find((d) => !tabs.includes(d) && !out.includes(d) && !set.has(d)) ?? SECTION_ORDER.find((d) => !tabs.includes(d) && !out.includes(d) && !set.has(d)));
  }
  return out;
}

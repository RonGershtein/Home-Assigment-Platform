import { useEffect, useState } from "react";

// הסתרת "אופנה" מהאפליקציה: נשמר במכשיר (localStorage), כמו הסתרת התזונה.
// הנתונים (הארון, ההיסטוריה) נשארים; רק המדור לא מוצג.
const KEY = "homesync:fashion-hidden";
const EVENT = "fashion-hidden-change";

export function isFashionHidden() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setFashionHidden(hidden) {
  try {
    if (hidden) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

export function useFashionHidden() {
  const [hidden, setHidden] = useState(isFashionHidden);
  useEffect(() => {
    const sync = () => setHidden(isFashionHidden());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return [hidden, setFashionHidden];
}

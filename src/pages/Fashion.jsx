import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SlidersHorizontal } from "lucide-react";
import { BackButton, Page } from "../components/Shell";
import { Segmented, Skeletons } from "../components/ui";
import { useTable } from "../hooks/useTable";
import { profileFor, saveProfile } from "../lib/fashion";
import TodayTab from "./fashion/TodayTab";
import ClosetTab from "./fashion/ClosetTab";
import HistoryTab from "./fashion/HistoryTab";
import PrefsSheet from "./fashion/PrefsSheet";

const TABS = [
  { value: "today", label: "היום" },
  { value: "closet", label: "הארון" },
  { value: "history", label: "היסטוריה" },
];

// אופנה: לכל אחד ארון משלו (לפי המשתמש המחובר), תלבושת יומית ממנוע חוקים, ותמונת מצב של הארון.
// הארון של בן/בת הזוג גלוי לצפייה בלבד (כמו "שנינו" במשקל). ?outfit=<id> פותח את ההצעה מהתראת הבוקר.
export default function Fashion({ user }) {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.value === params.get("tab")) ? params.get("tab") : "today";
  const setTab = (v) => setParams(v === "today" ? {} : { tab: v }, { replace: true });
  const pushedId = params.get("outfit");

  const me = user?.id ?? "demo";
  const items = useTable("wardrobe_items");
  const outfits = useTable("outfits");
  const profiles = useTable("fashion_profiles");
  const people = useTable("profiles");
  const [prefsOpen, setPrefsOpen] = useState(false);

  const myItems = useMemo(() => items.rows.filter((i) => i.user_id === me), [items.rows, me]);
  const myOutfits = useMemo(() => outfits.rows.filter((o) => o.user_id === me), [outfits.rows, me]);
  const owners = useMemo(() => [me, ...new Set(items.rows.map((i) => i.user_id).filter((u) => u && u !== me))], [items.rows, me]);
  const names = useMemo(() => new Map(people.rows.map((p) => [p.user_id, p.name])), [people.rows]);
  const nameOf = (uid) => names.get(uid) || (uid === me ? "אני" : "בן/בת הזוג");
  const profile = useMemo(() => profileFor(profiles.rows, me), [profiles.rows, me]);

  const save = async (patch) => {
    await saveProfile(me, patch);
    await profiles.refresh();
  };

  const loading = items.loading || outfits.loading || profiles.loading;

  return (
    <Page
      title="אופנה"
      back={<BackButton fallback={{ to: "/more", label: "עוד" }} />}
      action={
        <button type="button" className="icon-btn" aria-label="העדפות אופנה" onClick={() => setPrefsOpen(true)}>
          <SlidersHorizontal size={20} />
        </button>
      }
    >
      <Segmented value={tab} onChange={setTab} options={TABS} className="mb-4" />
      {loading ? (
        <Skeletons n={3} h={120} />
      ) : (
        <>
          {tab === "today" && (
            <TodayTab
              key={profile.updated_at ?? "p"}
              me={me}
              items={myItems}
              outfits={myOutfits}
              itemsApi={items}
              outfitsApi={outfits}
              profile={profile}
              pushedId={pushedId}
              goCloset={() => setTab("closet")}
            />
          )}
          {tab === "closet" && <ClosetTab me={me} owners={owners} nameOf={nameOf} allItems={items.rows} allOutfits={outfits.rows} itemsApi={items} />}
          {tab === "history" && <HistoryTab outfits={myOutfits} items={myItems} outfitsApi={outfits} />}
        </>
      )}
      <PrefsSheet open={prefsOpen} onClose={() => setPrefsOpen(false)} profile={profile} save={save} />
    </Page>
  );
}

-- HomeSync: אופנה. ארון אישי לכל אחד, תלבושת יומית ממנוע חוקים (בלי LLM), התראת בוקר.
-- מריצים ב-Supabase → SQL Editor (בטוח להריץ שוב).
-- הרשאות: כל אחד כותב רק את שלו; קריאה לכל הבית (כמו המשקל: "הארון של טל" לצפייה בלבד).

-- פריט לבוש. status: draft = צולם ועוד לא תויג, active = בארון, laundry = בכביסה (לא נבחר), archived = לא בשימוש
create table if not exists public.wardrobe_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  image_path text,
  name text,
  category text,
  subcategory text,
  color text,
  color2 text,
  pattern text not null default 'solid',
  material text,
  fit text,
  formality smallint check (formality between 1 and 5),
  warmth smallint check (warmth between 1 and 5),
  tags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'active', 'laundry', 'archived')),
  favorite boolean not null default false,
  wear_count integer not null default 0,
  last_worn_on date,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists wardrobe_items_user_idx on public.wardrobe_items (user_id, status);

-- תלבושת: הצעה (suggested), נלבשה (worn) או נדחתה (rejected). משמשת לרוטציה וללמידה מה אהבתם
create table if not exists public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  for_date date not null default current_date,
  occasion text not null default 'casual',
  item_ids uuid[] not null default '{}',
  extra_item_id uuid,
  status text not null default 'suggested' check (status in ('suggested', 'worn', 'rejected')),
  source text not null default 'app' check (source in ('app', 'push', 'plan')),
  weather jsonb,
  reasons jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists outfits_user_date_idx on public.outfits (user_id, for_date desc);

-- העדפות אופנה: מיקום למזג אוויר, אירוע ברירת מחדל לכל יום בשבוע, צבעים/דוגמאות שלא אוהבים, משקל טרנדים ורוטציה
create table if not exists public.fashion_profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  city text not null default 'תל אביב',
  lat double precision not null default 32.0853,
  lon double precision not null default 34.7818,
  timezone text not null default 'Asia/Jerusalem',
  weekly jsonb not null default '{"0":"work","1":"work","2":"work","3":"work","4":"work","5":"casual","6":"casual"}',
  prefs jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['wardrobe_items', 'outfits', 'fashion_profiles'] loop
    execute format('drop trigger if exists touch on public.%I', t);
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists household_read on public.%I', t);
    execute format('drop policy if exists own_write on public.%I', t);
    execute format('drop policy if exists own_update on public.%I', t);
    execute format('drop policy if exists own_delete on public.%I', t);
    execute format('create policy household_read on public.%I for select to authenticated using (true)', t);
    execute format('create policy own_write on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('create policy own_update on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('create policy own_delete on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t);
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- תמונות הבגדים: באקט פרטי, תיקייה לכל משתמש (<user_id>/<file>.jpg). קריאה לבית, כתיבה רק לתיקייה שלי
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wardrobe', 'wardrobe', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists wardrobe_read on storage.objects;
drop policy if exists wardrobe_insert on storage.objects;
drop policy if exists wardrobe_update on storage.objects;
drop policy if exists wardrobe_delete on storage.objects;
create policy wardrobe_read on storage.objects for select to authenticated using (bucket_id = 'wardrobe');
create policy wardrobe_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy wardrobe_update on storage.objects for update to authenticated
  using (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy wardrobe_delete on storage.objects for delete to authenticated
  using (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- התראת "מה ללבוש היום": כל רבע שעה, כל מכשיר בשעה שבחר (prefs.outfit_time). notify_log מונע כפילויות
do $$
begin
  if not exists (select 1 from cron.job where jobname = 'notify-outfit') then
    perform cron.schedule('notify-outfit', '*/15 * * * *', $c$select public.call_notify('outfit')$c$);
  end if;
end $$;

-- not valid: נאכף על כל כתיבה חדשה, אבל שורה ישנה חריגה לא מכשילה הרצה חוזרת של הקובץ
-- הקשחה (סקירת אבטחה): נתיב תמונה רק בתיקייה של הבעלים בבאקט, וגבולות גודל לשדות חופשיים
-- (מונע הפניה של סקריפט הקטלוג / הדפדפן לכתובות אחרות, ומטען כבד לפונקציית ההתראות)
alter table public.wardrobe_items drop constraint if exists wardrobe_items_image_path_check;
alter table public.wardrobe_items add constraint wardrobe_items_image_path_check
  check (image_path is null or (image_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]+$' and split_part(image_path, '/', 1) = user_id::text and position('..' in image_path) = 0)) not valid;
alter table public.wardrobe_items drop constraint if exists wardrobe_items_sizes_check;
alter table public.wardrobe_items add constraint wardrobe_items_sizes_check
  check (char_length(coalesce(name, '')) <= 80 and char_length(notes) <= 500 and cardinality(tags) <= 20) not valid;
-- 'plan' = תלבושת שנבחרה מראש בטאב "תכנון" (לערב / למחר)
alter table public.outfits drop constraint if exists outfits_source_check;
alter table public.outfits add constraint outfits_source_check check (source in ('app', 'push', 'plan'));
alter table public.outfits drop constraint if exists outfits_sizes_check;
alter table public.outfits add constraint outfits_sizes_check check (cardinality(item_ids) <= 12) not valid;

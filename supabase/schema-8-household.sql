-- HomeSync: כל האפליקציה רק לחברי הבית (household_members, נוצרת ב-schema-7-fashion.sql).
-- להריץ אחרי schema-7, ורק אחרי שבדקתם שברשימה מופיעים בדיוק בני הבית:
--   select u.email from public.household_members m join auth.users u on u.id = m.user_id;
--
-- מדיניות "restrictive" מצטרפת (AND) לכל ההרשאות הקיימות ולא מחליפה אותן: הפרטיות של התזונה נשארת,
-- והרצה חוזרת של קובצי הסכמה הישנים לא פותחת את הגישה מחדש. בטוח להריץ שוב.
-- ביטול לטבלה אחת: drop policy household_only on public.<table>;

begin;

do $$
declare t text;
begin
  if to_regprocedure('public.is_household()') is null then
    raise exception 'קודם להריץ את schema-7-fashion.sql';
  end if;
  if not exists (select 1 from public.household_members) then
    raise exception 'רשימת household_members ריקה: ההרצה הייתה נועלת את כולם בחוץ';
  end if;

  foreach t in array array[
    'shopping_items', 'item_categories', 'tasks', 'vouchers', 'gifts', 'recipes',
    'accounts', 'account_snapshots', 'tx_categories', 'transactions',
    'profiles', 'given_gifts', 'push_subscriptions',
    'nutrition_profiles', 'weight_entries', 'food_entries',
    'cars', 'car_services',
    'wardrobe_items', 'outfits', 'fashion_profiles'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists household_only on public.%I', t);
    execute format('create policy household_only on public.%I as restrictive for all to authenticated using ((select public.is_household())) with check ((select public.is_household()))', t);
  end loop;
end $$;

-- תמונות: שוברים, רכבים (באותו באקט) ובגדים. באקטים אחרים לא מושפעים
drop policy if exists household_only on storage.objects;
create policy household_only on storage.objects as restrictive for all to authenticated
  using (bucket_id not in ('vouchers', 'wardrobe') or (select public.is_household()))
  with check (bucket_id not in ('vouchers', 'wardrobe') or (select public.is_household()));

commit;

-- בדיקה: טבלאות ב-public שלא מוגנות ברשימת חברי הבית. צפוי: רק household_members ו-notify_log (חסומה לכולם)
select c.relname as not_household_only, c.relrowsecurity as rls_enabled
from pg_class c
where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
  and not exists (select 1 from pg_policy p where p.polrelid = c.oid and p.polname = 'household_only')
order by 1;

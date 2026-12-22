# אופנה: מה נשאר לעשות בבית (פעם אחת, ~15 דקות + צילום)

הסדר חשוב: קודם בסיס הנתונים, אחר כך הפונקציה, ורק בסוף האתר (אחרת הטאב ייפתח בלי טבלאות).

## 1. בסיס הנתונים - בוצע ב-22/12/2026 (schema-7 ו-schema-8 רצו על ה-DB האמיתי)
Supabase ← SQL Editor ← New query ← להדביק את כל `supabase/schema-7-fashion.sql` ← Run.
בטוח להריץ שוב. נבדק מקומית: רץ פעמיים בלי שגיאות, וה-RLS נאכף (כל אחד כותב רק לארון שלו, קורא את שניהם).

**חברי הבית:** רק מי שברשימת `household_members` רואה בגדים, תמונות, מיקום והיסטוריה. בהרצה הראשונה
כל המשתמשים שכבר קיימים ב-Supabase נכנסים אליה אוטומטית; אחר כך אף אחד לא נכנס לבד. מיד אחרי ההרצה:
```sql
select u.email from public.household_members m join auth.users u on u.id = m.user_id;
```
צריכים להופיע בדיוק שניכם. אם טל חסרה (למשל עוד אין לה משתמש), אחרי שיש לה משתמש:
```sql
insert into public.household_members (user_id) select id from auth.users where email = '<המייל של טל>';
```
ואם מופיע מישהו שלא אמור להיות שם:
```sql
delete from public.push_subscriptions where user_id = (select id from auth.users where email = '<מייל>');
delete from public.household_members where user_id = (select id from auth.users where email = '<מייל>');
```

### 1ב. אותה הגנה על כל האפליקציה
רק אחרי שהרשימה נכונה (מי שלא בה לא יראה כלום באפליקציה): להדביק את כל `supabase/schema-8-household.sql` ← Run.
מגביל לחברי הבית גם מטלות, קניות, חשבונות, שוברים, רכבים, תזונה, התראות ותמונות. הקובץ נעצר בלי לשנות כלום אם הרשימה ריקה.
בסוף מוצגות הטבלאות שלא מכוסות: צפוי לראות רק `household_members`, `notify_log` וטבלאות אפליקציית התינוק (`baby_*`).
אחר כך לפתוח את האפליקציה בשני הטלפונים ולוודא שהכל מופיע.

**עדיין כדאי:** Authentication ← Sign In / Providers ← "Allow new users to sign up" **כבוי** (שכבה נוספת).

## 2. פונקציית ההתראות - בוצע ב-22/12/2026 (כולל schema-9, התזמון)
מה שפרוס הוא קובץ של שורה אחת שמייבא את `notify/index.ts` מ-GitHub, נעול ל-commit 6064373.
לכן שינוי בקוד הפונקציה דורש פריסה מחדש; הפקודה כאן פורסת את הקבצים עצמם.
```bash
git fetch origin claude/wardrobe && git checkout claude/wardrobe
npx supabase functions deploy notify --project-ref nzxtivlplxqudctmnufi
```
אחרי הפריסה (ולא לפניה): להריץ ב-SQL Editor את `supabase/schema-9-outfit-cron.sql`, שמפעיל את התזמון.
(התראת הבוקר כבויה לכולם עד שמפעילים אותה בהעדפות, כך שהפריסה לא משנה כלום לאף אחד.)

## 3. האתר - בוצע ב-22/12/2026
למזג את `claude/wardrobe` ל-`main` (או לכתוב ל-Claude "תמזג"). Vercel מפרסם לבד.

## 4. באפליקציה (כל אחד בטלפון שלו)
- עוד ← אופנה ← ⚙️ העדפות: עיר, לוח שבועי (עבודה / יום-יום / בלי התראה), "מה ללבוש היום" + שעה.
- בטאב "הארון" ← "צילום בגדים": אפשר לבחור הרבה תמונות בבת אחת. הצבע מזוהה לבד.

טיפים לצילום: פריט אחד בתמונה, פרוש על רקע אחיד (מיטה / רצפה), אור יום, בלי צל חזק.

## 5. תיוג
שתי אפשרויות:
- **Claude מתייג הכל:** לכתוב "תקטלג" ולמלא פעם אחת את הטופס המאובטח עם מפתח ה-service role של Supabase
  (Project Settings ← API Keys). Claude מוריד את הטיוטות, מסתכל על כל תמונה וכותב סוג / צבע / דוגמה
  (`SUPABASE_URL=... npm run wardrobe:catalog pull` / `apply`). אחרי זה רק לעבור על הארון ולתקן מה שצריך.
- **ידני באפליקציה:** הבאנר "X פריטים מחכים לתיוג" ← תור תיוג: סוג ← צבע ← "שמירה והבא".

## רשות
- `npm run build:clothes-vision` במחשב: זיהוי סוג הבגד מהתמונה בתוך האפליקציה (מוריד מודל מ-Hugging Face).

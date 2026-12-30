-- HomeSync: ביטוח לכל רכב - איפה סגרנו, עלות מקיף, עלות חובה ותאריך לתשלום.
-- להריץ לפני שמשתמשים בכרטיס הביטוח במסך הרכב. בטוח להריץ שוב. ההרשאות הקיימות של cars חלות גם על העמודות האלה.
alter table public.cars
  add column if not exists insurance_company text,
  add column if not exists insurance_comprehensive numeric(12, 2),
  add column if not exists insurance_mandatory numeric(12, 2),
  add column if not exists insurance_due date;

-- שה-API יכיר את העמודות החדשות מיד
notify pgrst, 'reload schema';

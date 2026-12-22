-- HomeSync: תזמון התראת "מה ללבוש היום", כל רבע שעה (כל מכשיר בשעה שבחר, prefs.outfit_time).
-- להריץ רק אחרי פריסת הגרסה של notify שמכירה kind=outfit: גרסה ישנה מריצה במקום זה את התראות הבוקר, כבר בחצות.
do $$
begin
  if not exists (select 1 from cron.job where jobname = 'notify-outfit') then
    perform cron.schedule('notify-outfit', '*/15 * * * *', $c$select public.call_notify('outfit')$c$);
  end if;
end $$;

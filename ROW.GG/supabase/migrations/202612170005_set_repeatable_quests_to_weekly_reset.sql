-- The user requested one weekly reset cadence for all repeatable activity quests.
update public.rowgg_quests
set title='Weekly Visitor',
    description='Visit ROW.GG at least once this week.',
    category='WEEKLY',
    period='weekly'
where id='web-daily-visitor';

update public.rowgg_quests
set title='Page Explorer',
    description='Visit 3 different ROW.GG pages this week.',
    category='WEEKLY',
    period='weekly'
where id='web-daily-explorer';

update public.rowgg_quests
set title='Weekly Reviewer',
    description='Submit a new product review this week.',
    category='WEEKLY',
    period='weekly'
where id='web-daily-reviewer';

update public.rowgg_quests
set title='Active Creator',
    description='Open ROCLIPS on 5 different days this week.',
    event_type='app_open',
    target_count=5,
    category='WEEKLY',
    period='weekly'
where id='web-weekly-active-creator';
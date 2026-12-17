-- Make the existing ROCLIPS activity quests repeat on the weekly cycle.
update public.rowgg_quests
set title='Weekly Launch',
    description='Open ROCLIPS at least once this week.',
    period='weekly',
    active=true
where id='roclips-first-open';

update public.rowgg_quests
set title='15-Second Creator',
    description='Create a clip of at least 15 seconds this week.',
    period='weekly',
    active=true
where id='roclips-15-second-clip';

update public.rowgg_quests
set title='Weekly Clip Saver',
    description='Save at least one clip this week.',
    period='weekly',
    active=true
where id='roclips-first-save';

update public.rowgg_quests
set title='Weekly Export',
    description='Export at least one clip this week.',
    period='weekly',
    active=true
where id='roclips-first-export';

update public.rowgg_quests
set title='Three-Day Streak',
    description='Open ROCLIPS on 3 different days this week.',
    period='weekly',
    active=true
where id='roclips-three-days';
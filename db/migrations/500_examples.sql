-- Example rows so the first screen is not empty. Every row has is_example = true: the banner on top
-- ("These are examples" → "Remove examples") deletes exactly these, and nothing you added. Runs once.
do $$
begin
  if exists (select 1 from contacts where is_example) then return; end if;

  insert into contacts (name, data, position, is_example, created_at) values
    ('Anna Example',   '{"phone":"+1 555 0101","source":"Instagram","visit-date":"2026-11-20"}', 1, true, now() - interval '20 days'),
    ('Ben Sample',     '{"phone":"+1 555 0102","source":"Website"}',                               2, true, now() - interval '16 days'),
    ('Carla Demo',     '{"phone":"+1 555 0103","source":"Recommendation","birthday":"1990-04-12"}', 3, true, now() - interval '12 days'),
    ('Dan Placeholder','{"phone":"+1 555 0104","source":"Advertising"}',                           4, true, now() - interval '9 days'),
    ('Eva Test',       '{"phone":"+1 555 0105","source":"Instagram"}',                             5, true, now() - interval '5 days'),
    ('Felix Mock',     '{"phone":"+1 555 0106","source":"Website"}',                               6, true, now() - interval '2 days');

  insert into deals (title, contact_id, amount, stage, position, won_at, lost_at, lost_reason, is_example, created_at)
  select d.title, c.id, d.amount, d.stage, d.pos, d.won_at, d.lost_at, d.reason, true, d.created
    from (values
      ('Haircut and styling', 'Anna Example',    45, 's2', 1, null::timestamptz, null::timestamptz, null, now() - interval '3 days'),
      ('Colouring',           'Ben Sample',      120,'s1', 1, null, null, null, now() - interval '1 day'),
      ('Consultation',        'Felix Mock',      0,  's1', 2, null, null, null, now() - interval '6 hours'),
      ('Manicure',            'Carla Demo',      35, 's3', 1, null, null, null, now() - interval '7 days'),
      ('Haircut',             'Dan Placeholder', 40, 'won',1, now() - interval '4 days', null, null, now() - interval '8 days'),
      ('Treatment package',   'Carla Demo',      260,'won',2, now() - interval '2 days', null, null, now() - interval '10 days'),
      ('Beard trim',          'Eva Test',        25, 'lost',1, null, now() - interval '1 day', 'Chose a place closer to home', now() - interval '5 days')
    ) as d(title, client, amount, stage, pos, won_at, lost_at, reason, created)
    join contacts c on c.name = d.client and c.is_example;

  insert into notes (contact_id, text, is_example)
  select id, 'Prefers mornings. Likes a short cut.', true from contacts where name = 'Anna Example' and is_example;
  insert into notes (contact_id, text, is_example)
  select id, 'Asked about a gift card for a friend.', true from contacts where name = 'Carla Demo' and is_example;
end $$;

-- Admin > Summer Camps, early bird prices (Jayme 2026-12-29: "earlybird 15 pricing where its 15 percent off ... then also
-- early bird pricing for when it is 10 percent off ... not extended care and all that just hte main camps full and half
-- and gym and ninja").
-- One small settings table, edited on Admin > Summer Camps > Master price list > Early bird settings (no-hardcoding law).
--   rule_type 'sale'       one early bird price: percent off + the label shown. Turn off with is_active when it ends.
--   rule_type 'leave_out'  a word: a price table is NOT a main camp when the word is in its price table name or its
--                          iClass camp type name (whole word, any case, plural s allowed). Buckets' CAMP CARE is always
--                          left out too; the words catch care that iClass files under a plain camp type
--                          (AAG "AFTERCARE", EAG "Camp AM Extended", PLG "ADD ON: Swim").
-- Early bird prices are never stored: the page works them out from each gym's own iClass price table.
-- Display only: changes nothing in iClass.
create table if not exists public.camp_early_bird (
  id serial primary key,
  rule_type text not null check (rule_type in ('sale', 'leave_out')),
  percent numeric check (percent > 0 and percent < 100),
  label text,
  word text,
  is_active boolean not null default true,
  sort int not null default 0,
  note text,
  created_at timestamptz not null default now(),
  check ((rule_type = 'sale' and percent is not null and length(trim(label)) > 0)
      or (rule_type = 'leave_out' and length(trim(word)) > 0))
);
comment on table public.camp_early_bird is
  'Admin > Summer Camps: early bird percents (sale) and the words that keep a price table out of early bird (leave_out). Prices are worked out live from iclass_price_cells, never stored. Display only.';

alter table public.camp_early_bird enable row level security;
-- Same access as the rules table: the app edits it from Admin with the site key.
drop policy if exists "Allow all access to camp_early_bird" on public.camp_early_bird;
create policy "Allow all access to camp_early_bird" on public.camp_early_bird for all using (true) with check (true);

insert into public.camp_early_bird (rule_type, percent, label, word, sort, note)
select * from (values
  ('sale',      15::numeric, 'Early bird 15% off', null::text,  10, 'Jayme 2026-12-29'),
  ('sale',      10::numeric, 'Early bird 10% off', null,        20, 'Jayme 2026-12-29'),
  ('leave_out', null,        null,                 'care',      10, 'Before / after / extended care'),
  ('leave_out', null,        null,                 'aftercare', 20, 'AAG writes it as one word'),
  ('leave_out', null,        null,                 'extended',  30, 'EAG Camp AM / PM Extended, PLG Extended Day'),
  ('leave_out', null,        null,                 'add on',    40, 'PLG ADD ON: Swim'),
  ('leave_out', null,        null,                 'dance',     50, 'MGC dance camp: Jayme named full, half, gym and ninja only')
) v(rule_type, percent, label, word, sort, note)
where not exists (select 1 from public.camp_early_bird);

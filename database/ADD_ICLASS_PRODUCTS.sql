-- Every product each gym sells on its iClass parent portal (Flex Week camp weeks, leotards, open gym passes...), read on
-- every sync by automation/camp_setup_reader.py from the portal's own public calls (no login needed):
--   GET /api/open/v1/{slug}/locations             -> the gym's location ids
--   GET /api/open/v1/{slug}/products/{location}   -> every product at that location, reply kept WHOLE in raw
-- Jayme 2026-12-15: "everything needs to be syncable and update based on what the system says". This replaces the
-- hand-typed Flex Week rows in camp_link_extras (typed 11/16; that day's list was missing Metro's "Flexible Camp Week:
-- (Dance)" $185, found when this read was first tried).
-- Which products the Summer Camps > Master link list shows: a product whose iClass PROGRAM is the program of one of that
-- gym's summer camps on the page (checked 2026-12-15 at every gym: all 24 Flexible Camp Week products matched, none of
-- the 18 other products did). No word list - iClass's own program link decides.
-- Nothing is deleted: a product iClass stops listing gets gone_from_iclass_at.
create table if not exists public.iclass_products (
  gym_id text not null references public.gyms(id),
  location_id int not null,
  product_id bigint not null,
  slug text,
  name text,
  price numeric,
  program_id bigint,
  program_name text,
  active boolean,
  show_on_portal boolean,
  hidden boolean,
  raw jsonb,
  read_at timestamptz not null,
  gone_from_iclass_at timestamptz,
  primary key (gym_id, location_id, product_id)
);
comment on table public.iclass_products is
  'Every product on each gym''s iClass parent portal, from GET /api/open/v1/{slug}/products/{location} (public, the portal''s own call), read on every sync by camp_setup_reader.py; raw = the reply row whole. gone_from_iclass_at = iClass stopped listing it; never deleted. Summer Camps > Master link list shows the products whose program_id is a program of that gym''s summer camps (Flex Week). SQL: database/ADD_ICLASS_PRODUCTS.sql';

-- Public portal data (what any parent sees), so the shared /camps page may read it.
alter table public.iclass_products enable row level security;
drop policy if exists "Public read iclass_products" on public.iclass_products;
create policy "Public read iclass_products" on public.iclass_products for select using (true);

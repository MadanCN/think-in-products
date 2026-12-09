-- "Coming soon" status: listed on the site as a teaser (title, subtitle, cover, tags,
-- category, author) without its content. Readers' API access stays published-only;
-- the server reads coming-soon rows itself and strips their blocks.
alter table public.pieces drop constraint if exists pieces_status_check;
alter table public.pieces add constraint pieces_status_check check (status in ('draft', 'coming_soon', 'published'));

-- "Feature on home page": up to six pieces shown in Start here.
alter table public.pieces add column if not exists home_featured boolean not null default false;

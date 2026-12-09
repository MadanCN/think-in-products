-- Series: group pieces into numbered parts ("Pricing 101, part 2 of 4").
alter table public.pieces add column if not exists series text not null default '';
alter table public.pieces add column if not exists series_part integer;
create index if not exists pieces_series_idx on public.pieces (series) where series <> '';

-- All-time views per piece, for "Most popular" sorting (public totals, no personal data).
create or replace view public.piece_view_totals as
  select piece_id, sum(views)::bigint as views, sum(views) filter (where day >= current_date - 30)::bigint as views_30d
  from public.piece_views group by piece_id;
revoke all on public.piece_view_totals from anon, authenticated;

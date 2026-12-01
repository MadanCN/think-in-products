-- The newsletter moved to Substack. Remove the site's own list, sends and email stats.
drop table if exists public.email_events;
drop table if exists public.sends;
drop table if exists public.subscribers;
delete from public.pieces where type = 'newsletter';
alter table public.pieces drop constraint if exists pieces_type_check;
alter table public.pieces add constraint pieces_type_check check (type in ('article', 'case_study', 'breakdown'));

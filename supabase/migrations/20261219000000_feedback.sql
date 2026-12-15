-- Kirk za Milion – zpětná vazba na výsledcích: komentář ke dni a odkud se hráč o hře dozvěděl.
-- Všechno je nepovinné: hodnocení dne může být jen hvězdičky, jen komentář, nebo obojí.

alter table public.ratings alter column rating drop not null;
alter table public.ratings add column if not exists comment text check (comment is null or char_length(comment) between 1 and 500);
alter table public.ratings drop constraint if exists ratings_not_empty;
alter table public.ratings add constraint ratings_not_empty check (rating is not null or comment is not null);
alter table public.ratings add column if not exists updated_at timestamptz not null default now();

-- Odkud hráč o hře ví (jeden řádek na hráče, jde přepsat).
create table if not exists public.sources (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  source text not null check (source in ('kamarad', 'prace', 'socialni', 'reddit', 'komunita', 'hledani', 'clanek', 'jinak')),
  detail text check (detail is null or char_length(detail) between 1 and 100),
  created_at timestamptz not null default now()
);

alter table public.sources enable row level security;
revoke all on public.sources from anon, public;
grant select, insert, update on public.sources to authenticated;

drop policy if exists "zdroj – vložení" on public.sources;
drop policy if exists "zdroj – úprava" on public.sources;
drop policy if exists "zdroj – čtení" on public.sources;
create policy "zdroj – vložení" on public.sources for insert with check (user_id = auth.uid());
create policy "zdroj – úprava" on public.sources for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "zdroj – čtení" on public.sources for select using (user_id = auth.uid() or public.is_admin());

-- Průměr dne jen z hvězdiček (řádky jen s komentářem se nepočítají).
create or replace function public.admin_ratings()
returns jsonb language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'jen pro adminy' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('day', day, 'avg', avg_rating, 'count', n, 'comments', c) order by day desc)
    from (
      select day, round(avg(rating), 2) as avg_rating, count(rating) as n, count(comment) as c
      from public.ratings group by day
    ) s
  ), '[]'::jsonb);
end;
$$;

-- Komentáře (nejnovější nahoře) a souhrn zdrojů.
create or replace function public.admin_feedback()
returns jsonb language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'jen pro adminy' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'comments', coalesce((
      select jsonb_agg(jsonb_build_object('day', day, 'rating', rating, 'comment', comment, 'at', updated_at) order by updated_at desc)
      from (select * from public.ratings where comment is not null order by updated_at desc limit 200) r
    ), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(jsonb_build_object('source', source, 'count', n, 'details', details) order by n desc)
      from (
        select source, count(*) as n,
          coalesce((select jsonb_agg(d) from (select distinct x.detail as d from public.sources x
                     where x.source = s.source and x.detail is not null limit 30) dd), '[]'::jsonb) as details
        from public.sources s group by source
      ) t
    ), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.admin_ratings() from public, anon;
revoke execute on function public.admin_feedback() from public, anon;
grant execute on function public.admin_ratings() to authenticated;
grant execute on function public.admin_feedback() to authenticated;

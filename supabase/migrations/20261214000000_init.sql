-- Kirk za Milion – první verze backendu.
-- Statistiky odpovědí, žebříček, hlášení, návrhy, hodnocení a záloha postupu.
-- Hráč je anonymní uživatel Supabase Auth; účet (e-mail) si může připojit později.

-- ---------------------------------------------------------------------------
-- Otázky, slovníky a rozpis dnů (plní je supabase/seed.sql z npm run db:seed)
-- ---------------------------------------------------------------------------

create table public.questions (
  id text primary key,
  q text not null
);

create table public.answers (
  qid text not null references public.questions(id) on delete cascade,
  canonical text not null,
  tier int not null check (tier in (10, 15, 30, 60, 85, 100)),
  primary key (qid, canonical)
);

create table public.schedule (
  day int not null,
  idx int not null check (idx between 0 and 6),
  qid text not null references public.questions(id),
  primary key (day, idx)
);

-- ---------------------------------------------------------------------------
-- Hráči a hry
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text check (nickname ~ '^[[:alnum:] _.-]{2,20}$'),
  created_at timestamptz not null default now()
);
create unique index profiles_nickname_key on public.profiles (lower(nickname));

create table public.games (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  day int not null,
  score int not null check (score between 0 and 700),
  created_at timestamptz not null default now(),
  unique (user_id, day)
);
create index games_day_score_idx on public.games (day, score desc, created_at);

create table public.plays (
  game_id bigint not null references public.games(id) on delete cascade,
  day int not null,
  idx int not null,
  qid text not null,
  canonical text,
  tier int not null default 0,
  primary key (game_id, idx)
);
create index plays_day_qid_idx on public.plays (day, qid, canonical);

-- ---------------------------------------------------------------------------
-- Zpětná vazba
-- ---------------------------------------------------------------------------

create table public.reports (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  qid text not null,
  input text not null check (char_length(input) between 1 and 80),
  kind text not null default 'missing' check (kind in ('missing', 'wrong')),
  status text not null default 'new' check (status in ('new', 'added', 'rejected')),
  created_at timestamptz not null default now()
);

create table public.suggestions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  text text not null check (char_length(text) between 3 and 300),
  status text not null default 'new' check (status in ('new', 'accepted', 'rejected')),
  created_at timestamptz not null default now()
);

create table public.ratings (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day int not null,
  rating int not null check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- Záloha postupu (pro přenos mezi zařízeními po přihlášení).
create table public.saves (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- ---------------------------------------------------------------------------
-- Pomocné funkce
-- ---------------------------------------------------------------------------

-- Číslo dne podle pražského kalendáře (1 = 12. 12. 2026), stejně jako ve frontendu.
create or replace function public.current_day()
returns int language sql stable
set search_path = ''
as $$
  select ((now() at time zone 'Europe/Prague')::date - date '2026-12-12') + 1
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

-- ---------------------------------------------------------------------------
-- Oprávnění: jen to, co klient opravdu potřebuje (nespoléháme na automatické granty)
-- Anonymní hráči ze signInAnonymously mají roli authenticated, role anon nedostane nic.
-- ---------------------------------------------------------------------------

revoke all on all tables in schema public from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.games, public.plays, public.admins to authenticated;
grant select, insert, update on public.reports, public.suggestions, public.ratings, public.saves to authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.questions enable row level security;
alter table public.answers enable row level security;
alter table public.schedule enable row level security;
alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.plays enable row level security;
alter table public.reports enable row level security;
alter table public.suggestions enable row level security;
alter table public.ratings enable row level security;
alter table public.saves enable row level security;
alter table public.admins enable row level security;

-- Slovníky a rozpis čte jen server přes funkce (žádné politiky = žádný přímý přístup).

create policy "vlastní profil – čtení" on public.profiles for select using (id = auth.uid());
create policy "vlastní profil – založení" on public.profiles for insert with check (id = auth.uid());
create policy "vlastní profil – úprava" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- Hry se zapisují jen přes submit_daily().
create policy "vlastní hry – čtení" on public.games for select using (user_id = auth.uid());
create policy "vlastní kola – čtení" on public.plays for select
  using (exists (select 1 from public.games g where g.id = game_id and g.user_id = auth.uid()));

create policy "hlášení – vložení" on public.reports for insert with check (user_id = auth.uid() and status = 'new');
create policy "hlášení – čtení" on public.reports for select using (user_id = auth.uid() or public.is_admin());
create policy "hlášení – admin" on public.reports for update using (public.is_admin()) with check (public.is_admin());

create policy "návrhy – vložení" on public.suggestions for insert with check (user_id = auth.uid() and status = 'new');
create policy "návrhy – čtení" on public.suggestions for select using (user_id = auth.uid() or public.is_admin());
create policy "návrhy – admin" on public.suggestions for update using (public.is_admin()) with check (public.is_admin());

create policy "hodnocení – vložení" on public.ratings for insert with check (user_id = auth.uid());
create policy "hodnocení – úprava" on public.ratings for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "hodnocení – čtení" on public.ratings for select using (user_id = auth.uid() or public.is_admin());

create policy "záloha – vlastní" on public.saves for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "admin – vlastní řádek" on public.admins for select using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Odeslání denní hry
-- Klient posílá jen uznané odpovědi; otázky i body bere server z rozpisu a slovníku.
-- ---------------------------------------------------------------------------

create or replace function public.submit_daily(p_day int, p_answers jsonb)
returns jsonb language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_today int := public.current_day();
  v_game bigint;
  v_score int := 0;
  v_idx int;
  v_qid text;
  v_canon text;
  v_tier int;
begin
  if v_uid is null then
    raise exception 'nepřihlášen' using errcode = '28000';
  end if;
  -- Jen dnešek (± den kvůli časovým pásmům a hře přes půlnoc).
  if p_day < v_today - 1 or p_day > v_today + 1 then
    raise exception 'den % už nejde odeslat', p_day using errcode = '22023';
  end if;
  if jsonb_typeof(p_answers) <> 'array' or jsonb_array_length(p_answers) <> 7 then
    raise exception 'čekám 7 odpovědí' using errcode = '22023';
  end if;

  select id into v_game from public.games where user_id = v_uid and day = p_day;
  if v_game is not null then
    return jsonb_build_object('game_id', v_game, 'score', (select score from public.games where id = v_game), 'duplicate', true);
  end if;

  insert into public.games (user_id, day, score) values (v_uid, p_day, 0) returning id into v_game;

  for v_idx in 0..6 loop
    select qid into v_qid from public.schedule where day = p_day and idx = v_idx;
    if v_qid is null then
      raise exception 'pro den % není rozpis otázek', p_day using errcode = '22023';
    end if;
    v_canon := nullif(p_answers ->> v_idx, '');
    v_tier := 0;
    if v_canon is not null then
      select tier into v_tier from public.answers where qid = v_qid and canonical = v_canon;
      if v_tier is null then
        v_canon := null;
        v_tier := 0;
      end if;
    end if;
    insert into public.plays (game_id, day, idx, qid, canonical, tier) values (v_game, p_day, v_idx, v_qid, v_canon, v_tier);
    v_score := v_score + v_tier;
  end loop;

  update public.games set score = v_score where id = v_game;
  return jsonb_build_object('game_id', v_game, 'score', v_score, 'duplicate', false);
end;
$$;

-- ---------------------------------------------------------------------------
-- Statistiky
-- ---------------------------------------------------------------------------

-- Kolik hráčů napsalo stejnou odpověď (jen pro odpověď, kterou už hráč dal).
create or replace function public.answer_share(p_day int, p_qid text, p_canonical text)
returns jsonb language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'count', count(*) filter (where canonical = p_canonical),
    'total', count(*)
  )
  from public.plays
  where day = p_day and qid = p_qid
$$;

-- Všechny odpovědi dne. Až po dohrání nebo pro minulé dny, ať se nedá opisovat.
create or replace function public.day_stats(p_day int)
returns jsonb language plpgsql stable security definer
set search_path = ''
as $$
begin
  if p_day >= public.current_day()
     and not public.is_admin()
     and not exists (select 1 from public.games where user_id = auth.uid() and day = p_day) then
    return null;
  end if;
  return jsonb_build_object(
    'players', (select count(*) from public.games where day = p_day),
    'answers', coalesce((
      select jsonb_agg(jsonb_build_object('qid', qid, 'canonical', canonical, 'tier', tier, 'count', n))
      from (
        select qid, canonical, max(tier) as tier, count(*) as n
        from public.plays where day = p_day
        group by qid, canonical
      ) s
    ), '[]'::jsonb)
  );
end;
$$;

-- Rozložení skóre po 20 bodech (0–700 → 36 přihrádek).
create or replace function public.day_histogram(p_day int)
returns jsonb language sql stable security definer
set search_path = ''
as $$
  with b as (
    select least(35, score / 20) as bin, count(*) as n
    from public.games where day = p_day group by 1
  )
  select jsonb_build_object(
    'players', coalesce((select sum(n) from b), 0),
    'bins', (select jsonb_agg(coalesce(b.n, 0) order by i) from generate_series(0, 35) i left join b on b.bin = i)
  )
$$;

-- ---------------------------------------------------------------------------
-- Žebříček: 'day' = jeden den, 'month' = součet za kalendářní měsíc daného dne
-- ---------------------------------------------------------------------------

create or replace function public.leaderboard(p_scope text, p_day int, p_limit int default 50)
returns jsonb language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_from int;
  v_to int;
  v_date date := date '2026-12-12' + (p_day - 1);
begin
  if p_scope = 'month' then
    v_from := (date_trunc('month', v_date)::date - date '2026-12-12') + 1;
    v_to := ((date_trunc('month', v_date) + interval '1 month')::date - date '2026-12-12');
  else
    v_from := p_day;
    v_to := p_day;
  end if;

  return (
    with totals as (
      select g.user_id, sum(g.score)::int as score, count(*)::int as days, min(g.created_at) as first_at
      from public.games g
      where g.day between v_from and v_to
      group by g.user_id
    ),
    ranked as (
      select t.*, rank() over (order by t.score desc, t.first_at) as rnk
      from totals t
    )
    select jsonb_build_object(
      'players', (select count(*) from ranked),
      'top', coalesce((
        select jsonb_agg(jsonb_build_object(
          'rank', r.rnk, 'nickname', coalesce(p.nickname, 'anonym'), 'score', r.score, 'days', r.days,
          'me', r.user_id = auth.uid()
        ) order by r.rnk)
        from (select * from ranked order by rnk limit least(greatest(p_limit, 1), 100)) r
        left join public.profiles p on p.id = r.user_id
      ), '[]'::jsonb),
      'me', (select jsonb_build_object('rank', rnk, 'score', score, 'days', days) from ranked where user_id = auth.uid())
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin: souhrn hlášení (stejná odpověď nahlášená víckrát = jeden řádek)
-- ---------------------------------------------------------------------------

create or replace function public.admin_reports()
returns jsonb language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'jen pro adminy' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(row_to_json(s) order by s.count desc, s.last_at desc)
    from (
      select r.qid, q.q as question, lower(trim(r.input)) as input, r.kind, count(*) as count,
             max(r.created_at) as last_at, array_agg(r.id) as ids
      from public.reports r left join public.questions q on q.id = r.qid
      where r.status = 'new'
      group by r.qid, q.q, lower(trim(r.input)), r.kind
    ) s
  ), '[]'::jsonb);
end;
$$;

create or replace function public.admin_ratings()
returns jsonb language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'jen pro adminy' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('day', day, 'avg', avg_rating, 'count', n) order by day desc)
    from (select day, round(avg(rating), 2) as avg_rating, count(*) as n from public.ratings group by day) s
  ), '[]'::jsonb);
end;
$$;

-- Funkce smí volat jen přihlášení (i anonymní) uživatelé.
revoke execute on all functions in schema public from public, anon;
grant execute on function public.submit_daily(int, jsonb) to authenticated;
grant execute on function public.answer_share(int, text, text) to authenticated;
grant execute on function public.day_stats(int) to authenticated;
grant execute on function public.day_histogram(int) to authenticated;
grant execute on function public.leaderboard(text, int, int) to authenticated;
grant execute on function public.admin_reports() to authenticated;
grant execute on function public.admin_ratings() to authenticated;
grant execute on function public.current_day() to authenticated;
grant execute on function public.is_admin() to authenticated;

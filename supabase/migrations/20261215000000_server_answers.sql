-- Kirk za Milion – odpovědi kontroluje server.
-- Slovníky už nejsou v kódu hry: prohlížeč pošle normalizovanou odpověď, server ji porovná se slovníkem
-- (přesně, nebo s tolerancí překlepů) a u denní hry si sám zapíše uznanou odpověď i čas.
-- Skóre denní hry se pak počítá jen z toho, co server ověřil.

create extension if not exists fuzzystrmatch with schema extensions;

alter table public.questions
  add column if not exists num boolean not null default false,
  add column if not exists keys boolean not null default false;

alter table public.answers
  add column if not exists rank int not null default 0,
  add column if not exists est real not null default 0;

-- Normalizované tvary (kanonický tvar i aliasy) → kanonická odpověď. Plní je seed z npm run data:sync.
create table if not exists public.answer_keys (
  qid text not null,
  key text not null,
  canonical text not null,
  primary key (qid, key),
  foreign key (qid, canonical) references public.answers(qid, canonical) on delete cascade
);

-- Průběh denní hry: kdy kolo začalo a co server uznal.
create table if not exists public.daily_rounds (
  user_id uuid not null references auth.users(id) on delete cascade,
  day int not null,
  idx int not null check (idx between 0 and 6),
  qid text not null,
  started_at timestamptz not null default now(),
  canonical text,
  tier int not null default 0,
  answered_at timestamptz,
  primary key (user_id, day, idx)
);

alter table public.answer_keys enable row level security;
alter table public.daily_rounds enable row level security;
-- Žádné politiky ani granty: obojí čte a zapisuje jen server přes funkce níže.
revoke all on public.answer_keys, public.daily_rounds from anon, authenticated;

-- Kolik času má hráč na kolo (25 s) a kolik navíc kvůli síti.
create or replace function public.round_limit()
returns interval language sql immutable
set search_path = ''
as $$ select interval '25 seconds' + interval '10 seconds' $$;

-- Otázka už byla v denní hře (před dneškem) – smí do archivu, nekonečného režimu a její slovník je veřejný.
create or replace function public.is_published(p_qid text)
returns boolean language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.schedule where qid = p_qid and day < public.current_day())
$$;

-- Porovnání se slovníkem. Stejná pravidla jako dřív v prohlížeči:
-- přesná shoda klíče; jinak u textových otázek s klíčem od 5 znaků tolerance 1 překlepu (od 9 znaků 2),
-- jen proti klíčům od 4 znaků a jen když nejbližší odpověď vychází jednoznačně.
create or replace function public.match_answer(p_qid text, p_key text)
returns jsonb language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_q public.questions;
  v_canon text;
  v_max int;
  v_best int;
  v_count int;
  v_fuzzy boolean := false;
  v_a public.answers;
begin
  select * into v_q from public.questions where id = p_qid;
  if v_q.id is null or p_key is null or p_key = '' or char_length(p_key) > 80 then
    return null;
  end if;

  select canonical into v_canon from public.answer_keys where qid = p_qid and key = p_key;

  if v_canon is null and not v_q.num and not v_q.keys and char_length(p_key) >= 5 then
    v_max := case when char_length(p_key) >= 9 then 2 else 1 end;
    with d as (
      select k.canonical, extensions.levenshtein_less_equal(p_key, k.key, v_max) as dist
      from public.answer_keys k
      where k.qid = p_qid and char_length(k.key) >= 4 and abs(char_length(k.key) - char_length(p_key)) <= v_max
    ), best as (
      select min(dist) as m from d where dist <= v_max
    )
    select (select m from best), count(distinct d.canonical), min(d.canonical)
      into v_best, v_count, v_canon
      from d where d.dist = (select m from best);
    if v_best is null or v_count <> 1 then
      return null;
    end if;
    v_fuzzy := true;
  end if;

  if v_canon is null then
    return null;
  end if;
  select * into v_a from public.answers where qid = p_qid and canonical = v_canon;
  return jsonb_build_object('canonical', v_a.canonical, 'tier', v_a.tier, 'rank', v_a.rank, 'est', v_a.est, 'fuzzy', v_fuzzy);
end;
$$;

-- Začátek kola denní hry: server si zapíše čas (opakované volání čas neposune).
create or replace function public.start_round(p_day int, p_idx int)
returns jsonb language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_today int := public.current_day();
  v_qid text;
  v_row public.daily_rounds;
begin
  if v_uid is null then
    raise exception 'nepřihlášen' using errcode = '28000';
  end if;
  if p_day < v_today - 1 or p_day > v_today + 1 then
    raise exception 'den % teď nejde hrát', p_day using errcode = '22023';
  end if;
  select qid into v_qid from public.schedule where day = p_day and idx = p_idx;
  if v_qid is null then
    raise exception 'pro den % není rozpis otázek', p_day using errcode = '22023';
  end if;
  insert into public.daily_rounds (user_id, day, idx, qid) values (v_uid, p_day, p_idx, v_qid)
    on conflict (user_id, day, idx) do nothing;
  select * into v_row from public.daily_rounds where user_id = v_uid and day = p_day and idx = p_idx;
  return jsonb_build_object('qid', v_row.qid, 'started_at', v_row.started_at, 'canonical', v_row.canonical, 'tier', v_row.tier);
end;
$$;

-- Ověření odpovědi.
--   p_mode 'daily'     – den ± 1 od dneška, otázka podle rozpisu, kolo musí běžet; uznaná odpověď se zapíše.
--   p_mode 'archive'   – uplynulý den, otázka podle rozpisu.
--   p_mode 'unlimited' – jen otázky, které už v denní hře byly.
-- Vrací {ok: true, canonical, tier, rank, est, fuzzy} | {ok: false, reason: 'miss' | 'time' | 'done'}.
create or replace function public.check_answer(p_mode text, p_day int, p_idx int, p_qid text, p_key text)
returns jsonb language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_today int := public.current_day();
  v_row public.daily_rounds;
  v_qid text;
  v_m jsonb;
begin
  if v_uid is null then
    raise exception 'nepřihlášen' using errcode = '28000';
  end if;

  if p_mode = 'daily' then
    if p_day < v_today - 1 or p_day > v_today + 1 then
      raise exception 'den % teď nejde hrát', p_day using errcode = '22023';
    end if;
    if exists (select 1 from public.games where user_id = v_uid and day = p_day) then
      return jsonb_build_object('ok', false, 'reason', 'done');
    end if;
    perform public.start_round(p_day, p_idx);
    select * into v_row from public.daily_rounds where user_id = v_uid and day = p_day and idx = p_idx;
    if v_row.qid <> p_qid then
      raise exception 'otázka nesedí s rozpisem' using errcode = '22023';
    end if;
    if v_row.canonical is not null then
      -- Kolo už má uznanou odpověď (třeba po obnovení stránky) – platí ta první.
      return (select jsonb_build_object('ok', true, 'canonical', a.canonical, 'tier', a.tier, 'rank', a.rank, 'est', a.est, 'fuzzy', false)
              from public.answers a where a.qid = v_row.qid and a.canonical = v_row.canonical);
    end if;
    if now() > v_row.started_at + public.round_limit() then
      return jsonb_build_object('ok', false, 'reason', 'time');
    end if;
    v_m := public.match_answer(v_row.qid, p_key);
    if v_m is null then
      return jsonb_build_object('ok', false, 'reason', 'miss');
    end if;
    update public.daily_rounds
      set canonical = v_m ->> 'canonical', tier = (v_m ->> 'tier')::int, answered_at = now()
      where user_id = v_uid and day = p_day and idx = p_idx;
    return v_m || jsonb_build_object('ok', true);
  end if;

  if p_mode = 'archive' then
    if p_day >= v_today then
      raise exception 'archiv je jen pro uplynulé dny' using errcode = '22023';
    end if;
    select qid into v_qid from public.schedule where day = p_day and idx = p_idx;
    if v_qid is null or v_qid <> p_qid then
      raise exception 'otázka nesedí s rozpisem' using errcode = '22023';
    end if;
  elsif p_mode = 'unlimited' then
    if not public.is_published(p_qid) then
      raise exception 'tahle otázka ještě nebyla v denní hře' using errcode = '22023';
    end if;
  else
    raise exception 'neznámý režim %', p_mode using errcode = '22023';
  end if;

  v_m := public.match_answer(p_qid, p_key);
  if v_m is null then
    return jsonb_build_object('ok', false, 'reason', 'miss');
  end if;
  return v_m || jsonb_build_object('ok', true);
end;
$$;

-- Odeslání denní hry: skóre se počítá jen z odpovědí, které server ověřil v check_answer.
drop function if exists public.submit_daily(int, jsonb);
create or replace function public.submit_daily(p_day int)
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
  v_row public.daily_rounds;
begin
  if v_uid is null then
    raise exception 'nepřihlášen' using errcode = '28000';
  end if;
  if p_day < v_today - 1 or p_day > v_today + 1 then
    raise exception 'den % už nejde odeslat', p_day using errcode = '22023';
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
    select * into v_row from public.daily_rounds where user_id = v_uid and day = p_day and idx = v_idx;
    insert into public.plays (game_id, day, idx, qid, canonical, tier)
      values (v_game, p_day, v_idx, v_qid, v_row.canonical, coalesce(v_row.tier, 0));
    v_score := v_score + coalesce(v_row.tier, 0);
  end loop;
  update public.games set score = v_score where id = v_game;
  return jsonb_build_object('game_id', v_game, 'score', v_score, 'duplicate', false);
end;
$$;

-- Celý slovník otázek – jen pro otázky, které už byly v denní hře, pro dnešní otázky po odeslání hry, nebo pro adminy.
-- Vrací {qid: [{c: kanonický tvar, t: úroveň, r: pořadí, e: odhad podílu}]}.
create or replace function public.question_answers(p_qids text[])
returns jsonb language sql stable security definer
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(x.qid, x.list), '{}'::jsonb)
  from (
    select a.qid, jsonb_agg(jsonb_build_object('c', a.canonical, 't', a.tier, 'r', a.rank, 'e', a.est) order by a.tier, a.rank) as list
    from public.answers a
    where a.qid = any (p_qids[1:30])
      and (
        public.is_published(a.qid)
        or public.is_admin()
        or exists (
          select 1 from public.games g join public.schedule s on s.day = g.day
          where g.user_id = auth.uid() and s.qid = a.qid
        )
      )
    group by a.qid
  ) x
$$;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.start_round(int, int) to authenticated;
grant execute on function public.check_answer(text, int, int, text, text) to authenticated;
grant execute on function public.submit_daily(int) to authenticated;
grant execute on function public.question_answers(text[]) to authenticated;
grant execute on function public.answer_share(int, text, text) to authenticated;
grant execute on function public.day_stats(int) to authenticated;
grant execute on function public.day_histogram(int) to authenticated;
grant execute on function public.leaderboard(text, int, int) to authenticated;
grant execute on function public.admin_reports() to authenticated;
grant execute on function public.admin_ratings() to authenticated;
grant execute on function public.current_day() to authenticated;
grant execute on function public.is_admin() to authenticated;
-- match_answer, is_published a round_limit volají jen funkce výše, klient přímo ne.

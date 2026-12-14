-- Kirk za Milion – nástroje pro admina.
--  * nahlášenou odpověď jde rovnou přidat do slovníku (nová odpověď, nebo alias k existující),
--  * přírůstky se dají stáhnout (additions.json) a npm run data:sync je vrátí do soukromého repozitáře,
--  * server si u denní hry pamatuje netrefené vstupy a admin vidí přehled kvality otázek.
-- Nic neodebírá, starší verze webu s touhle databází dál funguje.

-- Odpovědi přidané v adminu. Bez FK na answers: záznam má přežít i seed, dokud se přírůstky nepřevezmou do datového repozitáře.
create table if not exists public.answer_additions (
  id bigint generated always as identity primary key,
  qid text not null references public.questions(id) on delete cascade,
  canonical text not null,
  tier int not null,
  alias_of text,
  created_at timestamptz not null default now()
);
alter table public.answer_additions enable row level security;
revoke all on public.answer_additions from anon, authenticated;

-- Netrefené vstupy v denní hře (normalizované, max 10 na kolo).
alter table public.daily_rounds add column if not exists misses text[] not null default '{}';

-- Přidání odpovědi do slovníku. p_key je normalizovaný tvar (normalize() v klientovi), p_text to, co uvidí hráči.
--   p_alias_of null  → nová odpověď v úrovni p_tier (na konec úrovně),
--   p_alias_of 'X'   → p_key se uzná jako odpověď X.
-- Hlášení s id v p_report_ids se označí jako přidaná.
create or replace function public.admin_add_answer(
  p_qid text, p_text text, p_key text, p_tier int, p_alias_of text, p_report_ids bigint[] default '{}'
)
returns jsonb language plpgsql security definer
set search_path = ''
as $$
declare
  v_text text := btrim(p_text);
  v_key text := btrim(p_key);
  v_canon text;
  v_tier int;
  v_rank int;
  v_est real;
  v_prev text;
begin
  if not public.is_admin() then
    raise exception 'jen pro adminy' using errcode = '42501';
  end if;
  if not exists (select 1 from public.questions where id = p_qid) then
    raise exception 'otázka % neexistuje', p_qid using errcode = '22023';
  end if;
  if v_text is null or char_length(v_text) not between 1 and 80 or v_text ~ '[,|]' then
    raise exception 'odpověď musí mít 1–80 znaků a nesmí obsahovat čárku ani svislítko' using errcode = '22023';
  end if;
  if v_key is null or char_length(v_key) not between 1 and 80 then
    raise exception 'prázdný klíč' using errcode = '22023';
  end if;
  select canonical into v_prev from public.answer_keys where qid = p_qid and key = v_key;
  if v_prev is not null then
    raise exception 'tohle už slovník uznává jako „%“', v_prev using errcode = '23505';
  end if;

  if p_alias_of is not null then
    select canonical, tier into v_canon, v_tier from public.answers where qid = p_qid and canonical = p_alias_of;
    if v_canon is null then
      raise exception 'odpověď „%“ ve slovníku není', p_alias_of using errcode = '22023';
    end if;
  else
    if p_tier not in (10, 15, 30, 60, 85, 100) then
      raise exception 'neplatná úroveň %', p_tier using errcode = '22023';
    end if;
    if exists (select 1 from public.answers where qid = p_qid and canonical = v_text) then
      raise exception 'odpověď „%“ už ve slovníku je', v_text using errcode = '23505';
    end if;
    -- Na konec úrovně, s odhadem o něco menším než dosud nejvzácnější odpověď v ní.
    select coalesce(max(rank) + 1, 0), coalesce(min(est) * 0.9, 0.001)
      into v_rank, v_est
      from public.answers where qid = p_qid and tier = p_tier;
    insert into public.answers (qid, canonical, tier, rank, est) values (p_qid, v_text, p_tier, v_rank, v_est);
    v_canon := v_text;
    v_tier := p_tier;
  end if;

  insert into public.answer_keys (qid, key, canonical) values (p_qid, v_key, v_canon);
  insert into public.answer_additions (qid, canonical, tier, alias_of) values (p_qid, v_text, v_tier, p_alias_of);
  update public.reports set status = 'added' where id = any (coalesce(p_report_ids, '{}')) and status = 'new';
  return jsonb_build_object('qid', p_qid, 'canonical', v_canon, 'tier', v_tier, 'alias', p_alias_of is not null);
end;
$$;

-- Všechny přírůstky pro additions.json (v pořadí, jak vznikaly).
create or replace function public.admin_additions()
returns jsonb language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'jen pro adminy' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('qid', qid, 'canonical', canonical, 'tier', tier, 'alias_of', alias_of, 'created_at', created_at) order by id)
    from public.answer_additions
  ), '[]'::jsonb);
end;
$$;

-- Přehled kvality otázek, které už byly v denní hře:
-- [{qid, question, plays, missed, tiers: {"10": n, …}, top: [{c, t, e, n}], misses: [{k, n}]}]
create or replace function public.admin_question_stats()
returns jsonb language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'jen pro adminy' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(s.stat order by (s.stat ->> 'missed')::numeric / greatest((s.stat ->> 'plays')::numeric, 1) desc)
    from (
      select jsonb_build_object(
        'qid', p.qid,
        'question', (select q.q from public.questions q where q.id = p.qid),
        'plays', count(*),
        'missed', count(*) filter (where p.canonical is null),
        'tiers', (
          select coalesce(jsonb_object_agg(t.tier, t.n), '{}'::jsonb)
          from (select tier, count(*) as n from public.plays where qid = p.qid group by tier) t
        ),
        'top', (
          select coalesce(jsonb_agg(jsonb_build_object('c', x.canonical, 't', x.tier, 'e', x.est, 'n', x.n) order by x.n desc), '[]'::jsonb)
          from (
            select pl.canonical, a.tier, a.est, count(*) as n
            from public.plays pl left join public.answers a on a.qid = pl.qid and a.canonical = pl.canonical
            where pl.qid = p.qid and pl.canonical is not null
            group by pl.canonical, a.tier, a.est
            order by count(*) desc
            limit 12
          ) x
        ),
        'misses', (
          select coalesce(jsonb_agg(jsonb_build_object('k', m.k, 'n', m.n) order by m.n desc), '[]'::jsonb)
          from (
            select k, count(*) as n
            from public.daily_rounds r, unnest(r.misses) as k
            where r.qid = p.qid
              and not exists (select 1 from public.answer_keys ak where ak.qid = r.qid and ak.key = k)
            group by k
            order by count(*) desc
            limit 12
          ) m
        )
      ) as stat
      from public.plays p
      group by p.qid
    ) s
  ), '[]'::jsonb);
end;
$$;

-- check_answer: stejné jako v 20261215000000_server_answers.sql, navíc si u denní hry zapíše netrefený vstup.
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
      return (select jsonb_build_object('ok', true, 'canonical', a.canonical, 'tier', a.tier, 'rank', a.rank, 'est', a.est, 'fuzzy', false)
              from public.answers a where a.qid = v_row.qid and a.canonical = v_row.canonical);
    end if;
    if now() > v_row.started_at + public.round_limit() then
      return jsonb_build_object('ok', false, 'reason', 'time');
    end if;
    v_m := public.match_answer(v_row.qid, p_key);
    if v_m is null then
      if p_key is not null and p_key <> '' and cardinality(v_row.misses) < 10 and not (left(p_key, 80) = any (v_row.misses)) then
        update public.daily_rounds set misses = array_append(misses, left(p_key, 80))
          where user_id = v_uid and day = p_day and idx = p_idx;
      end if;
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

revoke execute on all functions in schema public from public, anon;
grant execute on function public.admin_add_answer(text, text, text, int, text, bigint[]) to authenticated;
grant execute on function public.admin_additions() to authenticated;
grant execute on function public.admin_question_stats() to authenticated;

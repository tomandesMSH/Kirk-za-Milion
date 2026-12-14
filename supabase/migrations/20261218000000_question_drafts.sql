-- Koncepty nových otázek z adminu („on the go“, třeba z mobilu).
-- Odpovědi k nim se doplní v soukromém datovém repozitáři, pak data:sync a nový seed.

create table if not exists public.question_drafts (
  id bigint generated always as identity primary key,
  text text not null check (char_length(text) between 3 and 200),
  topic text not null check (topic in ('jazyky', 'web', 'systemy', 'site', 'hardware', 'lide', 'kultura', 'data', 'bezpecnost', 'nastroje')),
  num boolean not null default false,
  keys boolean not null default false,
  note text check (note is null or char_length(note) <= 500),
  suggestion_id bigint references public.suggestions(id) on delete set null,
  status text not null default 'new' check (status in ('new', 'done', 'rejected')),
  created_at timestamptz not null default now()
);

alter table public.question_drafts enable row level security;
revoke all on public.question_drafts from anon, public;
grant select, insert, update, delete on public.question_drafts to authenticated;

drop policy if exists "koncepty – admin" on public.question_drafts;
create policy "koncepty – admin" on public.question_drafts for all using (public.is_admin()) with check (public.is_admin());

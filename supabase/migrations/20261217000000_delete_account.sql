-- Kirk za Milion – hráč si může sám smazat účet a všechna data na serveru.
-- Smazáním z auth.users se kaskádou smaže profil (přezdívka), hry a kola, průběh denních her,
-- hlášení, návrhy, hodnocení a záloha postupu. Admin účet takhle smazat nejde (ať se omylem nezamkneš).

create or replace function public.delete_my_account()
returns void language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'nepřihlášen' using errcode = '28000';
  end if;
  if exists (select 1 from public.admins where user_id = v_uid) then
    raise exception 'admin účet se maže ručně' using errcode = '42501';
  end if;
  delete from auth.users where id = v_uid;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

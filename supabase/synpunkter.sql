-- Synpunkter från Tyck till: läses i appen under Inställningar → Statistik (bara för admin, se statistik.sql).
-- Kör filen en gång i Supabase under SQL Editor. Den ändrar ingen data.
-- Inloggade skickar ingen e-post i formuläret; adressen hämtas här från kontot så att du kan svara.
create or replace function public.driv_feedback_list() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from driv_admins where user_id = auth.uid()) then raise exception 'Ingen behörighet'; end if;
  return coalesce((select json_agg(x) from (
    select f.created_at, f.message, f.page, coalesce(f.email, u.email) as email
    from driv_feedback f left join auth.users u on u.id = f.user_id
    order by f.created_at desc limit 50) x), '[]'::json);
end $$;

revoke execute on function public.driv_feedback_list from public, anon;
grant execute on function public.driv_feedback_list to authenticated;

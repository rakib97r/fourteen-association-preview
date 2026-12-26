-- Prevent member profile access until a temporary password has been changed.
-- The Edge Function is the only component allowed to set this app_metadata flag.
create or replace function public.current_user_verified_email()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select lower(u.email)
  from auth.users as u
  where u.id = auth.uid()
    and u.email_confirmed_at is not null
    and lower(coalesce(u.raw_app_meta_data ->> 'must_change_password', 'false')) <> 'true'
  limit 1;
$$;

grant execute on function public.current_user_verified_email() to authenticated;

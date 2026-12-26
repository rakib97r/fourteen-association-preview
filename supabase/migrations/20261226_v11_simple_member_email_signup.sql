-- Simplify member login: use Supabase's built-in email/password auth.
-- A verified email is mapped to exactly the matching active member record.
-- The prior temporary-password Edge Function gate is no longer required.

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
  limit 1;
$$;

grant execute on function public.current_user_verified_email() to authenticated;

drop policy if exists members_read_own_verified_email on public.members;
create policy members_read_own_verified_email
on public.members
for select
to authenticated
using (
  lower(coalesce(legacy_payload #>> '{profile,email}', '')) =
    public.current_user_verified_email()
  and (status is null or lower(status) = 'active')
  and coalesce(legacy_active, true) = true
);

drop policy if exists member_files_read_own_verified_email on storage.objects;
create policy member_files_read_own_verified_email
on storage.objects
for select
to authenticated
using (
  bucket_id = 'member-files'
  and exists (
    select 1
    from public.members as m
    where m.id::text = (storage.foldername(name))[1]
      and lower(coalesce(m.legacy_payload #>> '{profile,email}', '')) =
          public.current_user_verified_email()
      and (m.status is null or lower(m.status) = 'active')
      and coalesce(m.legacy_active, true) = true
  )
);

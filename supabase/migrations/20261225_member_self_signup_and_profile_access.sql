-- Member self-registration and safe access to the matching member profile.
-- New Auth users always receive the least-privileged application role: member.

create or replace function public.handle_new_fourteen_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (id, full_name, role)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Member'
    ),
    'member'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_fourteen_auth_user_created on auth.users;
create trigger on_fourteen_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_fourteen_user();

-- Only a confirmed email can be used to identify its matching member record.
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

create index if not exists members_profile_email_lower_idx
on public.members (lower(legacy_payload #>> '{profile,email}'));

drop policy if exists members_read_own_verified_email on public.members;
create policy members_read_own_verified_email
on public.members
for select
to authenticated
using (
  lower(coalesce(legacy_payload #>> '{profile,email}', '')) =
  public.current_user_verified_email()
);

-- The profile photo is stored in a private bucket. Permit a member to read
-- only files inside the folder belonging to the member record matched above.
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
  )
);

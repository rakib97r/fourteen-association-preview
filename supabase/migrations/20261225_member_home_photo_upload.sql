-- Allow each authenticated member to upload and set only their own profile photo.
-- The RPC is deliberately limited to photo_path; it cannot edit other profile fields.

drop policy if exists member_files_insert_own_verified_email on storage.objects;
create policy member_files_insert_own_verified_email
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'member-files'
  and (storage.foldername(name))[2] = 'photo'
  and exists (
    select 1
    from public.members as m
    where m.id::text = (storage.foldername(name))[1]
      and lower(coalesce(m.legacy_payload #>> '{profile,email}', '')) =
          public.current_user_verified_email()
  )
);

create or replace function public.set_my_member_photo(p_photo_path text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member_id uuid;
begin
  select m.id into v_member_id
  from public.members m
  where lower(coalesce(m.legacy_payload #>> '{profile,email}', '')) =
        public.current_user_verified_email()
  limit 1;

  if v_member_id is null then
    raise exception 'এই লগইন ইমেইলের সঙ্গে কোনো সদস্য প্রোফাইল পাওয়া যায়নি।';
  end if;

  if p_photo_path is null
     or p_photo_path !~ ('^' || v_member_id::text || '/photo/[A-Za-z0-9._-]+$') then
    raise exception 'ছবির ফাইল-পাথ গ্রহণযোগ্য নয়।';
  end if;

  if not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'member-files' and o.name = p_photo_path
  ) then
    raise exception 'আপলোড করা ছবিটি পাওয়া যায়নি।';
  end if;

  update public.members m
  set legacy_payload =
    coalesce(m.legacy_payload, '{}'::jsonb)
    || jsonb_build_object(
      'profile',
      coalesce(m.legacy_payload -> 'profile', '{}'::jsonb)
      || jsonb_build_object('photo_path', p_photo_path)
    )
  where m.id = v_member_id;

  return jsonb_build_object('success', true, 'member_id', v_member_id);
end;
$$;

revoke all on function public.set_my_member_photo(text) from public;
grant execute on function public.set_my_member_photo(text) to authenticated;

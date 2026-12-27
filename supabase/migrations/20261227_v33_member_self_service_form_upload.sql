-- v33: allow members to upload their own membership form from My Profile.
drop policy if exists member_files_insert_own_verified_email on storage.objects;
create policy member_files_insert_own_verified_email
on storage.objects for insert to authenticated
with check (
 bucket_id='member-files'
 and (
   ((storage.foldername(name))[2]='photo' and not public.is_association_readonly_officer())
   or (storage.foldername(name))[2] in ('signature','membership-form')
 )
 and exists (
   select 1 from public.members m
   where m.id::text=(storage.foldername(name))[1]
     and lower(coalesce(m.legacy_payload #>> '{profile,email}',''))=public.current_user_verified_email()
 )
);

create or replace function public.set_my_member_form(p_form_path text)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_member_id uuid;
begin
 select m.id into v_member_id from public.members m
 where lower(coalesce(m.legacy_payload #>> '{profile,email}',''))=public.current_user_verified_email()
 limit 1;
 if v_member_id is null then raise exception 'এই লগইন ইমেইলের সঙ্গে কোনো সদস্য প্রোফাইল পাওয়া যায়নি।'; end if;
 if p_form_path is null or p_form_path !~ ('^'||v_member_id::text||'/membership-form/[A-Za-z0-9._-]+$') then
  raise exception 'সদস্য ফরমের ফাইল-পাথ গ্রহণযোগ্য নয়।';
 end if;
 if not exists(select 1 from storage.objects o where o.bucket_id='member-files' and o.name=p_form_path) then
  raise exception 'আপলোড করা সদস্য ফরম পাওয়া যায়নি।';
 end if;
 update public.members m
 set legacy_payload=coalesce(m.legacy_payload,'{}'::jsonb)||jsonb_build_object(
  'profile',coalesce(m.legacy_payload->'profile','{}'::jsonb)||jsonb_build_object('membership_form_path',p_form_path)
 )
 where m.id=v_member_id;
 return jsonb_build_object('success',true,'member_id',v_member_id);
end;
$$;
revoke all on function public.set_my_member_form(text) from public,anon;
grant execute on function public.set_my_member_form(text) to authenticated;

-- v31: member-owned signatures and self-managed officer signatures.
-- Files remain private in Storage; only authenticated self-service uploads are allowed.
drop policy if exists member_files_insert_own_verified_email on storage.objects;
create policy member_files_insert_own_verified_email
on storage.objects for insert to authenticated
with check (
 bucket_id='member-files'
 and (
   ((storage.foldername(name))[2]='photo' and not public.is_association_readonly_officer())
   or (storage.foldername(name))[2]='signature'
 )
 and exists (
   select 1 from public.members m
   where m.id::text=(storage.foldername(name))[1]
     and lower(coalesce(m.legacy_payload #>> '{profile,email}',''))=public.current_user_verified_email()
 )
);

create or replace function public.set_my_member_signature(p_signature_path text)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_member_id uuid;
begin
 select m.id into v_member_id from public.members m
 where lower(coalesce(m.legacy_payload #>> '{profile,email}',''))=public.current_user_verified_email()
 limit 1;
 if v_member_id is null then raise exception 'এই লগইন ইমেইলের সঙ্গে কোনো সদস্য প্রোফাইল পাওয়া যায়নি।'; end if;
 if p_signature_path is null or p_signature_path !~ ('^'||v_member_id::text||'/signature/[A-Za-z0-9._-]+$') then
  raise exception 'স্বাক্ষরের ফাইল-পাথ গ্রহণযোগ্য নয়।';
 end if;
 if not exists(select 1 from storage.objects o where o.bucket_id='member-files' and o.name=p_signature_path) then
  raise exception 'আপলোড করা স্বাক্ষর পাওয়া যায়নি।';
 end if;
 update public.members m
 set legacy_payload=coalesce(m.legacy_payload,'{}'::jsonb)||jsonb_build_object(
  'profile',coalesce(m.legacy_payload->'profile','{}'::jsonb)||jsonb_build_object('signature_path',p_signature_path)
 )
 where m.id=v_member_id;
 return jsonb_build_object('success',true,'member_id',v_member_id);
end;
$$;
revoke all on function public.set_my_member_signature(text) from public,anon;
grant execute on function public.set_my_member_signature(text) to authenticated;

create or replace function public.my_officer_signature_role()
returns text language sql stable security definer set search_path=''
as $$
 select case lower(p.role)
  when 'president' then 'president'
  when 'general_secretary' then 'general_secretary'
  when 'treasurer' then 'treasurer'
  else null end
 from public.user_profiles p where p.id=auth.uid()
$$;
revoke all on function public.my_officer_signature_role() from public,anon;
grant execute on function public.my_officer_signature_role() to authenticated;

create or replace function public.set_my_officer_signature(p_officer_role text,p_storage_path text)
returns void language plpgsql security definer set search_path=public
as $$
declare v_role text;
begin
 v_role:=public.my_officer_signature_role();
 if v_role is null or p_officer_role is distinct from v_role then
  raise exception 'শুধু নিজের পদবির স্বাক্ষর আপলোড বা পরিবর্তন করা যাবে';
 end if;
 if p_storage_path is null or p_storage_path !~ ('^'||auth.uid()::text||'/'||v_role||'/[A-Za-z0-9._-]+$') then
  raise exception 'স্বাক্ষরের ফাইল-পাথ সঠিক নয়';
 end if;
 if not exists(select 1 from storage.objects o where o.bucket_id='association-signatures' and o.name=p_storage_path) then
  raise exception 'আপলোড করা স্বাক্ষরের ফাইল পাওয়া যায়নি';
 end if;
 insert into public.association_officer_signatures(officer_role,user_id,storage_path,updated_at)
 values(v_role,auth.uid(),p_storage_path,now())
 on conflict(officer_role) do update set user_id=excluded.user_id,storage_path=excluded.storage_path,updated_at=now();
end;
$$;
revoke all on function public.set_my_officer_signature(text,text) from public,anon;
grant execute on function public.set_my_officer_signature(text,text) to authenticated;

drop policy if exists association_signatures_insert_self on storage.objects;
create policy association_signatures_insert_self on storage.objects
for insert to authenticated with check(
 bucket_id='association-signatures'
 and (storage.foldername(name))[1]=auth.uid()::text
 and (storage.foldername(name))[2]=public.my_officer_signature_role()
 and public.my_officer_signature_role() is not null
);

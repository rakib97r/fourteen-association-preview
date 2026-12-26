-- FOURTEEN ASSOCIATION: official PDF identity and officer signatures.
-- Private signature files are uploaded by the authenticated officer only.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('association-signatures','association-signatures',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];

create table if not exists public.association_profile_settings(
  id boolean primary key default true check(id),
  association_name text not null default 'FOURTEEN ASSOCIATION',
  association_address text not null default '',
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);
insert into public.association_profile_settings(id) values(true) on conflict(id) do nothing;
alter table public.association_profile_settings enable row level security;
grant select,insert,update on public.association_profile_settings to authenticated;
drop policy if exists association_profile_settings_read on public.association_profile_settings;
create policy association_profile_settings_read on public.association_profile_settings
for select to authenticated using(true);
drop policy if exists association_profile_settings_treasurer_write on public.association_profile_settings;
create policy association_profile_settings_treasurer_write on public.association_profile_settings
for all to authenticated
using(exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer'))
with check(exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer'));

create table if not exists public.association_officer_signatures(
  officer_role text primary key check(officer_role in ('president','general_secretary','treasurer')),
  user_id uuid not null references auth.users(id),
  storage_path text not null,
  updated_at timestamptz not null default now()
);
alter table public.association_officer_signatures enable row level security;
grant select on public.association_officer_signatures to authenticated;
drop policy if exists association_officer_signatures_read on public.association_officer_signatures;
create policy association_officer_signatures_read on public.association_officer_signatures
for select to authenticated using(true);

create or replace function public.my_officer_signature_role()
returns text language plpgsql stable security definer set search_path=public
as $$
declare v_role text; v_position text;
begin
  if auth.uid() is null then return null; end if;
  select lower(p.role) into v_role from public.user_profiles p where p.id=auth.uid();
  if v_role='treasurer' then return 'treasurer'; end if;
  select lower(coalesce(m.legacy_payload #>> '{profile,position}','')) into v_position
  from public.members m
  where lower(coalesce(m.legacy_payload #>> '{profile,email}',''))=public.current_user_verified_email()
    and coalesce(m.legacy_active,true)=true limit 1;
  if v_position like '%সভাপতি%' or v_position like '%president%' then return 'president'; end if;
  if v_position like '%সাধারণ সম্পাদক%' or v_position like '%general secretary%' then return 'general_secretary'; end if;
  return null;
end;
$$;
grant execute on function public.my_officer_signature_role() to authenticated;

create or replace function public.set_my_officer_signature(p_officer_role text,p_storage_path text)
returns void language plpgsql security definer set search_path=public
as $$
declare v_expected text;
begin
  v_expected:=public.my_officer_signature_role();
  if v_expected is null or p_officer_role is distinct from v_expected then
    raise exception 'এই অ্যাকাউন্টের জন্য স্বাক্ষর আপলোডের অনুমতি নেই';
  end if;
  if p_storage_path is null or p_storage_path !~ ('^'||auth.uid()::text||'/'||p_officer_role||'/[A-Za-z0-9._-]+$') then
    raise exception 'স্বাক্ষরের ফাইল-পাথ সঠিক নয়';
  end if;
  if not exists(select 1 from storage.objects o where o.bucket_id='association-signatures' and o.name=p_storage_path) then
    raise exception 'আপলোড করা স্বাক্ষরের ফাইল পাওয়া যায়নি';
  end if;
  insert into public.association_officer_signatures(officer_role,user_id,storage_path,updated_at)
  values(p_officer_role,auth.uid(),p_storage_path,now())
  on conflict(officer_role) do update set user_id=excluded.user_id,storage_path=excluded.storage_path,updated_at=now();
end;
$$;
revoke all on function public.set_my_officer_signature(text,text) from public;
grant execute on function public.set_my_officer_signature(text,text) to authenticated;

drop policy if exists association_signatures_read_authenticated on storage.objects;
create policy association_signatures_read_authenticated on storage.objects
for select to authenticated using(bucket_id='association-signatures');
drop policy if exists association_signatures_insert_self on storage.objects;
create policy association_signatures_insert_self on storage.objects
for insert to authenticated with check(
 bucket_id='association-signatures'
 and (storage.foldername(name))[1]=auth.uid()::text
 and (storage.foldername(name))[2]=public.my_officer_signature_role()
 and public.my_officer_signature_role() is not null
);

-- The official receipt table is association_payments; fines are deliberately excluded.
create or replace function public.get_member_profile_pdf_totals(p_member_id uuid default null)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare v_member_id uuid; v_is_treasurer boolean; v_email text; v_result jsonb;
begin
 if auth.uid() is null then raise exception 'লগইন প্রয়োজন'; end if;
 select exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer') into v_is_treasurer;
 if v_is_treasurer then
   if p_member_id is null then raise exception 'সদস্য নির্বাচন করতে হবে'; end if;
   v_member_id:=p_member_id;
 else
   if p_member_id is not null then raise exception 'অন্য সদস্যের তথ্য দেখার অনুমতি নেই'; end if;
   v_email:=public.current_user_verified_email();
   select m.id into v_member_id from public.members m
   where lower(coalesce(m.legacy_payload #>> '{profile,email}',''))=lower(v_email)
     and coalesce(m.legacy_active,true)=true limit 1;
   if v_member_id is null then raise exception 'সক্রিয় সদস্য প্রোফাইল পাওয়া যায়নি'; end if;
 end if;
 if not exists(select 1 from public.members where id=v_member_id) then raise exception 'সদস্য পাওয়া যায়নি'; end if;
 select jsonb_build_object(
   'total_share_value',coalesce((select sum(coalesce(m.legacy_current_share_amount,0)) from public.members m where coalesce(m.legacy_active,true)=true),0),
   'member_total_deposits',coalesce((select sum(p.amount) from public.association_payments p where p.member_id=v_member_id and p.paid_on<=current_date),0),
   'as_of_date',current_date
 ) into v_result;
 return v_result;
end;
$$;
revoke all on function public.get_member_profile_pdf_totals(uuid) from public;
grant execute on function public.get_member_profile_pdf_totals(uuid) to authenticated;

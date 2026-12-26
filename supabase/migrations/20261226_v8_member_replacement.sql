-- FOURTEEN ASSOCIATION v8: full member replacement / membership position transfer.
-- All related financial history is reassigned atomically; original member snapshot is retained.

create table if not exists public.association_member_replacements (
 id uuid primary key default gen_random_uuid(),
 outgoing_member_id uuid not null references public.members(id) on delete restrict,
 incoming_member_id uuid not null references public.members(id) on delete restrict,
 settlement_amount numeric(14,2) not null check(settlement_amount>=0),
 settlement_date date not null,
 settlement_method text not null check(settlement_method in ('বিকাশ','নগদ','ব্যাংক')),
 settlement_reference text not null default '',
 reason text not null default '',
 outgoing_snapshot jsonb not null,
 incoming_snapshot jsonb not null,
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(),
 constraint association_member_replacements_outgoing_unique unique(outgoing_member_id),
 constraint association_member_replacements_incoming_unique unique(incoming_member_id),
 constraint association_member_replacements_distinct check(outgoing_member_id<>incoming_member_id)
);

alter table public.association_member_replacements enable row level security;
revoke all on public.association_member_replacements from anon, authenticated;
grant select on public.association_member_replacements to authenticated;
drop policy if exists association_member_replacements_treasurer_read on public.association_member_replacements;
create policy association_member_replacements_treasurer_read
on public.association_member_replacements for select to authenticated
using(exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer'));

create or replace function public.get_member_replacement_preview(p_old_member_id uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare v_member public.members%rowtype; v_paid numeric(14,2);
begin
 if auth.uid() is null or not exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer') then
  raise exception 'শুধু Treasurer সদস্য প্রতিস্থাপনের হিসাব দেখতে পারবেন';
 end if;
 select * into v_member from public.members where id=p_old_member_id;
 if not found then raise exception 'সদস্য পাওয়া যায়নি'; end if;
 if coalesce(v_member.legacy_active,true)=false or coalesce(v_member.status,'active')<>'active' then
  raise exception 'শুধু সক্রিয় সদস্য প্রতিস্থাপন করা যাবে';
 end if;
 select
  coalesce((select sum(p.amount) from public.association_payments p where p.member_id=p_old_member_id),0)
  + coalesce((select sum(p.amount) from public.payments p where p.member_id=p_old_member_id and coalesce(p.cancelled,false)=false),0)
 into v_paid;
 return jsonb_build_object(
  'member_id',v_member.id,'member_no',coalesce(v_member.member_id,v_member.legacy_id::text),
  'full_name',v_member.full_name,'share_value',coalesce(v_member.legacy_current_share_amount,0),
  'deposited_amount',v_paid,
  'dues_total',coalesce((select sum(d.due_amount) from public.association_monthly_dues d where d.member_id=p_old_member_id),0),
  'dues_paid',coalesce((select sum(a.amount) from public.association_payment_allocations a join public.association_monthly_dues d on d.id=a.due_id where d.member_id=p_old_member_id),0),
  'advance_amount',coalesce((select sum(p.advance_amount) from public.association_payments p where p.member_id=p_old_member_id),0),
  'fine_total',coalesce((select sum(f.amount) from public.association_fines f where f.member_id=p_old_member_id),0),
  'fine_paid',coalesce((select sum(a.amount) from public.association_fine_allocations a join public.association_fines f on f.id=a.fine_id where f.member_id=p_old_member_id),0)
 );
end $$;
revoke all on function public.get_member_replacement_preview(uuid) from public,anon;
grant execute on function public.get_member_replacement_preview(uuid) to authenticated;

create or replace function public.replace_association_member(
 p_old_member_id uuid,
 p_new_member jsonb,
 p_settlement_amount numeric,
 p_settlement_date date,
 p_settlement_method text,
 p_settlement_reference text default '',
 p_reason text default ''
) returns jsonb
language plpgsql security definer set search_path=public as $$
declare
 v_old public.members%rowtype;
 v_new_id uuid;
 v_expected numeric(14,2);
 v_new_email text;
 v_old_snapshot jsonb;
 v_new_snapshot jsonb;
 v_new_member_no text;
 v_replacement_id uuid;
begin
 if auth.uid() is null or not exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer') then
  raise exception 'শুধু Treasurer সদস্য প্রতিস্থাপন অনুমোদন করতে পারবেন';
 end if;
 if p_new_member is null or nullif(trim(p_new_member->>'full_name'),'') is null
    or nullif(trim(p_new_member->>'email'),'') is null
    or p_settlement_date is null or p_settlement_amount is null or p_settlement_amount<0
    or p_settlement_method not in ('বিকাশ','নগদ','ব্যাংক') then
  raise exception 'নতুন সদস্যের তথ্য ও নিষ্পত্তির তথ্য সঠিকভাবে পূরণ করুন';
 end if;
 v_new_email:=lower(trim(p_new_member->>'email'));
 perform 1 from public.members where id=p_old_member_id for update;
 select * into v_old from public.members where id=p_old_member_id;
 if not found then raise exception 'পুরোনো সদস্য পাওয়া যায়নি'; end if;
 if coalesce(v_old.legacy_active,true)=false or coalesce(v_old.status,'active')<>'active' then
  raise exception 'শুধু সক্রিয় সদস্য প্রতিস্থাপন করা যাবে';
 end if;
 if exists(select 1 from public.members m where lower(coalesce(m.legacy_payload #>> '{profile,email}',''))=v_new_email) then
  raise exception 'এই ইমেইল ইতিমধ্যে অন্য সদস্যের সঙ্গে যুক্ত';
 end if;

 select
  coalesce((select sum(p.amount) from public.association_payments p where p.member_id=p_old_member_id),0)
  + coalesce((select sum(p.amount) from public.payments p where p.member_id=p_old_member_id and coalesce(p.cancelled,false)=false),0)
 into v_expected;
 if round(p_settlement_amount,2)<>round(v_expected,2) then
  raise exception 'নতুন সদস্যের জমা পুরোনো সদস্যের মোট জমাকৃত অর্থের সমান হতে হবে। প্রয়োজনীয় পরিমাণ: %',v_expected;
 end if;

 v_old_snapshot:=to_jsonb(v_old);
 v_new_member_no:=coalesce(nullif(trim(p_new_member->>'member_id'),''),'RPL-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)));

 insert into public.members(
  member_id,full_name,father_name,mother_name,phone,address,join_date,status,
  legacy_current_share_amount,legacy_active,fine_paused,legacy_payload
 ) values(
  v_new_member_no,trim(p_new_member->>'full_name'),
  nullif(trim(p_new_member->>'father_name'),''),nullif(trim(p_new_member->>'mother_name'),''),
  nullif(trim(p_new_member->>'phone'),''),nullif(trim(p_new_member->>'address'),''),
  coalesce(v_old.join_date,p_settlement_date),'active',
  coalesce(v_old.legacy_current_share_amount,0),true,coalesce(v_old.fine_paused,false),
  jsonb_build_object('profile',
    coalesce(p_new_member->'profile','{}'::jsonb) || jsonb_build_object('email',v_new_email),
    'membership_replacement',jsonb_build_object('replaced_from_member_id',p_old_member_id,'effective_date',p_settlement_date)
  )
 ) returning id into v_new_id;

 -- Transfer the entire member-linked financial position. Allocation rows remain linked
 -- to their original payment/dues/fine records, so FIFO and fine histories stay intact.
 update public.association_monthly_dues set member_id=v_new_id where member_id=p_old_member_id;
 update public.association_payments set member_id=v_new_id where member_id=p_old_member_id;
 update public.association_fines set member_id=v_new_id where member_id=p_old_member_id;
 update public.association_fine_payments set member_id=v_new_id where member_id=p_old_member_id;
 update public.payments set member_id=v_new_id where member_id=p_old_member_id;
 update public.share_history set member_id=v_new_id where member_id=p_old_member_id;

 -- Revoke the outgoing member's email-to-member link while retaining the snapshot in this event.
 update public.members
 set status='inactive',
     legacy_active=false,
     legacy_payload=jsonb_set(coalesce(legacy_payload,'{}'::jsonb),'{profile}',coalesce(legacy_payload->'profile','{}'::jsonb) || jsonb_build_object('email',null),true)
 where id=p_old_member_id;

 select to_jsonb(m) into v_new_snapshot from public.members m where m.id=v_new_id;
 insert into public.association_member_replacements(
  outgoing_member_id,incoming_member_id,settlement_amount,settlement_date,
  settlement_method,settlement_reference,reason,outgoing_snapshot,incoming_snapshot,created_by
 ) values(
  p_old_member_id,v_new_id,v_expected,p_settlement_date,p_settlement_method,
  coalesce(p_settlement_reference,''),coalesce(p_reason,''),v_old_snapshot,v_new_snapshot,auth.uid()
 ) returning id into v_replacement_id;

 insert into public.association_audit_events(table_name,record_id,action,actor_id,old_data,new_data)
 values('members',p_old_member_id,'REPLACED',auth.uid(),v_old_snapshot,
  jsonb_build_object('replacement_id',v_replacement_id,'incoming_member_id',v_new_id,'settlement_amount',v_expected,'effective_date',p_settlement_date));

 return jsonb_build_object(
  'replacement_id',v_replacement_id,'outgoing_member_id',p_old_member_id,
  'incoming_member_id',v_new_id,'member_no',v_new_member_no,'settlement_amount',v_expected,
  'message','সদস্য প্রতিস্থাপন ও সম্পূর্ণ আর্থিক হিসাব স্থানান্তর সম্পন্ন হয়েছে'
 );
end $$;

revoke all on function public.replace_association_member(uuid,jsonb,numeric,date,text,text,text) from public,anon;
grant execute on function public.replace_association_member(uuid,jsonb,numeric,date,text,text,text) to authenticated;

comment on table public.association_member_replacements is 'সদস্য প্রতিস্থাপন, নিষ্পত্তি এবং পুরোনো/নতুন সদস্যের পূর্ণ Snapshot ইতিহাস।';

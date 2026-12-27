-- FOURTEEN ASSOCIATION v24: officer read-only access, member public summary, Treasurer role management.
-- All write permissions remain restricted to the Treasurer and existing member request workflows.

create or replace function public.is_association_treasurer()
returns boolean language sql stable security definer set search_path=''
as $$
  select exists (
    select 1 from public.user_profiles p
    where p.id=auth.uid() and lower(coalesce(p.role,''))='treasurer'
  );
$$;
revoke all on function public.is_association_treasurer() from public, anon;
grant execute on function public.is_association_treasurer() to authenticated;

create or replace function public.is_association_readonly_officer()
returns boolean language sql stable security definer set search_path=''
as $$
  select exists (
    select 1 from public.user_profiles p
    where p.id=auth.uid()
      and lower(coalesce(p.role,'')) in ('president','general_secretary','advisor')
  );
$$;
revoke all on function public.is_association_readonly_officer() from public, anon;
grant execute on function public.is_association_readonly_officer() to authenticated;

-- Officers can read all member records; ordinary members retain own-profile-only access.
grant select on public.members to authenticated;
drop policy if exists members_readonly_officer_all on public.members;
create policy members_readonly_officer_all on public.members
for select to authenticated using (public.is_association_readonly_officer());

-- Read-only access to the complete operational ledgers and reports.
grant select on public.association_monthly_dues,
  public.association_payments,
  public.association_payment_allocations,
  public.association_fines,
  public.association_fine_payments,
  public.association_fund_transactions,
  public.association_investments,
  public.association_fine_allocations,
  public.association_investment_transactions,
  public.association_profit_controls,
  public.association_profit_control_history,
  public.association_records,
  public.association_audit_events
to authenticated;

drop policy if exists association_dues_officer_read on public.association_monthly_dues;
create policy association_dues_officer_read on public.association_monthly_dues
for select to authenticated using (public.is_association_readonly_officer());

drop policy if exists association_payments_officer_read on public.association_payments;
create policy association_payments_officer_read on public.association_payments
for select to authenticated using (public.is_association_readonly_officer());

drop policy if exists association_allocations_officer_read on public.association_payment_allocations;
create policy association_allocations_officer_read on public.association_payment_allocations
for select to authenticated using (public.is_association_readonly_officer());

drop policy if exists association_fines_officer_read on public.association_fines;
create policy association_fines_officer_read on public.association_fines
for select to authenticated using (public.is_association_readonly_officer());

drop policy if exists association_fine_payments_officer_read on public.association_fine_payments;
create policy association_fine_payments_officer_read on public.association_fine_payments
for select to authenticated using (public.is_association_readonly_officer());

drop policy if exists association_fund_officer_read on public.association_fund_transactions;
create policy association_fund_officer_read on public.association_fund_transactions
for select to authenticated using (public.is_association_readonly_officer());

drop policy if exists association_investments_officer_read on public.association_investments;
create policy association_investments_officer_read on public.association_investments
for select to authenticated using (public.is_association_readonly_officer());

drop policy if exists association_fine_allocations_officer_read on public.association_fine_allocations;
create policy association_fine_allocations_officer_read on public.association_fine_allocations
for select to authenticated using (public.is_association_readonly_officer());

drop policy if exists association_investment_tx_officer_read on public.association_investment_transactions;
create policy association_investment_tx_officer_read on public.association_investment_transactions
for select to authenticated using (public.is_association_readonly_officer());

drop policy if exists association_profit_controls_officer_read on public.association_profit_controls;
create policy association_profit_controls_officer_read on public.association_profit_controls
for select to authenticated using (public.is_association_readonly_officer());

drop policy if exists association_profit_history_officer_read on public.association_profit_control_history;
create policy association_profit_history_officer_read on public.association_profit_control_history
for select to authenticated using (public.is_association_readonly_officer());

drop policy if exists association_records_officer_read on public.association_records;
create policy association_records_officer_read on public.association_records
for select to authenticated using (public.is_association_readonly_officer());

drop policy if exists association_audit_officer_read on public.association_audit_events;
create policy association_audit_officer_read on public.association_audit_events
for select to authenticated using (public.is_association_readonly_officer());

-- Treasurer-only directory and role assignment. The UI never receives service-role credentials.
create or replace function public.get_association_user_directory()
returns table(user_id uuid, email text, full_name text, role text)
language plpgsql stable security definer set search_path=public
as $$
begin
  if not public.is_association_treasurer() then
    raise exception 'শুধু কোষাধ্যক্ষ দায়িত্বশীলদের অ্যাকাউন্ট পরিচালনা করতে পারবেন';
  end if;
  return query
    select u.id, u.email::text, coalesce(p.full_name,''), lower(coalesce(p.role,'member'))
    from auth.users u
    left join public.user_profiles p on p.id=u.id
    where u.email_confirmed_at is not null
    order by coalesce(p.full_name,''), u.email;
end;
$$;
revoke all on function public.get_association_user_directory() from public, anon;
grant execute on function public.get_association_user_directory() to authenticated;

create or replace function public.set_association_user_role(p_user_id uuid, p_role text)
returns void language plpgsql security definer set search_path=public
as $$
declare v_role text := lower(trim(coalesce(p_role,'')));
begin
  if not public.is_association_treasurer() then
    raise exception 'শুধু কোষাধ্যক্ষ দায়িত্বশীলদের পদবি নির্ধারণ করতে পারবেন';
  end if;
  if p_user_id is null or p_user_id=auth.uid() then
    raise exception 'নিজের কোষাধ্যক্ষ অ্যাকাউন্টের পদবি এই প্যানেল থেকে পরিবর্তন করা যাবে না';
  end if;
  if v_role not in ('member','president','general_secretary','advisor') then
    raise exception 'অনুমোদিত পদবি নির্বাচন করুন';
  end if;
  update public.user_profiles
  set role=v_role
  where id=p_user_id;
  if not found then
    raise exception 'ব্যবহারকারীর প্রোফাইল পাওয়া যায়নি';
  end if;
end;
$$;
revoke all on function public.set_association_user_role(uuid,text) from public, anon;
grant execute on function public.set_association_user_role(uuid,text) to authenticated;

-- Aggregate-only dashboard for ordinary members. No member identity or individual ledger data is returned.
create or replace function public.get_association_public_summary()
returns jsonb language plpgsql stable security definer set search_path=public
as $$
declare v_result jsonb;
begin
  if auth.uid() is null then raise exception 'লগইন প্রয়োজন'; end if;
  if not public.is_association_treasurer()
     and not public.is_association_readonly_officer()
     and public.current_fourteen_member_id() is null then
    raise exception 'সক্রিয় সদস্য অ্যাকাউন্ট প্রয়োজন';
  end if;

  select jsonb_build_object(
    'member_count', (select count(*) from public.members m where coalesce(m.legacy_active,true)=true and coalesce(m.status,'active')='active'),
    'total_deposits', (select coalesce(sum(p.amount),0) from public.association_payments p),
    'total_advance', (select coalesce(sum(p.advance_amount),0) from public.association_payments p),
    'total_dues', (select coalesce(sum(d.due_amount),0) from public.association_monthly_dues d),
    'dues_paid', (select coalesce(sum(a.amount),0) from public.association_payment_allocations a),
    'total_arrears', greatest(
      (select coalesce(sum(d.due_amount),0) from public.association_monthly_dues d)
      - (select coalesce(sum(a.amount),0) from public.association_payment_allocations a), 0),
    'total_fines', (select coalesce(sum(f.amount),0) from public.association_fines f),
    'fines_paid', (select coalesce(sum(a.amount),0) from public.association_fine_allocations a),
    'income', (select coalesce(sum(t.amount),0) from public.association_fund_transactions t where t.direction='income' and t.reversed_at is null),
    'expense', (select coalesce(sum(t.amount),0) from public.association_fund_transactions t where t.direction='expense' and t.reversed_at is null),
    'active_investment', (select coalesce(sum(case when t.transaction_type='invest' then t.amount when t.transaction_type in ('principal_return','loss') then -t.amount else 0 end),0)
      from public.association_investment_transactions t)
  ) into v_result;
  return v_result;
end;
$$;
revoke all on function public.get_association_public_summary() from public, anon;
grant execute on function public.get_association_public_summary() to authenticated;

-- Read-only officers may request any member statement. Unlike Treasurer/member statements,
-- this branch does not generate or update monthly dues as a side effect.
create or replace function public.get_association_member_statement(p_member_id uuid default null)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
  v_member_id uuid;
  v_share numeric(14,2);
  v_cutoff date;
  v_result jsonb;
  v_is_treasurer boolean;
  v_is_officer boolean;
  v_email text;
begin
  if auth.uid() is null then raise exception 'লগইন প্রয়োজন'; end if;
  v_is_treasurer := public.is_association_treasurer();
  v_is_officer := public.is_association_readonly_officer();

  if v_is_treasurer or v_is_officer then
    if p_member_id is null then raise exception 'সদস্য নির্বাচন করতে হবে'; end if;
    v_member_id := p_member_id;
  else
    v_email := public.current_user_verified_email();
    if v_email is null or v_email='' then raise exception 'যাচাইকৃত ইমেইল পাওয়া যায়নি'; end if;
    select m.id into v_member_id from public.members m
    where lower(coalesce(m.legacy_payload #>> '{profile,email}',''))=v_email limit 1;
    if v_member_id is null then raise exception 'এই ইমেইলের সঙ্গে সদস্য প্রোফাইল মেলেনি'; end if;
    if p_member_id is not null and p_member_id<>v_member_id then
      raise exception 'অন্য সদস্যের হিসাব দেখার অনুমতি নেই';
    end if;
  end if;

  select coalesce(m.legacy_current_share_amount,0) into v_share
  from public.members m where m.id=v_member_id;
  if not found then raise exception 'সদস্য পাওয়া যায়নি'; end if;

  v_cutoff := case
    when current_date >= least(date_trunc('month',current_date)::date + 29,
      (date_trunc('month',current_date)::date + interval '1 month - 1 day')::date)
    then date_trunc('month',current_date)::date
    else (date_trunc('month',current_date)::date - interval '1 month')::date
  end;

  if not v_is_officer then
    insert into public.association_monthly_dues(member_id,due_month,due_amount)
    select v_member_id,months.month_start,v_share
    from generate_series(date '2026-05-01',v_cutoff,interval '1 month') as months(month_start)
    on conflict(member_id,due_month) do update set due_amount=excluded.due_amount;
  end if;

  select jsonb_build_object(
    'member_id',m.id,
    'full_name',m.full_name,
    'member_no',coalesce(m.member_id::text,m.legacy_id::text),
    'share_amount',v_share,
    'dues_total',coalesce((select sum(d.due_amount) from public.association_monthly_dues d where d.member_id=m.id),0),
    'dues_paid',coalesce((select sum(a.amount) from public.association_payment_allocations a join public.association_monthly_dues d on d.id=a.due_id where d.member_id=m.id),0),
    'advance_total',coalesce((select sum(p.advance_amount) from public.association_payments p where p.member_id=m.id),0),
    'dues',coalesce((select jsonb_agg(jsonb_build_object(
      'month',d.due_month,'due',d.due_amount,'paid',coalesce(x.paid,0),
      'balance',greatest(d.due_amount-coalesce(x.paid,0),0)
    ) order by d.due_month)
    from public.association_monthly_dues d
    left join lateral (select sum(a.amount) as paid from public.association_payment_allocations a where a.due_id=d.id) x on true
    where d.member_id=m.id),'[]'::jsonb),
    'payments',coalesce((select jsonb_agg(jsonb_build_object(
      'amount',p.amount,'paid_on',p.paid_on,'method',p.payment_method,
      'reference',p.reference,'advance',p.advance_amount
    ) order by p.paid_on desc,p.created_at desc)
    from public.association_payments p where p.member_id=m.id),'[]'::jsonb),
    'fine_total',coalesce((select sum(f.amount) from public.association_fines f where f.member_id=m.id),0),
    'fine_paid',coalesce((select sum(a.amount) from public.association_fine_allocations a
      join public.association_fines f on f.id=a.fine_id where f.member_id=m.id),0)
  ) into v_result from public.members m where m.id=v_member_id;

  return v_result;
end;
$$;
revoke all on function public.get_association_member_statement(uuid) from public, anon;
grant execute on function public.get_association_member_statement(uuid) to authenticated;


-- Officers may inspect replacement history and attached member documents, but cannot modify either.
grant select on public.association_member_replacements to authenticated;
drop policy if exists association_member_replacements_officer_read on public.association_member_replacements;
create policy association_member_replacements_officer_read
on public.association_member_replacements for select to authenticated
using (public.is_association_readonly_officer());

drop policy if exists member_files_readonly_officer_all on storage.objects;
create policy member_files_readonly_officer_all
on storage.objects for select to authenticated
using (bucket_id='member-files' and public.is_association_readonly_officer());


-- Close the legacy self-signature upload path: only the Treasurer may upload or replace any official signature.
create or replace function public.my_officer_signature_role()
returns text language sql stable security definer set search_path=''
as $$
  select case when exists(
    select 1 from public.user_profiles p
    where p.id=auth.uid() and lower(p.role)='treasurer'
  ) then 'treasurer' else null end;
$$;
revoke all on function public.my_officer_signature_role() from public, anon;
grant execute on function public.my_officer_signature_role() to authenticated;

create or replace function public.set_my_officer_signature(p_officer_role text,p_storage_path text)
returns void language plpgsql security definer set search_path=public
as $$
begin
  if not public.is_association_treasurer() then
    raise exception 'শুধু কোষাধ্যক্ষ অফিসিয়াল স্বাক্ষর আপলোড বা পরিবর্তন করতে পারবেন';
  end if;
  if p_officer_role not in ('president','general_secretary','treasurer') then
    raise exception 'স্বাক্ষরের পদবি সঠিক নয়';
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
revoke all on function public.set_my_officer_signature(text,text) from public, anon;
grant execute on function public.set_my_officer_signature(text,text) to authenticated;

drop policy if exists association_signatures_insert_self on storage.objects;
create policy association_signatures_insert_self on storage.objects
for insert to authenticated with check(
 bucket_id='association-signatures'
 and public.is_association_treasurer()
 and (storage.foldername(name))[1]=auth.uid()::text
 and (storage.foldername(name))[2] in ('president','general_secretary','treasurer')
);


-- Officers cannot use the member self-service photo exception to change their own member record.
drop policy if exists member_files_insert_own_verified_email on storage.objects;
create policy member_files_insert_own_verified_email
on storage.objects for insert to authenticated
with check (
  bucket_id='member-files'
  and (storage.foldername(name))[2]='photo'
  and not public.is_association_readonly_officer()
  and exists (
    select 1 from public.members m
    where m.id::text=(storage.foldername(name))[1]
      and lower(coalesce(m.legacy_payload #>> '{profile,email}',''))=public.current_user_verified_email()
  )
);

create or replace function public.set_my_member_photo(p_photo_path text)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_member_id uuid;
begin
  if public.is_association_readonly_officer() then
    raise exception 'দায়িত্বশীল Read-only অ্যাকাউন্ট থেকে সদস্যের তথ্য পরিবর্তন করা যাবে না';
  end if;
  select m.id into v_member_id from public.members m
  where lower(coalesce(m.legacy_payload #>> '{profile,email}',''))=public.current_user_verified_email()
  limit 1;
  if v_member_id is null then raise exception 'এই লগইন ইমেইলের সঙ্গে কোনো সদস্য প্রোফাইল পাওয়া যায়নি।'; end if;
  if p_photo_path is null or p_photo_path !~ ('^'||v_member_id::text||'/photo/[A-Za-z0-9._-]+$') then
    raise exception 'ছবির ফাইল-পাথ গ্রহণযোগ্য নয়।';
  end if;
  if not exists(select 1 from storage.objects o where o.bucket_id='member-files' and o.name=p_photo_path) then
    raise exception 'আপলোড করা ছবিটি পাওয়া যায়নি।';
  end if;
  update public.members m
  set legacy_payload=coalesce(m.legacy_payload,'{}'::jsonb)||jsonb_build_object(
    'profile',coalesce(m.legacy_payload->'profile','{}'::jsonb)||jsonb_build_object('photo_path',p_photo_path)
  )
  where m.id=v_member_id;
  return jsonb_build_object('success',true,'member_id',v_member_id);
end;
$$;
revoke all on function public.set_my_member_photo(text) from public, anon;
grant execute on function public.set_my_member_photo(text) to authenticated;

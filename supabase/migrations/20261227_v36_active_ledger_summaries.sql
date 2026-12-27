-- v36: exclude soft-cancelled ledger entries from all financial summaries.
alter table public.association_payments add column if not exists reversed_at timestamptz, add column if not exists reversal_note text not null default '';
alter table public.association_fines add column if not exists reversed_at timestamptz, add column if not exists reversal_note text not null default '';
alter table public.association_fine_payments add column if not exists reversed_at timestamptz, add column if not exists reversal_note text not null default '';
alter table public.association_investment_transactions add column if not exists reversed_at timestamptz, add column if not exists reversal_note text not null default '';
create or replace function public.get_association_member_statement(p_member_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path=public
as $$
declare
  v_member_id uuid;
  v_share numeric(14,2);
  v_cutoff date;
  v_result jsonb;
  v_is_treasurer boolean;
  v_email text;
begin
  if auth.uid() is null then raise exception 'লগইন প্রয়োজন'; end if;
  select exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer')
    into v_is_treasurer;

  if v_is_treasurer then
    if p_member_id is null then raise exception 'সদস্য নির্বাচন করতে হবে'; end if;
    v_member_id := p_member_id;
  else
    v_email := public.current_user_verified_email();
    if v_email is null or v_email='' then raise exception 'যাচাইকৃত ইমেইল পাওয়া যায়নি'; end if;
    select m.id into v_member_id
      from public.members m
      where lower(coalesce(m.legacy_payload #>> '{profile,email}',''))=v_email
      limit 1;
    if v_member_id is null then raise exception 'এই ইমেইলের সঙ্গে সদস্য প্রোফাইল মেলেনি'; end if;
    if p_member_id is not null and p_member_id<>v_member_id then raise exception 'অন্য সদস্যের হিসাব দেখার অনুমতি নেই'; end if;
  end if;

  select coalesce(m.legacy_current_share_amount,0) into v_share
    from public.members m where m.id=v_member_id;
  if not found then raise exception 'সদস্য পাওয়া যায়নি'; end if;

  v_cutoff := case
    when current_date >= least(date_trunc('month',current_date)::date + 29,(date_trunc('month',current_date)::date + interval '1 month - 1 day')::date)
      then date_trunc('month',current_date)::date
    else (date_trunc('month',current_date)::date - interval '1 month')::date
  end;

  insert into public.association_monthly_dues(member_id,due_month,due_amount)
  select v_member_id,months.month_start,v_share
  from generate_series(date '2026-05-01',v_cutoff,interval '1 month') as months(month_start)
  on conflict(member_id,due_month) do update set due_amount=excluded.due_amount;

  select jsonb_build_object(
    'member_id',m.id,
    'full_name',m.full_name,
    'member_no',coalesce(m.member_id,m.legacy_id),
    'share_amount',v_share,
    'dues_total',coalesce((select sum(d.due_amount) from public.association_monthly_dues d where d.member_id=m.id),0),
    'dues_paid',coalesce((select sum(a.amount) from public.association_payment_allocations a join public.association_monthly_dues d on d.id=a.due_id where d.member_id=m.id),0),
    'advance_total',coalesce((select sum(p.advance_amount) from public.association_payments p where p.member_id=m.id and p.reversed_at is null),0),
    'dues',coalesce((
      select jsonb_agg(jsonb_build_object(
        'month',d.due_month,
        'due',d.due_amount,
        'paid',coalesce(x.paid,0),
        'balance',greatest(d.due_amount-coalesce(x.paid,0),0)
      ) order by d.due_month)
      from public.association_monthly_dues d
      left join lateral (
        select sum(a.amount) as paid from public.association_payment_allocations a where a.due_id=d.id
      ) x on true
      where d.member_id=m.id
    ),'[]'::jsonb),
    'payments',coalesce((
      select jsonb_agg(jsonb_build_object(
        'amount',p.amount,'paid_on',p.paid_on,'method',p.payment_method,
        'reference',p.reference,'advance',p.advance_amount
      ) order by p.paid_on desc,p.created_at desc)
      from public.association_payments p where p.member_id=m.id and p.reversed_at is null
    ),'[]'::jsonb),
    'fine_total',coalesce((select sum(f.amount) from public.association_fines f where f.member_id=m.id and f.reversed_at is null),0),
    'fine_paid',coalesce((
      select sum(a.amount) from public.association_fine_allocations a
      join public.association_fines f on f.id=a.fine_id where f.member_id=m.id and f.reversed_at is null
    ),0)
  ) into v_result
  from public.members m where m.id=v_member_id;

  return v_result;
end;
$$;


create or replace function public.get_association_member_financial_summary(p_member_id uuid)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare v_result jsonb; v_cutoff date; v_share numeric(14,2);
begin
 if not public.is_association_treasurer() then raise exception 'শুধু কোষাধ্যক্ষ সদস্যের পূর্ণ আর্থিক সারাংশ দেখতে পারবেন'; end if;
 select coalesce(m.legacy_current_share_amount,0) into v_share from public.members m where m.id=p_member_id;
 if not found then raise exception 'সদস্য পাওয়া যায়নি'; end if;
 v_cutoff:=case when current_date>=least(date_trunc('month',current_date)::date+29,(date_trunc('month',current_date)::date+interval '1 month - 1 day')::date)
  then date_trunc('month',current_date)::date else (date_trunc('month',current_date)::date-interval '1 month')::date end;
 if v_cutoff>=date '2026-05-01' then
  insert into public.association_monthly_dues(member_id,due_month,due_amount)
  select p_member_id,g.month_start,v_share from generate_series(date '2026-05-01',v_cutoff,interval '1 month') g(month_start)
  on conflict(member_id,due_month) do update set due_amount=excluded.due_amount;
 end if;
 select jsonb_build_object(
  'member_id',m.id,'full_name',m.full_name,
  'total_deposits',coalesce((select sum(p.amount) from public.association_payments p where p.member_id=m.id and p.reversed_at is null),0),
  'dues_paid',coalesce((select sum(a.amount) from public.association_payment_allocations a join public.association_monthly_dues d on d.id=a.due_id where d.member_id=m.id),0),
  'dues_total',coalesce((select sum(d.due_amount) from public.association_monthly_dues d where d.member_id=m.id),0),
  'arrears',greatest(coalesce((select sum(d.due_amount) from public.association_monthly_dues d where d.member_id=m.id),0)-coalesce((select sum(a.amount) from public.association_payment_allocations a join public.association_monthly_dues d on d.id=a.due_id where d.member_id=m.id),0),0),
  'overdue_months',coalesce((select count(*) from public.association_monthly_dues d where d.member_id=m.id and d.due_month<date_trunc('month',current_date)::date and d.due_amount>coalesce((select sum(a.amount) from public.association_payment_allocations a where a.due_id=d.id),0)),0),
  'advance',coalesce((select sum(p.advance_amount) from public.association_payments p where p.member_id=m.id and p.reversed_at is null),0),
  'fine_total',coalesce((select sum(f.amount) from public.association_fines f where f.member_id=m.id and f.reversed_at is null),0),
  'fine_paid',coalesce((select sum(a.amount) from public.association_fine_allocations a join public.association_fines f on f.id=a.fine_id where f.member_id=m.id and f.reversed_at is null),0)
 ) into v_result from public.members m where m.id=p_member_id;
 if v_result is null then raise exception 'সদস্য পাওয়া যায়নি'; end if;
 return v_result;
end;
$$;

create or replace view public.association_fund_summary_v4 as
with base as (
 select coalesce((select sum(amount) from public.association_payments where reversed_at is null),0) member_deposits,
 coalesce((select sum(amount) from public.association_fund_transactions where direction='income' and reversed_at is null),0) other_income,
 coalesce((select sum(amount) from public.association_fund_transactions where direction='expense' and reversed_at is null),0) expenses,
 coalesce((select sum(amount) from public.association_investment_transactions where transaction_type='profit' and reversed_at is null),0) investment_profit,
 coalesce((select sum(amount) from public.association_investment_transactions where transaction_type='loss' and reversed_at is null),0) investment_loss,
 coalesce((select sum(amount) from public.association_investment_transactions where transaction_type='invest' and reversed_at is null),0) deployed,
 coalesce((select sum(amount) from public.association_investment_transactions where transaction_type='principal_return' and reversed_at is null),0) returned
)
select member_deposits,other_income,expenses,investment_profit,investment_loss,
 member_deposits+other_income-expenses+investment_profit-investment_loss total_fund,
 member_deposits+other_income-expenses-deployed+returned+investment_profit available_cash,
 deployed-returned-investment_loss invested_asset
from base;
grant select on public.association_fund_summary_v4 to authenticated;

-- Keep investment cash/capital validations consistent with soft-cancelled rows.
create or replace function public.record_association_investment_transaction(
 p_investment_id uuid,p_type text,p_date date,p_amount numeric,p_method text default 'নগদ',
 p_reference text default '',p_notes text default ''
) returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_current numeric(14,2); v_cash numeric(14,2); v_member numeric(14,2);
 v_fund_income numeric(14,2); v_fund_expense numeric(14,2); v_invested numeric(14,2);
 v_returned numeric(14,2); v_losses numeric(14,2);
begin
 if not exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer') then raise exception 'অনুমতি নেই'; end if;
 if p_date is null or p_amount is null or p_amount<=0 or p_type not in ('invest','principal_return','profit','loss')
    or p_method not in ('বিকাশ','নগদ','ব্যাংক') then raise exception 'লেনদেনের তথ্য সঠিক নয়'; end if;
 perform 1 from public.association_investments where id=p_investment_id for update;
 if not found then raise exception 'বিনিয়োগ পাওয়া যায়নি'; end if;
 select coalesce(sum(amount),0) into v_member from public.association_payments where reversed_at is null;
 select coalesce(sum(case when direction='income' then amount else 0 end),0),
        coalesce(sum(case when direction='expense' then amount else 0 end),0)
 into v_fund_income,v_fund_expense from public.association_fund_transactions where reversed_at is null;
 select coalesce(sum(case when transaction_type='invest' then amount when transaction_type in ('principal_return','loss') then -amount else 0 end),0),
        coalesce(sum(case when transaction_type='principal_return' then amount else 0 end),0)
 into v_invested,v_returned from public.association_investment_transactions where reversed_at is null;
 select coalesce(sum(case when transaction_type='invest' then amount else 0 end),0) into v_invested
 from public.association_investment_transactions where reversed_at is null;
 -- Available cash includes cash profits and returned principal; losses reduce the investment asset, not cash.
 select v_member+v_fund_income-v_fund_expense
   -coalesce(sum(case when transaction_type='invest' then amount when transaction_type='principal_return' then -amount when transaction_type='profit' then -amount else 0 end),0)
 into v_cash from public.association_investment_transactions where reversed_at is null;
 select coalesce(sum(case when transaction_type='invest' then amount when transaction_type in ('principal_return','loss') then -amount else 0 end),0)
 into v_current from public.association_investment_transactions where investment_id=p_investment_id and reversed_at is null;
 if p_type='invest' and p_amount>v_cash then raise exception 'পর্যাপ্ত নগদ তহবিল নেই। বর্তমানে বিনিয়োগযোগ্য নগদ: %',round(v_cash,2); end if;
 if p_type in ('principal_return','loss') and p_amount>v_current then raise exception 'ফেরত/ক্ষতির পরিমাণ অবশিষ্ট বিনিয়োগ মূলধনের বেশি হতে পারবে না'; end if;
 insert into public.association_investment_transactions(investment_id,transaction_type,transaction_date,amount,payment_method,reference,notes,created_by)
 values(p_investment_id,p_type,p_date,p_amount,p_method,coalesce(p_reference,''),coalesce(p_notes,''),auth.uid()) returning id into v_id;
 return v_id;
end $$;

create or replace function public.save_association_investment(
 p_id uuid,p_title text,p_institution text,p_invested_on date,p_maturity_on date,
 p_principal numeric,p_expected_return numeric,p_status text,p_notes text,
 p_investment_type text default 'অন্যান্য'
) returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_cash numeric(14,2); v_member numeric(14,2); v_income numeric(14,2); v_expense numeric(14,2);
begin
 if not exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer') then raise exception 'অনুমতি নেই'; end if;
 if nullif(trim(p_title),'') is null or p_invested_on is null or p_principal is null or p_principal<=0
    or coalesce(p_expected_return,0)<0 or p_status not in ('active','matured','closed') then raise exception 'বিনিয়োগের তথ্য সঠিক নয়'; end if;
 if p_id is null then
  select coalesce(sum(amount),0) into v_member from public.association_payments where reversed_at is null;
  select coalesce(sum(case when direction='income' then amount else 0 end),0),coalesce(sum(case when direction='expense' then amount else 0 end),0)
  into v_income,v_expense from public.association_fund_transactions where reversed_at is null;
  select v_member+v_income-v_expense-coalesce(sum(case when transaction_type='invest' then amount when transaction_type='principal_return' then -amount when transaction_type='profit' then -amount else 0 end),0)
  into v_cash from public.association_investment_transactions where reversed_at is null;
  if p_principal>v_cash then raise exception 'পর্যাপ্ত নগদ তহবিল নেই। বর্তমানে বিনিয়োগযোগ্য নগদ: %',round(v_cash,2); end if;
  insert into public.association_investments(title,institution,investment_type,invested_on,maturity_on,principal,expected_return,status,notes,created_by)
  values(trim(p_title),coalesce(p_institution,''),coalesce(nullif(trim(p_investment_type),''),'অন্যান্য'),p_invested_on,p_maturity_on,p_principal,coalesce(p_expected_return,0),p_status,coalesce(p_notes,''),auth.uid()) returning id into v_id;
  insert into public.association_investment_transactions(investment_id,transaction_type,transaction_date,amount,payment_method,reference,notes,created_by)
  values(v_id,'invest',p_invested_on,p_principal,'নগদ','initial_investment','প্রাথমিক বিনিয়োগ',auth.uid());
 else
  update public.association_investments set title=trim(p_title),institution=coalesce(p_institution,''),investment_type=coalesce(nullif(trim(p_investment_type),''),'অন্যান্য'),
   maturity_on=p_maturity_on,expected_return=coalesce(p_expected_return,0),status=p_status,notes=coalesce(p_notes,''),updated_at=now()
  where id=p_id returning id into v_id;
  if v_id is null then raise exception 'বিনিয়োগ রেকর্ড পাওয়া যায়নি'; end if;
  -- Principal and invested date are immutable after creation; use the transaction ledger for further movements.
 end if;
 return v_id;
end $$;

create or replace function public.update_association_investment_transaction(
 p_id uuid,p_investment_id uuid,p_type text,p_date date,p_amount numeric,p_method text,
 p_reference text default '',p_notes text default '',p_distributable_profit numeric default 0
) returns uuid language plpgsql security definer set search_path=public as $$
declare v_old public.association_investment_transactions%rowtype;
 v_cash numeric(14,2);v_capital numeric(14,2);v_member numeric(14,2);v_income numeric(14,2);v_expense numeric(14,2);
 v_old_ctrl jsonb;v_new_ctrl jsonb;v_profit_delta numeric(14,2);v_share_delta numeric(14,2);
begin
 if not public.is_association_treasurer() then raise exception 'শুধু কোষাধ্যক্ষ বিনিয়োগের লেনদেন সংশোধন করতে পারবেন'; end if;
 if p_date is null or p_amount is null or p_amount<=0 or p_type not in ('invest','principal_return','profit','loss')
  or p_method not in ('বিকাশ','নগদ','ব্যাংক') then raise exception 'লেনদেনের তথ্য সঠিক নয়'; end if;
 if p_type='profit' then
  if coalesce(p_distributable_profit,0)<0 or p_distributable_profit>p_amount then raise exception 'শেয়ারযোগ্য লাভ বাস্তব লাভের বেশি হতে পারবে না'; end if;
 elsif coalesce(p_distributable_profit,0)<>0 then raise exception 'শুধু বাস্তব লাভের সঙ্গে শেয়ারযোগ্য অংশ থাকবে'; end if;
 select * into v_old from public.association_investment_transactions where id=p_id for update;
 if not found then raise exception 'বিনিয়োগের লেনদেন পাওয়া যায়নি'; end if;
 if v_old.reference in ('initial_investment','v4_legacy_initial_principal') then
  if p_type<>'invest' or p_investment_id<>v_old.investment_id then
   raise exception 'প্রাথমিক বিনিয়োগের রেকর্ডের ধরন বা বিনিয়োগ পরিবর্তন করা যাবে না; শুধু তারিখ ও পরিমাণ সংশোধন করা যাবে';
  end if;
 end if;
 perform 1 from public.association_investments where id in (v_old.investment_id,p_investment_id) order by id for update;
 if not exists(select 1 from public.association_investments where id=p_investment_id) then raise exception 'বিনিয়োগ পাওয়া যায়নি'; end if;
 select coalesce(sum(amount),0) into v_member from public.association_payments where reversed_at is null;
 select coalesce(sum(case when direction='income' then amount else 0 end),0),coalesce(sum(case when direction='expense' then amount else 0 end),0)
 into v_income,v_expense from public.association_fund_transactions where reversed_at is null;
 select v_member+v_income-v_expense-coalesce(sum(case when transaction_type='invest' then amount when transaction_type='principal_return' then -amount when transaction_type='profit' then -amount else 0 end),0)
 into v_cash from public.association_investment_transactions where id<>p_id and reversed_at is null;
 select coalesce(sum(case when transaction_type='invest' then amount when transaction_type in ('principal_return','loss') then -amount else 0 end),0)
 into v_capital from public.association_investment_transactions where investment_id=p_investment_id and id<>p_id and reversed_at is null;
 if p_type='invest' and p_amount>v_cash then raise exception 'পর্যাপ্ত নগদ তহবিল নেই'; end if;
 if p_type in ('principal_return','loss') and p_amount>v_capital then raise exception 'ফেরত/ক্ষতির পরিমাণ অবশিষ্ট মূলধনের বেশি হতে পারবে না'; end if;
 update public.association_investment_transactions set investment_id=p_investment_id,transaction_type=p_type,
  transaction_date=p_date,amount=p_amount,payment_method=p_method,reference=coalesce(p_reference,''),
  notes=coalesce(p_notes,''),distributable_profit_amount=case when p_type='profit' then coalesce(p_distributable_profit,0) else 0 end
 where id=p_id;
 if v_old.reference in ('initial_investment','v4_legacy_initial_principal') then
  update public.association_investments set principal=p_amount,invested_on=p_date,updated_at=now() where id=v_old.investment_id;
 end if;
 if v_old.transaction_type='profit' or p_type='profit' then
  v_profit_delta=(case when p_type='profit' then p_amount else 0 end)-(case when v_old.transaction_type='profit' then v_old.amount else 0 end);
  v_share_delta=(case when p_type='profit' then coalesce(p_distributable_profit,0) else 0 end)-(case when v_old.transaction_type='profit' then v_old.distributable_profit_amount else 0 end);
  select to_jsonb(c) into v_old_ctrl from public.association_profit_controls c where c.control_key='current' for update;
  update public.association_profit_controls c set total_earned_profit=greatest(0,c.total_earned_profit+v_profit_delta),
   distributable_profit=greatest(0,c.distributable_profit+v_share_delta),updated_by=auth.uid(),updated_at=now()
  where c.control_key='current' returning to_jsonb(c) into v_new_ctrl;
  insert into public.association_profit_control_history(old_values,new_values,reason,actor_id)
  values(v_old_ctrl,v_new_ctrl,'বিনিয়োগ লাভের লেনদেন সংশোধন: '||p_id,auth.uid());
 end if;
 return p_id;
end $$;

-- Prevent editing cancelled entries and keep FIFO rebuilding limited to active payments.
create or replace function public.update_association_payment(
 p_payment_id uuid,p_member_id uuid,p_amount numeric,p_payment_method text,p_paid_on date,
 p_reference text default '',p_notes text default ''
) returns jsonb
language plpgsql security definer set search_path=public
as $$
declare
 v_old public.association_payments%rowtype;
 v_new_member_name text;
 v_member_id uuid;
 v_payment record;
 v_due record;
 v_left numeric(14,2);
 v_paid numeric(14,2);
 v_apply numeric(14,2);
 v_advance numeric(14,2);
 v_cutoff date;
 v_month date;
 v_old_json jsonb;
 v_new_json jsonb;
begin
 if not public.is_association_treasurer() then raise exception 'শুধু কোষাধ্যক্ষ লেনদেন সংশোধন করতে পারবেন'; end if;
 if p_amount is null or p_amount<=0 then raise exception 'জমার পরিমাণ শূন্যের বেশি হতে হবে'; end if;
 if p_paid_on is null or p_payment_method not in ('বিকাশ','নগদ','ব্যাংক') then raise exception 'লেনদেনের তথ্য সঠিক নয়'; end if;
 select * into v_old from public.association_payments where id=p_payment_id for update;
 if not found then raise exception 'লেনদেন পাওয়া যায়নি'; end if;
 if v_old.reversed_at is not null then raise exception 'বাতিল করা জমা সংশোধন করা যাবে না'; end if;
 perform 1 from public.members where id in (v_old.member_id,p_member_id) order by id for update;
 if not exists(select 1 from public.members where id=p_member_id) then raise exception 'নির্বাচিত সদস্য পাওয়া যায়নি'; end if;
 v_old_json:=to_jsonb(v_old)-'created_by';
 update public.association_payments
 set member_id=p_member_id,amount=p_amount,payment_method=p_payment_method,paid_on=p_paid_on,
     reference=coalesce(p_reference,''),notes=coalesce(p_notes,'')
 where id=p_payment_id;
 select full_name into v_new_member_name from public.members where id=p_member_id;
 v_new_json:=jsonb_build_object('id',p_payment_id,'member_id',p_member_id,'member_name',v_new_member_name,
   'amount',p_amount,'payment_method',p_payment_method,'paid_on',p_paid_on,
   'reference',coalesce(p_reference,''),'notes',coalesce(p_notes,''));
 insert into public.association_audit_events(table_name,record_id,action,actor_id,old_data,new_data)
 values('association_payments',p_payment_id,'UPDATE',auth.uid(),v_old_json,v_new_json);

 for v_member_id in
   select distinct member_uuid from unnest(array[v_old.member_id,p_member_id]) as u(member_uuid)
 loop
   select case when current_date >= least(date_trunc('month',current_date)::date+29,
       (date_trunc('month',current_date)::date+interval '1 month - 1 day')::date)
       then date_trunc('month',current_date)::date
       else (date_trunc('month',current_date)::date-interval '1 month')::date end into v_cutoff;
   if v_cutoff>=date '2026-05-01' then
     insert into public.association_monthly_dues(member_id,due_month,due_amount)
     select v_member_id,g.month_start,coalesce(m.legacy_current_share_amount,0)
     from generate_series(date '2026-05-01',v_cutoff,interval '1 month') g(month_start)
     join public.members m on m.id=v_member_id
     on conflict(member_id,due_month) do update set due_amount=excluded.due_amount;
   end if;
   delete from public.association_payment_allocations a
   using public.association_payments p
   where a.payment_id=p.id and p.member_id=v_member_id;
   for v_payment in
     select id,amount from public.association_payments
     where member_id=v_member_id and reversed_at is null order by paid_on,created_at,id
   loop
     v_left:=v_payment.amount;
     for v_due in
       select d.id,d.due_amount from public.association_monthly_dues d
       where d.member_id=v_member_id order by d.due_month for update
     loop
       exit when v_left<=0;
       select coalesce(sum(a.amount),0) into v_paid
       from public.association_payment_allocations a where a.due_id=v_due.id;
       v_apply:=least(v_left,greatest(v_due.due_amount-v_paid,0));
       if v_apply>0 then
         insert into public.association_payment_allocations(payment_id,due_id,amount)
         values(v_payment.id,v_due.id,v_apply);
         v_left:=v_left-v_apply;
       end if;
     end loop;
     update public.association_payments set advance_amount=greatest(v_left,0) where id=v_payment.id;
   end loop;
 end loop;
 select advance_amount into v_advance from public.association_payments where id=p_payment_id;
 return jsonb_build_object('payment_id',p_payment_id,'member_id',p_member_id,
   'member_name',v_new_member_name,'amount',p_amount,'advance',coalesce(v_advance,0));
end;
$$;

create or replace function public.update_association_fine_payment(
 p_id uuid,p_member_id uuid,p_amount numeric,p_paid_on date,p_method text,p_reference text default '',p_notes text default ''
) returns uuid language plpgsql security definer set search_path=public as $$
declare v_old public.association_fine_payments%rowtype;
begin
 if not public.is_association_treasurer() then raise exception 'শুধু কোষাধ্যক্ষ জরিমানার জমা সংশোধন করতে পারবেন'; end if;
 if p_amount is null or p_amount<=0 or p_paid_on is null or p_method not in ('বিকাশ','নগদ','ব্যাংক') then raise exception 'জরিমানার জমার তথ্য সঠিক নয়'; end if;
 select * into v_old from public.association_fine_payments where id=p_id for update;
 if not found then raise exception 'জরিমানার জমা পাওয়া যায়নি'; end if;
 if v_old.reversed_at is not null then raise exception 'বাতিল করা জরিমানার জমা সংশোধন করা যাবে না'; end if;
 perform 1 from public.members where id in (v_old.member_id,p_member_id) order by id for update;
 if not exists(select 1 from public.members where id=p_member_id) then raise exception 'সদস্য পাওয়া যায়নি'; end if;
 update public.association_fine_payments set member_id=p_member_id,amount=p_amount,paid_on=p_paid_on,payment_method=p_method,
  reference=coalesce(p_reference,''),notes=coalesce(p_notes,'') where id=p_id;
 perform public.rebuild_association_fine_allocations(array[v_old.member_id,p_member_id]);
 return p_id;
end $$;

create or replace function public.update_association_fine(
 p_id uuid,p_member_id uuid,p_fine_month date,p_amount numeric,p_reason text default ''
) returns uuid language plpgsql security definer set search_path=public as $$
declare v_old public.association_fines%rowtype;
begin
 if not public.is_association_treasurer() then raise exception 'শুধু কোষাধ্যক্ষ জরিমানা সংশোধন করতে পারবেন'; end if;
 if p_fine_month is null or extract(day from p_fine_month)<>1 or p_amount is null or p_amount<=0 then raise exception 'জরিমানার তথ্য সঠিক নয়'; end if;
 select * into v_old from public.association_fines where id=p_id for update;
 if not found then raise exception 'জরিমানার রেকর্ড পাওয়া যায়নি'; end if;
 if v_old.reversed_at is not null then raise exception 'বাতিল করা জরিমানা সংশোধন করা যাবে না'; end if;
 perform 1 from public.members where id in (v_old.member_id,p_member_id) order by id for update;
 if not exists(select 1 from public.members where id=p_member_id) then raise exception 'সদস্য পাওয়া যায়নি'; end if;
 update public.association_fines set member_id=p_member_id,fine_month=p_fine_month,amount=p_amount,reason=coalesce(p_reason,'')
 where id=p_id;
 perform public.rebuild_association_fine_allocations(array[v_old.member_id,p_member_id]);
 return p_id;
end $$;

create or replace function public.update_association_investment_transaction(
 p_id uuid,p_investment_id uuid,p_type text,p_date date,p_amount numeric,p_method text,
 p_reference text default '',p_notes text default '',p_distributable_profit numeric default 0
) returns uuid language plpgsql security definer set search_path=public as $$
declare v_old public.association_investment_transactions%rowtype;
 v_cash numeric(14,2);v_capital numeric(14,2);v_member numeric(14,2);v_income numeric(14,2);v_expense numeric(14,2);
 v_old_ctrl jsonb;v_new_ctrl jsonb;v_profit_delta numeric(14,2);v_share_delta numeric(14,2);
begin
 if not public.is_association_treasurer() then raise exception 'শুধু কোষাধ্যক্ষ বিনিয়োগের লেনদেন সংশোধন করতে পারবেন'; end if;
 if p_date is null or p_amount is null or p_amount<=0 or p_type not in ('invest','principal_return','profit','loss')
  or p_method not in ('বিকাশ','নগদ','ব্যাংক') then raise exception 'লেনদেনের তথ্য সঠিক নয়'; end if;
 if p_type='profit' then
  if coalesce(p_distributable_profit,0)<0 or p_distributable_profit>p_amount then raise exception 'শেয়ারযোগ্য লাভ বাস্তব লাভের বেশি হতে পারবে না'; end if;
 elsif coalesce(p_distributable_profit,0)<>0 then raise exception 'শুধু বাস্তব লাভের সঙ্গে শেয়ারযোগ্য অংশ থাকবে'; end if;
 select * into v_old from public.association_investment_transactions where id=p_id for update;
 if not found then raise exception 'বিনিয়োগের লেনদেন পাওয়া যায়নি'; end if;
 if v_old.reversed_at is not null then raise exception 'বাতিল করা বিনিয়োগ লেনদেন সংশোধন করা যাবে না'; end if;
 if v_old.reference in ('initial_investment','v4_legacy_initial_principal') then
  if p_type<>'invest' or p_investment_id<>v_old.investment_id then
   raise exception 'প্রাথমিক বিনিয়োগের রেকর্ডের ধরন বা বিনিয়োগ পরিবর্তন করা যাবে না; শুধু তারিখ ও পরিমাণ সংশোধন করা যাবে';
  end if;
 end if;
 perform 1 from public.association_investments where id in (v_old.investment_id,p_investment_id) order by id for update;
 if not exists(select 1 from public.association_investments where id=p_investment_id) then raise exception 'বিনিয়োগ পাওয়া যায়নি'; end if;
 select coalesce(sum(amount),0) into v_member from public.association_payments;
 select coalesce(sum(case when direction='income' then amount else 0 end),0),coalesce(sum(case when direction='expense' then amount else 0 end),0)
 into v_income,v_expense from public.association_fund_transactions where reversed_at is null;
 select v_member+v_income-v_expense-coalesce(sum(case when transaction_type='invest' then amount when transaction_type='principal_return' then -amount when transaction_type='profit' then -amount else 0 end),0)
 into v_cash from public.association_investment_transactions where id<>p_id;
 select coalesce(sum(case when transaction_type='invest' then amount when transaction_type in ('principal_return','loss') then -amount else 0 end),0)
 into v_capital from public.association_investment_transactions where investment_id=p_investment_id and id<>p_id;
 if p_type='invest' and p_amount>v_cash then raise exception 'পর্যাপ্ত নগদ তহবিল নেই'; end if;
 if p_type in ('principal_return','loss') and p_amount>v_capital then raise exception 'ফেরত/ক্ষতির পরিমাণ অবশিষ্ট মূলধনের বেশি হতে পারবে না'; end if;
 update public.association_investment_transactions set investment_id=p_investment_id,transaction_type=p_type,
  transaction_date=p_date,amount=p_amount,payment_method=p_method,reference=coalesce(p_reference,''),
  notes=coalesce(p_notes,''),distributable_profit_amount=case when p_type='profit' then coalesce(p_distributable_profit,0) else 0 end
 where id=p_id;
 if v_old.reference in ('initial_investment','v4_legacy_initial_principal') then
  update public.association_investments set principal=p_amount,invested_on=p_date,updated_at=now() where id=v_old.investment_id;
 end if;
 if v_old.transaction_type='profit' or p_type='profit' then
  v_profit_delta=(case when p_type='profit' then p_amount else 0 end)-(case when v_old.transaction_type='profit' then v_old.amount else 0 end);
  v_share_delta=(case when p_type='profit' then coalesce(p_distributable_profit,0) else 0 end)-(case when v_old.transaction_type='profit' then v_old.distributable_profit_amount else 0 end);
  select to_jsonb(c) into v_old_ctrl from public.association_profit_controls c where c.control_key='current' for update;
  update public.association_profit_controls c set total_earned_profit=greatest(0,c.total_earned_profit+v_profit_delta),
   distributable_profit=greatest(0,c.distributable_profit+v_share_delta),updated_by=auth.uid(),updated_at=now()
  where c.control_key='current' returning to_jsonb(c) into v_new_ctrl;
  insert into public.association_profit_control_history(old_values,new_values,reason,actor_id)
  values(v_old_ctrl,v_new_ctrl,'বিনিয়োগ লাভের লেনদেন সংশোধন: '||p_id,auth.uid());
 end if;
 return p_id;
end $$;

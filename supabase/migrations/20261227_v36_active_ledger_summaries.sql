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

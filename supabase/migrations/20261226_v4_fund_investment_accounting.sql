-- FOURTEEN ASSOCIATION v4: unified fund accounting and auditable investment movements
alter table public.association_investments
  add column if not exists investment_type text not null default 'অন্যান্য';

create table if not exists public.association_investment_transactions (
 id uuid primary key default gen_random_uuid(),
 investment_id uuid not null references public.association_investments(id) on delete restrict,
 transaction_type text not null check(transaction_type in ('invest','principal_return','profit','loss')),
 transaction_date date not null,
 amount numeric(14,2) not null check(amount>0),
 payment_method text not null default 'নগদ' check(payment_method in ('বিকাশ','নগদ','ব্যাংক')),
 reference text not null default '',
 notes text not null default '',
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now()
);
create index if not exists association_investment_tx_date_idx
 on public.association_investment_transactions(investment_id,transaction_date,created_at);
alter table public.association_investment_transactions enable row level security;
grant select on public.association_investment_transactions to authenticated;
drop policy if exists association_investment_tx_treasurer_read on public.association_investment_transactions;
create policy association_investment_tx_treasurer_read on public.association_investment_transactions
 for select to authenticated using(exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer'));

-- Backfill previously registered investments once; these amounts are treated as already deployed.
insert into public.association_investment_transactions(investment_id,transaction_type,transaction_date,amount,payment_method,reference,notes,created_by)
select i.id,'invest',i.invested_on,i.principal,'নগদ','v4_legacy_initial_principal','v4 migration: পূর্বের বিনিয়োগের প্রাথমিক মূলধন',i.created_by
from public.association_investments i
where not exists(select 1 from public.association_investment_transactions t where t.investment_id=i.id and t.transaction_type='invest');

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
 select coalesce(sum(amount),0) into v_member from public.association_payments;
 select coalesce(sum(case when direction='income' then amount else 0 end),0),
        coalesce(sum(case when direction='expense' then amount else 0 end),0)
 into v_fund_income,v_fund_expense from public.association_fund_transactions where reversed_at is null;
 select coalesce(sum(case when transaction_type='invest' then amount when transaction_type in ('principal_return','loss') then -amount else 0 end),0),
        coalesce(sum(case when transaction_type='principal_return' then amount else 0 end),0)
 into v_invested,v_returned from public.association_investment_transactions;
 select coalesce(sum(case when transaction_type='invest' then amount else 0 end),0) into v_invested
 from public.association_investment_transactions;
 -- Available cash includes cash profits and returned principal; losses reduce the investment asset, not cash.
 select v_member+v_fund_income-v_fund_expense
   -coalesce(sum(case when transaction_type='invest' then amount when transaction_type='principal_return' then -amount when transaction_type='profit' then -amount else 0 end),0)
 into v_cash from public.association_investment_transactions;
 select coalesce(sum(case when transaction_type='invest' then amount when transaction_type in ('principal_return','loss') then -amount else 0 end),0)
 into v_current from public.association_investment_transactions where investment_id=p_investment_id;
 if p_type='invest' and p_amount>v_cash then raise exception 'পর্যাপ্ত নগদ তহবিল নেই। বর্তমানে বিনিয়োগযোগ্য নগদ: %',round(v_cash,2); end if;
 if p_type in ('principal_return','loss') and p_amount>v_current then raise exception 'ফেরত/ক্ষতির পরিমাণ অবশিষ্ট বিনিয়োগ মূলধনের বেশি হতে পারবে না'; end if;
 insert into public.association_investment_transactions(investment_id,transaction_type,transaction_date,amount,payment_method,reference,notes,created_by)
 values(p_investment_id,p_type,p_date,p_amount,p_method,coalesce(p_reference,''),coalesce(p_notes,''),auth.uid()) returning id into v_id;
 return v_id;
end $$;
grant execute on function public.record_association_investment_transaction(uuid,text,date,numeric,text,text,text) to authenticated;

-- New investment creation records the cash-to-investment transfer atomically.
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
  select coalesce(sum(amount),0) into v_member from public.association_payments;
  select coalesce(sum(case when direction='income' then amount else 0 end),0),coalesce(sum(case when direction='expense' then amount else 0 end),0)
  into v_income,v_expense from public.association_fund_transactions where reversed_at is null;
  select v_member+v_income-v_expense-coalesce(sum(case when transaction_type='invest' then amount when transaction_type='principal_return' then -amount when transaction_type='profit' then -amount else 0 end),0)
  into v_cash from public.association_investment_transactions;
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
grant execute on function public.save_association_investment(uuid,text,text,date,date,numeric,numeric,text,text,text) to authenticated;

-- Rebuild the view because v2 used different output column names.
-- No other database objects depend on this reporting view.
drop view if exists public.association_fund_summary;
create view public.association_fund_summary as
with base as (
 select coalesce((select sum(amount) from public.association_payments),0) member_deposits,
 coalesce((select sum(amount) from public.association_fund_transactions where direction='income' and reversed_at is null),0) other_income,
 coalesce((select sum(amount) from public.association_fund_transactions where direction='expense' and reversed_at is null),0) expenses,
 coalesce((select sum(amount) from public.association_investment_transactions where transaction_type='profit'),0) investment_profit,
 coalesce((select sum(amount) from public.association_investment_transactions where transaction_type='loss'),0) investment_loss,
 coalesce((select sum(amount) from public.association_investment_transactions where transaction_type='invest'),0) deployed,
 coalesce((select sum(amount) from public.association_investment_transactions where transaction_type='principal_return'),0) returned
)
select member_deposits,other_income,expenses,investment_profit,investment_loss,
 member_deposits+other_income-expenses+investment_profit-investment_loss total_fund,
 member_deposits+other_income-expenses-deployed+returned+investment_profit available_cash,
 deployed-returned-investment_loss invested_asset
from base;
grant select on public.association_fund_summary to authenticated;

comment on table public.association_investment_transactions is 'বিনিয়োগে অর্থ স্থানান্তর, মূলধন ফেরত, বাস্তব লাভ ও ক্ষতির অডিট লেজার।';

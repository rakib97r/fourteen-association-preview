-- FOURTEEN ASSOCIATION v2 operational ledgers (additive, no legacy backup import)
-- Keeps the existing login/member identity layer; all new operational records are normalized.
create table if not exists public.association_fund_transactions (
  id uuid primary key default gen_random_uuid(),
  transaction_date date not null,
  direction text not null check (direction in ('income','expense')),
  category text not null,
  description text not null,
  amount numeric(14,2) not null check (amount > 0),
  payment_method text not null default 'নগদ' check (payment_method in ('বিকাশ','নগদ','ব্যাংক')),
  reference text not null default '',
  notes text not null default '',
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  reversed_at timestamptz,
  reversal_note text not null default ''
);
create index if not exists association_fund_transactions_date_idx
  on public.association_fund_transactions(transaction_date desc, created_at desc);

create table if not exists public.association_investments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  institution text not null default '',
  invested_on date not null,
  maturity_on date,
  principal numeric(14,2) not null check (principal > 0),
  expected_return numeric(14,2) not null default 0 check (expected_return >= 0),
  status text not null default 'active' check (status in ('active','matured','closed')),
  notes text not null default '',
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists association_investments_status_idx
  on public.association_investments(status, invested_on desc);

create table if not exists public.association_fine_allocations (
  id uuid primary key default gen_random_uuid(),
  fine_payment_id uuid not null references public.association_fine_payments(id) on delete restrict,
  fine_id uuid not null references public.association_fines(id) on delete restrict,
  amount numeric(14,2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique(fine_payment_id,fine_id)
);

alter table public.association_fund_transactions enable row level security;
alter table public.association_investments enable row level security;
alter table public.association_fine_allocations enable row level security;
grant select on public.association_fund_transactions, public.association_investments,
  public.association_fine_allocations to authenticated;

drop policy if exists association_fund_treasurer_read on public.association_fund_transactions;
create policy association_fund_treasurer_read on public.association_fund_transactions
for select to authenticated using (exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer'));
drop policy if exists association_investments_treasurer_read on public.association_investments;
create policy association_investments_treasurer_read on public.association_investments
for select to authenticated using (exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer'));
drop policy if exists association_fine_allocations_treasurer_read on public.association_fine_allocations;
create policy association_fine_allocations_treasurer_read on public.association_fine_allocations
for select to authenticated using (exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer'));

create or replace function public.record_association_fund_transaction(
  p_date date, p_direction text, p_category text, p_description text,
  p_amount numeric, p_method text default 'নগদ', p_reference text default '', p_notes text default ''
) returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid;
begin
  if not exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer') then
    raise exception 'শুধু Treasurer তহবিলের লেনদেন করতে পারবেন';
  end if;
  if p_date is null or p_direction not in ('income','expense') or nullif(trim(p_category),'') is null
     or nullif(trim(p_description),'') is null or p_amount is null or p_amount<=0
     or p_method not in ('বিকাশ','নগদ','ব্যাংক') then
    raise exception 'লেনদেনের তথ্য সঠিকভাবে পূরণ করুন';
  end if;
  insert into public.association_fund_transactions(transaction_date,direction,category,description,amount,payment_method,reference,notes,created_by)
  values(p_date,p_direction,trim(p_category),trim(p_description),p_amount,p_method,coalesce(p_reference,''),coalesce(p_notes,''),auth.uid())
  returning id into v_id;
  return v_id;
end $$;
grant execute on function public.record_association_fund_transaction(date,text,text,text,numeric,text,text,text) to authenticated;

create or replace function public.save_association_investment(
  p_id uuid, p_title text, p_institution text, p_invested_on date, p_maturity_on date,
  p_principal numeric, p_expected_return numeric, p_status text, p_notes text
) returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid;
begin
  if not exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer') then
    raise exception 'শুধু Treasurer বিনিয়োগ ব্যবস্থাপনা করতে পারবেন';
  end if;
  if nullif(trim(p_title),'') is null or p_invested_on is null or p_principal is null or p_principal<=0
     or coalesce(p_expected_return,0)<0 or p_status not in ('active','matured','closed') then
    raise exception 'বিনিয়োগের তথ্য সঠিক নয়';
  end if;
  if p_id is null then
    insert into public.association_investments(title,institution,invested_on,maturity_on,principal,expected_return,status,notes,created_by)
    values(trim(p_title),coalesce(p_institution,''),p_invested_on,p_maturity_on,p_principal,coalesce(p_expected_return,0),p_status,coalesce(p_notes,''),auth.uid())
    returning id into v_id;
  else
    update public.association_investments set title=trim(p_title),institution=coalesce(p_institution,''),
      invested_on=p_invested_on,maturity_on=p_maturity_on,principal=p_principal,
      expected_return=coalesce(p_expected_return,0),status=p_status,notes=coalesce(p_notes,''),updated_at=now()
    where id=p_id returning id into v_id;
    if v_id is null then raise exception 'বিনিয়োগ রেকর্ড পাওয়া যায়নি'; end if;
  end if;
  return v_id;
end $$;
grant execute on function public.save_association_investment(uuid,text,text,date,date,numeric,numeric,text,text) to authenticated;

create or replace function public.record_association_fine_payment(
  p_member_id uuid, p_amount numeric, p_paid_on date, p_method text, p_reference text default '', p_notes text default ''
) returns jsonb language plpgsql security definer set search_path=public as $$
declare v_payment uuid; v_fine record; v_left numeric(14,2); v_paid numeric(14,2); v_apply numeric(14,2); v_alloc numeric(14,2):=0;
begin
  if not exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer') then raise exception 'অনুমতি নেই'; end if;
  if not exists(select 1 from public.members where id=p_member_id) or p_amount is null or p_amount<=0
     or p_paid_on is null or p_method not in ('বিকাশ','নগদ','ব্যাংক') then raise exception 'জরিমানার জমার তথ্য সঠিক নয়'; end if;
  insert into public.association_fine_payments(member_id,amount,paid_on,payment_method,reference,notes,created_by)
  values(p_member_id,p_amount,p_paid_on,p_method,coalesce(p_reference,''),coalesce(p_notes,''),auth.uid()) returning id into v_payment;
  v_left:=p_amount;
  for v_fine in select f.id,f.amount from public.association_fines f where f.member_id=p_member_id order by f.fine_month,f.created_at for update
  loop
    exit when v_left<=0;
    select coalesce(sum(a.amount),0) into v_paid from public.association_fine_allocations a where a.fine_id=v_fine.id;
    v_apply:=least(v_left,greatest(v_fine.amount-v_paid,0));
    if v_apply>0 then
      insert into public.association_fine_allocations(fine_payment_id,fine_id,amount) values(v_payment,v_fine.id,v_apply);
      v_left:=v_left-v_apply; v_alloc:=v_alloc+v_apply;
    end if;
  end loop;
  return jsonb_build_object('payment_id',v_payment,'allocated',v_alloc,'advance',v_left);
end $$;
grant execute on function public.record_association_fine_payment(uuid,numeric,date,text,text,text) to authenticated;

create or replace view public.association_fund_summary as
select
 coalesce(sum(case when direction='income' and reversed_at is null then amount else 0 end),0) as total_income,
 coalesce(sum(case when direction='expense' and reversed_at is null then amount else 0 end),0) as total_expense,
 coalesce(sum(case when direction='income' and reversed_at is null then amount when direction='expense' and reversed_at is null then -amount else 0 end),0) as net_balance
from public.association_fund_transactions;
grant select on public.association_fund_summary to authenticated;

comment on table public.association_fund_transactions is 'অ্যাসোসিয়েশনের মূল তহবিলের আয়-ব্যয়; জমা/চাঁদা লেজার থেকে পৃথক।';
comment on table public.association_investments is 'বিনিয়োগের মূলধন, মেয়াদ ও প্রত্যাশিত রিটার্নের পৃথক রেজিস্টার।';


create or replace function public.assess_association_fine(p_member_id uuid,p_fine_month date)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_share numeric(14,2); v_paused boolean; v_id uuid; v_month date;
begin
 if not exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer') then raise exception 'অনুমতি নেই'; end if;
 if p_fine_month is null or extract(day from p_fine_month)<>1 then raise exception 'জরিমানার মাসের প্রথম তারিখ দিতে হবে'; end if;
 select coalesce(legacy_current_share_amount,0),coalesce(fine_paused,false) into v_share,v_paused from public.members where id=p_member_id for update;
 if not found then raise exception 'সদস্য পাওয়া যায়নি'; end if;
 if v_paused then raise exception 'এই সদস্যের জরিমানা সাময়িক বন্ধ আছে'; end if;
 if v_share<=0 then raise exception 'সদস্যের শেয়ার মূল্য নেই'; end if;
 if p_fine_month>=date_trunc('month',current_date)::date then raise exception 'বর্তমান বা ভবিষ্যৎ মাসের জরিমানা ধার্য করা যাবে না'; end if;
 insert into public.association_fines(member_id,fine_month,amount,reason,created_by)
 values(p_member_id,p_fine_month,round(v_share*0.05,2),'মাসিক চাঁদা বিলম্ব ফি (৫%)',auth.uid())
 on conflict(member_id,fine_month) do nothing returning id into v_id;
 if v_id is null then select id into v_id from public.association_fines where member_id=p_member_id and fine_month=p_fine_month; end if;
 return v_id;
end $$;
grant execute on function public.assess_association_fine(uuid,date) to authenticated;

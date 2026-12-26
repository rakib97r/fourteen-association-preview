-- FOURTEEN ASSOCIATION: dedicated dues/payment ledger (additive)
-- Monthly dues use the member's current share value retroactively from May 2026.
-- Fines are stored separately and never enter the main association cash ledger.

create table if not exists public.association_monthly_dues (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete restrict,
  due_month date not null,
  due_amount numeric(14,2) not null check (due_amount >= 0),
  created_at timestamptz not null default now(),
  unique(member_id, due_month)
);
create index if not exists association_monthly_dues_member_month_idx
  on public.association_monthly_dues(member_id, due_month);

create table if not exists public.association_payments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete restrict,
  amount numeric(14,2) not null check (amount > 0),
  payment_method text not null check (payment_method in ('বিকাশ','নগদ','ব্যাংক')),
  paid_on date not null,
  reference text not null default '',
  notes text not null default '',
  advance_amount numeric(14,2) not null default 0 check (advance_amount >= 0),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists association_payments_member_date_idx
  on public.association_payments(member_id, paid_on desc);

create table if not exists public.association_payment_allocations (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.association_payments(id) on delete restrict,
  due_id uuid not null references public.association_monthly_dues(id) on delete restrict,
  amount numeric(14,2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique(payment_id, due_id)
);
create index if not exists association_payment_allocations_due_idx
  on public.association_payment_allocations(due_id);

create table if not exists public.association_fines (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete restrict,
  fine_month date not null,
  amount numeric(14,2) not null check (amount > 0),
  reason text not null default '',
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique(member_id, fine_month)
);
create table if not exists public.association_fine_payments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete restrict,
  amount numeric(14,2) not null check (amount > 0),
  paid_on date not null,
  payment_method text not null check (payment_method in ('বিকাশ','নগদ','ব্যাংক')),
  reference text not null default '',
  notes text not null default '',
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.association_monthly_dues enable row level security;
alter table public.association_payments enable row level security;
alter table public.association_payment_allocations enable row level security;
alter table public.association_fines enable row level security;
alter table public.association_fine_payments enable row level security;

grant select on public.association_monthly_dues, public.association_payments,
  public.association_payment_allocations, public.association_fines,
  public.association_fine_payments to authenticated;
revoke insert, update, delete on public.association_monthly_dues,
  public.association_payments, public.association_payment_allocations,
  public.association_fines, public.association_fine_payments from authenticated;

drop policy if exists association_dues_treasurer_all on public.association_monthly_dues;
create policy association_dues_treasurer_all on public.association_monthly_dues for all to authenticated
using (exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer'))
with check (exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer'));
drop policy if exists association_payments_treasurer_read on public.association_payments;
create policy association_payments_treasurer_read on public.association_payments for select to authenticated
using (exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer'));
drop policy if exists association_allocations_treasurer_read on public.association_payment_allocations;
create policy association_allocations_treasurer_read on public.association_payment_allocations for select to authenticated
using (exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer'));
drop policy if exists association_fines_treasurer_all on public.association_fines;
create policy association_fines_treasurer_all on public.association_fines for all to authenticated
using (exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer'))
with check (exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer'));
drop policy if exists association_fine_payments_treasurer_read on public.association_fine_payments;
create policy association_fine_payments_treasurer_read on public.association_fine_payments for select to authenticated
using (exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer'));

create or replace function public.record_association_payment(
  p_member_id uuid, p_amount numeric, p_payment_method text, p_paid_on date,
  p_reference text default '', p_notes text default ''
) returns jsonb
language plpgsql security definer set search_path=public
as $$
declare
  v_share numeric(14,2);
  v_cutoff date;
  v_month date;
  v_due_id uuid;
  v_due numeric(14,2);
  v_paid numeric(14,2);
  v_left numeric(14,2);
  v_apply numeric(14,2);
  v_payment_id uuid;
  v_advance numeric(14,2);
  v_member_name text;
begin
  if not exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer') then
    raise exception 'শুধু Treasurer জমা এন্ট্রি করতে পারবেন';
  end if;
  if p_amount is null or p_amount <= 0 then raise exception 'জমার পরিমাণ শূন্যের বেশি হতে হবে'; end if;
  if p_payment_method not in ('বিকাশ','নগদ','ব্যাংক') then raise exception 'জমার মাধ্যম সঠিক নয়'; end if;
  select m.legacy_current_share_amount, m.full_name into v_share,v_member_name
  from public.members m where m.id=p_member_id for update;
  if not found then raise exception 'সদস্য পাওয়া যায়নি'; end if;
  if coalesce(v_share,0) < 0 then raise exception 'সদস্যের শেয়ারের পরিমাণ সঠিক নয়'; end if;

  -- The current share value is the monthly contribution amount and applies
  -- retroactively from the association start, as agreed.
  v_cutoff := case when p_paid_on >= least(date_trunc('month',p_paid_on)::date + 29, (date_trunc('month',p_paid_on)::date + interval '1 month - 1 day')::date)
                   then date_trunc('month',p_paid_on)::date
                   else (date_trunc('month',p_paid_on)::date - interval '1 month')::date end;
  if v_cutoff >= date '2026-05-01' then
    for v_month in
      select generate_series(date '2026-05-01',v_cutoff,interval '1 month')::date
    loop
      insert into public.association_monthly_dues(member_id,due_month,due_amount)
      values(p_member_id,v_month,coalesce(v_share,0))
      on conflict(member_id,due_month) do update set due_amount=excluded.due_amount;
    end loop;
  end if;

  insert into public.association_payments(member_id,amount,payment_method,paid_on,reference,notes,created_by)
  values(p_member_id,p_amount,p_payment_method,p_paid_on,coalesce(p_reference,''),coalesce(p_notes,''),auth.uid())
  returning id into v_payment_id;

  v_left := p_amount;
  for v_due_id,v_due in
    select d.id,d.due_amount
    from public.association_monthly_dues d
    where d.member_id=p_member_id
    order by d.due_month asc
    for update
  loop
    exit when v_left <= 0;
    select coalesce(sum(a.amount),0) into v_paid
      from public.association_payment_allocations a where a.due_id=v_due_id;
    v_apply := least(v_left,greatest(v_due-v_paid,0));
    if v_apply > 0 then
      insert into public.association_payment_allocations(payment_id,due_id,amount)
      values(v_payment_id,v_due_id,v_apply);
      v_left := v_left-v_apply;
    end if;
  end loop;
  v_advance := greatest(v_left,0);
  update public.association_payments set advance_amount=v_advance where id=v_payment_id;
  return jsonb_build_object('payment_id',v_payment_id,'member_name',v_member_name,
    'amount',p_amount,'allocated',p_amount-v_advance,'advance',v_advance);
end;
$$;
grant execute on function public.record_association_payment(uuid,numeric,text,date,text,text) to authenticated;

create or replace function public.get_association_member_account(p_member_id uuid)
returns jsonb
language plpgsql security definer set search_path=public
as $$
declare v_result jsonb;
begin
  if not exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer') then
    raise exception 'অনুমতি নেই';
  end if;
  -- Prepare all matured monthly dues so the balance is visible before the first payment.
  perform 1 from public.members where id=p_member_id;
  if not found then raise exception 'সদস্য পাওয়া যায়নি'; end if;
  insert into public.association_monthly_dues(member_id,due_month,due_amount)
  select p_member_id,months.month_start,coalesce((select mm.legacy_current_share_amount from public.members mm where mm.id=p_member_id),0)
  from generate_series(date '2026-05-01',
    case when current_date >= least(date_trunc('month',current_date)::date + 29,(date_trunc('month',current_date)::date + interval '1 month - 1 day')::date)
      then date_trunc('month',current_date)::date else (date_trunc('month',current_date)::date - interval '1 month')::date end,
    interval '1 month') as months(month_start)
  on conflict(member_id,due_month) do update set due_amount=excluded.due_amount;
  select jsonb_build_object(
    'member_id',m.id,'full_name',m.full_name,'member_no',coalesce(m.member_id,m.legacy_id),
    'share_amount',coalesce(m.legacy_current_share_amount,0),
    'dues_total',coalesce((select sum(d.due_amount) from public.association_monthly_dues d where d.member_id=m.id),0),
    'dues_paid',coalesce((select sum(a.amount) from public.association_payment_allocations a join public.association_monthly_dues d on d.id=a.due_id where d.member_id=m.id),0),
    'advance_total',coalesce((select sum(p.advance_amount) from public.association_payments p where p.member_id=m.id),0),
    'payments',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'amount',p.amount,'paid_on',p.paid_on,'method',p.payment_method,'reference',p.reference,'advance',p.advance_amount) order by p.paid_on desc,p.created_at desc) from public.association_payments p where p.member_id=m.id),'[]'::jsonb)
  ) into v_result from public.members m where m.id=p_member_id;
  if v_result is null then raise exception 'সদস্য পাওয়া যায়নি'; end if;
  return v_result;
end;
$$;
grant execute on function public.get_association_member_account(uuid) to authenticated;

comment on table public.association_fines is 'জরিমানা মূল্যায়নের পৃথক খাতা; মূল তহবিল/জমার সঙ্গে মেশানো যাবে না।';
comment on table public.association_fine_payments is 'জরিমানা পরিশোধের পৃথক খাতা; মূল জমা লেজার থেকে সম্পূর্ণ আলাদা।';

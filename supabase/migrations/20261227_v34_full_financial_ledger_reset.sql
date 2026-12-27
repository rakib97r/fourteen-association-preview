-- FOURTEEN ASSOCIATION v34: full financial-ledger reset with a private recovery snapshot.
-- Preserves members, member serials, personal/profile data, shares, membership roles,
-- signatures, photos, nominee data and member uploads.
-- The reset is NOT executed by applying this migration. Treasurer must explicitly call
-- reset_association_financial_ledger(...) after reviewing the backup policy.

create table if not exists public.association_financial_reset_backups (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  created_by uuid,
  reason text not null,
  payload jsonb not null
);
alter table public.association_financial_reset_backups enable row level security;
revoke all on public.association_financial_reset_backups from public, anon, authenticated;

create or replace function public.reset_association_financial_ledger(
  p_reason text,
  p_confirmation text
) returns jsonb
language plpgsql
security definer
set search_path=public
as $$
declare
  v_backup_id bigint;
  v_payload jsonb;
  v_member_count integer := 0;
  v_dues_count integer := 0;
  v_start date := date '2026-05-01';
  v_current_month date := date_trunc('month', current_date)::date;
  v_financial_audit_names text[] := array[
    'association_payments','association_payment_allocations','association_monthly_dues',
    'association_fines','association_fine_payments','association_fine_allocations',
    'association_fund_transactions','association_investments',
    'association_investment_transactions','association_profit_controls',
    'association_profit_control_history','association_period_reset'
  ];
begin
  if auth.uid() is null or not public.is_association_treasurer() then
    raise exception 'শুধু কোষাধ্যক্ষ এই পূর্ণ হিসাব রিসেট করতে পারবেন';
  end if;
  if coalesce(length(trim(p_reason)),0) < 10 then
    raise exception 'রিসেটের কারণ কমপক্ষে ১০ অক্ষরে লিখতে হবে';
  end if;
  if upper(trim(coalesce(p_confirmation,''))) <> 'RESET-ALL-FINANCIAL-LEDGERS' then
    raise exception 'নিশ্চিতকরণ বাক্যটি সঠিক নয়';
  end if;

  lock table public.members, public.association_monthly_dues,
    public.association_payments, public.association_payment_allocations,
    public.association_fines, public.association_fine_payments,
    public.association_fine_allocations, public.association_fund_transactions,
    public.association_investments, public.association_investment_transactions,
    public.association_profit_controls, public.association_profit_control_history,
    public.association_audit_events in share row exclusive mode;

  -- Create one complete, private JSON snapshot before deleting anything.
  select jsonb_build_object(
    'members_reference', jsonb_build_object('count',(select count(*) from public.members)),
    'association_monthly_dues',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from public.association_monthly_dues x),
    'association_payments',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from public.association_payments x),
    'association_payment_allocations',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from public.association_payment_allocations x),
    'association_fines',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from public.association_fines x),
    'association_fine_payments',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from public.association_fine_payments x),
    'association_fine_allocations',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from public.association_fine_allocations x),
    'association_fund_transactions',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from public.association_fund_transactions x),
    'association_investments',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from public.association_investments x),
    'association_investment_transactions',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from public.association_investment_transactions x),
    'association_profit_controls',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from public.association_profit_controls x),
    'association_profit_control_history',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from public.association_profit_control_history x),
    'financial_audit_events',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb)
      from public.association_audit_events x where x.table_name = any(v_financial_audit_names))
  ) into v_payload;

  insert into public.association_financial_reset_backups(created_by,reason,payload)
  values(auth.uid(),trim(p_reason),v_payload)
  returning id into v_backup_id;

  -- Remove child rows first. Member identity/profile records are never touched.
  delete from public.association_payment_allocations;
  delete from public.association_payments;
  delete from public.association_fine_allocations;
  delete from public.association_fine_payments;
  delete from public.association_fines;
  delete from public.association_monthly_dues;
  delete from public.association_investment_transactions;
  delete from public.association_investments;
  delete from public.association_fund_transactions;
  delete from public.association_profit_control_history;

  -- Reset profit/capital controls without removing the control row used by the app.
  update public.association_profit_controls
    set total_earned_profit=0,
        distributable_profit=0,
        distributable_capital=0,
        effective_date=v_start,
        notes='নতুন হিসাব শুরু: ১ মে ২০২৬',
        updated_by=auth.uid(),
        updated_at=now()
    where control_key='current';
  insert into public.association_profit_controls(
    control_key,total_earned_profit,distributable_profit,distributable_capital,
    effective_date,notes,updated_by,updated_at
  )
  select 'current',0,0,0,v_start,'নতুন হিসাব শুরু: ১ মে ২০২৬',auth.uid(),now()
  where not exists(select 1 from public.association_profit_controls where control_key='current');

  -- Remove old financial edits, cancellations, deletions and reset audit trails.
  delete from public.association_audit_events
    where table_name = any(v_financial_audit_names);

  -- Recreate dues from May 2026 THROUGH the current month, including the current
  -- month from day one. This is intentionally not a month-end cutoff.
  insert into public.association_monthly_dues(member_id,due_month,due_amount)
  select m.id, months.month_start, greatest(coalesce(m.legacy_current_share_amount,0),0)
  from public.members m
  cross join generate_series(v_start,v_current_month,interval '1 month') as months(month_start)
  on conflict(member_id,due_month) do update set due_amount=excluded.due_amount;

  select count(*) into v_member_count from public.members;
  select count(*) into v_dues_count from public.association_monthly_dues;

  return jsonb_build_object(
    'success',true,
    'backup_id',v_backup_id,
    'members_preserved',v_member_count,
    'dues_created',v_dues_count,
    'start_month',v_start,
    'current_month_included',v_current_month,
    'financial_ledgers_cleared',true
  );
end;
$$;

revoke all on function public.reset_association_financial_ledger(text,text) from public, anon;
grant execute on function public.reset_association_financial_ledger(text,text) to authenticated;

comment on table public.association_financial_reset_backups is
'Private recovery snapshots created automatically before a Treasurer-authorized full financial ledger reset.';

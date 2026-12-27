-- v28: safe Treasurer-only recent-period reset with preview, confirmation, allocation rebuild and audit.
create or replace function public.get_association_period_reset_preview(p_months integer)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare v_latest date; v_start date; v_end date; v_result jsonb;
begin
  if not public.is_association_treasurer() then raise exception 'শুধু কোষাধ্যক্ষ হিসাব পুনঃসেটের প্রিভিউ দেখতে পারবেন'; end if;
  if p_months is null or p_months not in (1,3,6) then raise exception 'শুধু ১, ৩ অথবা ৬ মাস নির্বাচন করা যাবে'; end if;
  select max(month_start) into v_latest from (
    select date_trunc('month',paid_on)::date month_start from public.association_payments
    union all select date_trunc('month',paid_on)::date from public.association_fine_payments
    union all select date_trunc('month',fine_month)::date from public.association_fines
    union all select date_trunc('month',transaction_date)::date from public.association_fund_transactions
    union all select date_trunc('month',transaction_date)::date from public.association_investment_transactions
      where coalesce(reference,'') not in ('initial_investment','v4_legacy_initial_principal')
  ) periods;
  if v_latest is null then raise exception 'পুনঃসেট করার মতো কোনো হিসাব পাওয়া যায়নি'; end if;
  v_start := (v_latest - make_interval(months => p_months-1))::date;
  v_end := (v_latest + interval '1 month')::date;
  select jsonb_build_object(
    'months',p_months,'latest_month',v_latest,'start_month',v_start,'end_month_exclusive',v_end,
    'payment_count',(select count(*) from public.association_payments where paid_on>=v_start and paid_on<v_end),
    'payment_amount',(select coalesce(sum(amount),0) from public.association_payments where paid_on>=v_start and paid_on<v_end),
    'fine_count',(select count(*) from public.association_fines where fine_month>=v_start and fine_month<v_end),
    'fine_amount',(select coalesce(sum(amount),0) from public.association_fines where fine_month>=v_start and fine_month<v_end),
    'fine_payment_count',(select count(*) from public.association_fine_payments where paid_on>=v_start and paid_on<v_end),
    'fine_payment_amount',(select coalesce(sum(amount),0) from public.association_fine_payments where paid_on>=v_start and paid_on<v_end),
    'fund_count',(select count(*) from public.association_fund_transactions where transaction_date>=v_start and transaction_date<v_end),
    'fund_income',(select coalesce(sum(amount),0) from public.association_fund_transactions where transaction_date>=v_start and transaction_date<v_end and direction='income'),
    'fund_expense',(select coalesce(sum(amount),0) from public.association_fund_transactions where transaction_date>=v_start and transaction_date<v_end and direction='expense'),
    'investment_count',(select count(*) from public.association_investment_transactions where transaction_date>=v_start and transaction_date<v_end and coalesce(reference,'') not in ('initial_investment','v4_legacy_initial_principal')),
    'investment_initial_count',(select count(*) from public.association_investment_transactions where transaction_date>=v_start and transaction_date<v_end and coalesce(reference,'') in ('initial_investment','v4_legacy_initial_principal'))
  ) into v_result;
  return v_result;
end; $$;
revoke all on function public.get_association_period_reset_preview(integer) from public,anon;
grant execute on function public.get_association_period_reset_preview(integer) to authenticated;

create or replace function public.reset_association_period(
  p_months integer,p_reason text,p_backup_confirmed boolean,p_confirmation text
) returns jsonb language plpgsql security definer set search_path=public as $$
declare v_preview jsonb; v_start date; v_end date; v_member uuid; v_month date;
  v_payment record; v_due record; v_left numeric(14,2); v_paid numeric(14,2); v_apply numeric(14,2);
  v_cutoff date; v_member_ids uuid[]; v_expected text; v_deleted_payments integer:=0;
  v_deleted_fines integer:=0; v_deleted_fine_payments integer:=0; v_deleted_fund integer:=0;
begin
  if not public.is_association_treasurer() then raise exception 'শুধু কোষাধ্যক্ষ হিসাব পুনঃসেট করতে পারবেন'; end if;
  if p_months not in (1,3,6) then raise exception 'শুধু ১, ৩ অথবা ৬ মাস নির্বাচন করা যাবে'; end if;
  if coalesce(length(trim(p_reason)),0)<10 then raise exception 'পুনঃসেটের কারণ কমপক্ষে ১০ অক্ষরে লিখতে হবে'; end if;
  if coalesce(p_backup_confirmed,false) is not true then raise exception 'পুনঃসেটের আগে সম্পূর্ণ ব্যাকআপ নিতে হবে'; end if;
  v_expected := case when p_months=1 then 'RESET-1-MONTH' else 'RESET-'||p_months||'-MONTHS' end;
  if upper(trim(coalesce(p_confirmation,'')))<>v_expected then raise exception 'নিশ্চিতকরণ বাক্যটি সঠিক নয়'; end if;
  lock table public.association_payments,public.association_payment_allocations,public.association_monthly_dues,
    public.association_fines,public.association_fine_payments,public.association_fine_allocations,
    public.association_fund_transactions,public.association_investment_transactions in share row exclusive mode;
  v_preview := public.get_association_period_reset_preview(p_months);
  if coalesce((v_preview->>'investment_count')::integer,0)>0 then
    raise exception 'নির্বাচিত সময়ে বিনিয়োগের %টি লেনদেন আছে। বিনিয়োগের হিসাব আলাদাভাবে যাচাই না করে এই পুনঃসেট করা যাবে না।',(v_preview->>'investment_count');
  end if;
  v_start := (v_preview->>'start_month')::date; v_end := (v_preview->>'end_month_exclusive')::date;
  delete from public.association_payment_allocations;
  delete from public.association_payments where paid_on>=v_start and paid_on<v_end;
  get diagnostics v_deleted_payments = row_count;
  delete from public.association_fine_allocations;
  delete from public.association_fine_payments where paid_on>=v_start and paid_on<v_end;
  get diagnostics v_deleted_fine_payments = row_count;
  delete from public.association_fines where fine_month>=v_start and fine_month<v_end;
  get diagnostics v_deleted_fines = row_count;
  delete from public.association_fund_transactions where transaction_date>=v_start and transaction_date<v_end;
  get diagnostics v_deleted_fund = row_count;
  -- Restore monthly dues and FIFO allocation from the retained payment history.
  v_cutoff := case when current_date>=least(date_trunc('month',current_date)::date+29,
    (date_trunc('month',current_date)::date+interval '1 month - 1 day')::date)
    then date_trunc('month',current_date)::date else (date_trunc('month',current_date)::date-interval '1 month')::date end;
  for v_member in select id from public.members loop
    for v_month in select generate_series(date '2026-05-01',v_cutoff,interval '1 month')::date loop
      insert into public.association_monthly_dues(member_id,due_month,due_amount)
      select v_member,v_month,coalesce(m.legacy_current_share_amount,0) from public.members m where m.id=v_member
      on conflict(member_id,due_month) do update set due_amount=excluded.due_amount;
    end loop;
    for v_payment in select id,amount from public.association_payments where member_id=v_member order by paid_on,created_at,id loop
      v_left:=v_payment.amount;
      for v_due in select id,due_amount from public.association_monthly_dues where member_id=v_member order by due_month,id for update loop
        exit when v_left<=0;
        select coalesce(sum(a.amount),0) into v_paid from public.association_payment_allocations a where a.due_id=v_due.id;
        v_apply:=least(v_left,greatest(v_due.due_amount-v_paid,0));
        if v_apply>0 then insert into public.association_payment_allocations(payment_id,due_id,amount) values(v_payment.id,v_due.id,v_apply); v_left:=v_left-v_apply; end if;
      end loop;
      update public.association_payments set advance_amount=greatest(v_left,0) where id=v_payment.id;
    end loop;
  end loop;
  select coalesce(array_agg(id),array[]::uuid[]) into v_member_ids from public.members;
  perform public.rebuild_association_fine_allocations(v_member_ids);
  insert into public.association_audit_events(table_name,record_id,action,actor_id,old_data,new_data)
  values('association_period_reset',null,'RESET',auth.uid(),v_preview,
    jsonb_build_object('reason',trim(p_reason),'reset_at',now(),'start_month',v_start,'end_month_exclusive',v_end,
      'deleted_payments',v_deleted_payments,'deleted_fines',v_deleted_fines,
      'deleted_fine_payments',v_deleted_fine_payments,'deleted_fund_transactions',v_deleted_fund));
  return jsonb_build_object('success',true,'preview',v_preview,'deleted_payments',v_deleted_payments,
    'deleted_fines',v_deleted_fines,'deleted_fine_payments',v_deleted_fine_payments,
    'deleted_fund_transactions',v_deleted_fund,'reason',trim(p_reason));
end; $$;
revoke all on function public.reset_association_period(integer,text,boolean,text) from public,anon;
grant execute on function public.reset_association_period(integer,text,boolean,text) to authenticated;

-- Preserve an explicit audit event for each deleted main-ledger payment.
drop trigger if exists association_payment_delete_audit on public.association_payments;
create trigger association_payment_delete_audit after delete on public.association_payments
for each row execute function public.audit_association_ledger_change();
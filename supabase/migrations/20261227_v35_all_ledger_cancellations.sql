-- FOURTEEN ASSOCIATION v35: auditable soft-cancellation for all dedicated financial ledgers.
-- Original records remain recoverable; active balances and FIFO allocations are rebuilt atomically.
alter table public.association_payments add column if not exists reversed_at timestamptz, add column if not exists reversal_note text not null default '';
alter table public.association_fines add column if not exists reversed_at timestamptz, add column if not exists reversal_note text not null default '';
alter table public.association_fine_payments add column if not exists reversed_at timestamptz, add column if not exists reversal_note text not null default '';
alter table public.association_investment_transactions add column if not exists reversed_at timestamptz, add column if not exists reversal_note text not null default '';

create or replace function public.rebuild_association_payment_allocations(p_member_ids uuid[])
returns void language plpgsql security definer set search_path=public as $$
declare v_member uuid; v_payment record; v_due record; v_left numeric(14,2); v_paid numeric(14,2); v_apply numeric(14,2);
begin
 if not public.is_association_treasurer() then raise exception 'অনুমতি নেই'; end if;
 for v_member in select distinct member_uuid from unnest(p_member_ids) as u(member_uuid) where member_uuid is not null loop
  delete from public.association_payment_allocations a using public.association_payments p
   where a.payment_id=p.id and p.member_id=v_member;
  for v_payment in select id,amount from public.association_payments where member_id=v_member and reversed_at is null order by paid_on,created_at,id loop
   v_left:=v_payment.amount;
   for v_due in select id,due_amount from public.association_monthly_dues where member_id=v_member order by due_month,id for update loop
    exit when v_left<=0;
    select coalesce(sum(a.amount),0) into v_paid from public.association_payment_allocations a where a.due_id=v_due.id;
    v_apply:=least(v_left,greatest(v_due.due_amount-v_paid,0));
    if v_apply>0 then insert into public.association_payment_allocations(payment_id,due_id,amount) values(v_payment.id,v_due.id,v_apply); v_left:=v_left-v_apply; end if;
   end loop;
   update public.association_payments set advance_amount=greatest(v_left,0) where id=v_payment.id;
  end loop;
  update public.association_payments set advance_amount=0 where member_id=v_member and reversed_at is not null;
 end loop;
end $$;

create or replace function public.rebuild_association_fine_allocations(p_member_ids uuid[])
returns void language plpgsql security definer set search_path=public as $$
declare v_member uuid;v_payment record;v_fine record;v_left numeric(14,2);v_paid numeric(14,2);v_apply numeric(14,2);
begin
 if not public.is_association_treasurer() then raise exception 'অনুমতি নেই'; end if;
 for v_member in select distinct member_uuid from unnest(p_member_ids) as u(member_uuid) where member_uuid is not null loop
  delete from public.association_fine_allocations a using public.association_fine_payments p
   where a.fine_payment_id=p.id and p.member_id=v_member;
  for v_payment in select id,amount from public.association_fine_payments where member_id=v_member and reversed_at is null order by paid_on,created_at,id loop
   v_left:=v_payment.amount;
   for v_fine in select id,amount from public.association_fines where member_id=v_member and reversed_at is null order by fine_month,created_at,id loop
    exit when v_left<=0;
    select coalesce(sum(a.amount),0) into v_paid from public.association_fine_allocations a where a.fine_id=v_fine.id;
    v_apply:=least(v_left,greatest(v_fine.amount-v_paid,0));
    if v_apply>0 then insert into public.association_fine_allocations(fine_payment_id,fine_id,amount) values(v_payment.id,v_fine.id,v_apply);v_left:=v_left-v_apply;end if;
   end loop;
  end loop;
 end loop;
end $$;

create or replace function public.reverse_association_payment(p_id uuid,p_reason text)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_member uuid;
begin
 if not public.is_association_treasurer() then raise exception 'শুধু কোষাধ্যক্ষ জমা বাতিল করতে পারবেন'; end if;
 if coalesce(length(trim(p_reason)),0)<5 then raise exception 'বাতিলের কারণ কমপক্ষে ৫ অক্ষরে লিখতে হবে'; end if;
 select member_id into v_member from public.association_payments where id=p_id and reversed_at is null for update;
 if not found then raise exception 'সক্রিয় জমা পাওয়া যায়নি'; end if;
 update public.association_payments set reversed_at=now(),reversal_note=trim(p_reason) where id=p_id;
 perform public.rebuild_association_payment_allocations(array[v_member]);
 return p_id;
end $$;

create or replace function public.reverse_association_fine_payment(p_id uuid,p_reason text)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_member uuid;
begin
 if not public.is_association_treasurer() then raise exception 'শুধু কোষাধ্যক্ষ জরিমানার জমা বাতিল করতে পারবেন'; end if;
 if coalesce(length(trim(p_reason)),0)<5 then raise exception 'বাতিলের কারণ কমপক্ষে ৫ অক্ষরে লিখতে হবে'; end if;
 select member_id into v_member from public.association_fine_payments where id=p_id and reversed_at is null for update;
 if not found then raise exception 'সক্রিয় জরিমানার জমা পাওয়া যায়নি'; end if;
 update public.association_fine_payments set reversed_at=now(),reversal_note=trim(p_reason) where id=p_id;
 perform public.rebuild_association_fine_allocations(array[v_member]);
 return p_id;
end $$;

create or replace function public.reverse_association_fine(p_id uuid,p_reason text)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_member uuid;
begin
 if not public.is_association_treasurer() then raise exception 'শুধু কোষাধ্যক্ষ জরিমানা বাতিল করতে পারবেন'; end if;
 if coalesce(length(trim(p_reason)),0)<5 then raise exception 'বাতিলের কারণ কমপক্ষে ৫ অক্ষরে লিখতে হবে'; end if;
 select member_id into v_member from public.association_fines where id=p_id and reversed_at is null for update;
 if not found then raise exception 'সক্রিয় জরিমানা পাওয়া যায়নি'; end if;
 update public.association_fines set reversed_at=now(),reversal_note=trim(p_reason) where id=p_id;
 perform public.rebuild_association_fine_allocations(array[v_member]);
 return p_id;
end $$;

create or replace function public.reverse_association_investment_transaction(p_id uuid,p_reason text)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_old public.association_investment_transactions%rowtype; v_cash numeric(14,2); v_capital numeric(14,2); v_old_ctrl jsonb; v_new_ctrl jsonb;
begin
 if not public.is_association_treasurer() then raise exception 'শুধু কোষাধ্যক্ষ বিনিয়োগের লেনদেন বাতিল করতে পারবেন'; end if;
 if coalesce(length(trim(p_reason)),0)<5 then raise exception 'বাতিলের কারণ কমপক্ষে ৫ অক্ষরে লিখতে হবে'; end if;
 select * into v_old from public.association_investment_transactions where id=p_id and reversed_at is null for update;
 if not found then raise exception 'সক্রিয় বিনিয়োগ লেনদেন পাওয়া যায়নি'; end if;
 if v_old.reference in ('initial_investment','v4_legacy_initial_principal') then raise exception 'প্রাথমিক মূলধনের এন্ট্রি সরাসরি বাতিল করা যাবে না; বিনিয়োগের মূল রেকর্ড সংশোধন করতে হবে'; end if;
 if v_old.transaction_type in ('principal_return','profit') then
  select available_cash into v_cash from public.association_fund_summary_v4;
  if coalesce(v_cash,0)-v_old.amount<0 then raise exception 'এই লেনদেন বাতিল করলে নগদ তহবিল ঋণাত্মক হবে; আগে সংশ্লিষ্ট পরবর্তী লেনদেন সংশোধন করো'; end if;
 end if;
 if v_old.transaction_type='invest' then
  select coalesce(sum(case when transaction_type='invest' then amount when transaction_type in ('principal_return','loss') then -amount else 0 end),0)
   into v_capital from public.association_investment_transactions where investment_id=v_old.investment_id and reversed_at is null and id<>p_id;
  if v_capital<0 then raise exception 'এই বিনিয়োগের পরবর্তী ফেরত/ক্ষতির এন্ট্রি থাকায় মূল বিনিয়োগ বাতিল করা যাচ্ছে না'; end if;
 end if;
 if v_old.transaction_type='profit' then
  select to_jsonb(c) into v_old_ctrl from public.association_profit_controls c where c.control_key='current' for update;
  update public.association_profit_controls c set total_earned_profit=greatest(0,c.total_earned_profit-v_old.amount),
   distributable_profit=greatest(0,c.distributable_profit-coalesce(v_old.distributable_profit_amount,0)),updated_by=auth.uid(),updated_at=now()
   where c.control_key='current' returning to_jsonb(c) into v_new_ctrl;
  insert into public.association_profit_control_history(old_values,new_values,reason,actor_id)
   values(v_old_ctrl,v_new_ctrl,'বিনিয়োগ লাভের লেনদেন বাতিল: '||trim(p_reason),auth.uid());
 end if;
 update public.association_investment_transactions set reversed_at=now(),reversal_note=trim(p_reason) where id=p_id;
 return p_id;
end $$;

revoke all on function public.reverse_association_payment(uuid,text) from public,anon;
revoke all on function public.reverse_association_fine_payment(uuid,text) from public,anon;
revoke all on function public.reverse_association_fine(uuid,text) from public,anon;
revoke all on function public.reverse_association_investment_transaction(uuid,text) from public,anon;
grant execute on function public.reverse_association_payment(uuid,text) to authenticated;
grant execute on function public.reverse_association_fine_payment(uuid,text) to authenticated;
grant execute on function public.reverse_association_fine(uuid,text) to authenticated;
grant execute on function public.reverse_association_investment_transaction(uuid,text) to authenticated;

drop trigger if exists association_payment_update_audit on public.association_payments;
create trigger association_payment_update_audit after update on public.association_payments for each row execute function public.audit_association_ledger_change();
drop trigger if exists association_fine_cancel_audit on public.association_fines;
create trigger association_fine_cancel_audit after update on public.association_fines for each row execute function public.audit_association_ledger_change();
drop trigger if exists association_fine_payment_cancel_audit on public.association_fine_payments;
create trigger association_fine_payment_cancel_audit after update on public.association_fine_payments for each row execute function public.audit_association_ledger_change();
drop trigger if exists association_investment_cancel_audit on public.association_investment_transactions;
create trigger association_investment_cancel_audit after update on public.association_investment_transactions for each row execute function public.audit_association_ledger_change();

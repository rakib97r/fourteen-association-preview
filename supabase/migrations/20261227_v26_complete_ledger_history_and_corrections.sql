-- v26: complete auditable corrections for fund, investment and fine ledgers
create or replace function public.audit_association_ledger_change()
returns trigger language plpgsql security definer set search_path=public as $$
declare v_old jsonb; v_new jsonb; v_id uuid;
begin
 if tg_op='DELETE' then v_old:=to_jsonb(old);v_id:=old.id;
 elsif tg_op='UPDATE' then v_old:=to_jsonb(old);v_new:=to_jsonb(new);v_id:=new.id;
 else v_new:=to_jsonb(new);v_id:=new.id;
 end if;
 insert into public.association_audit_events(table_name,record_id,action,actor_id,old_data,new_data)
 values(tg_table_name,v_id,tg_op,auth.uid(),v_old,v_new);
 if tg_op='DELETE' then return old; end if;
 return new;
end $$;

drop trigger if exists association_fund_ledger_audit on public.association_fund_transactions;
create trigger association_fund_ledger_audit after insert or update or delete on public.association_fund_transactions
for each row execute function public.audit_association_ledger_change();
drop trigger if exists association_investment_ledger_audit on public.association_investment_transactions;
create trigger association_investment_ledger_audit after insert or update or delete on public.association_investment_transactions
for each row execute function public.audit_association_ledger_change();
drop trigger if exists association_fine_ledger_audit on public.association_fines;
create trigger association_fine_ledger_audit after insert or update or delete on public.association_fines
for each row execute function public.audit_association_ledger_change();
drop trigger if exists association_fine_payment_ledger_audit on public.association_fine_payments;
create trigger association_fine_payment_ledger_audit after insert or update or delete on public.association_fine_payments
for each row execute function public.audit_association_ledger_change();
drop trigger if exists association_investment_register_audit on public.association_investments;
create trigger association_investment_register_audit after update on public.association_investments
for each row execute function public.audit_association_ledger_change();
drop trigger if exists association_payment_insert_audit on public.association_payments;
create trigger association_payment_insert_audit after insert on public.association_payments
for each row execute function public.audit_association_ledger_change();

create or replace function public.update_association_fund_transaction(
 p_id uuid,p_date date,p_direction text,p_category text,p_description text,p_amount numeric,
 p_method text,p_reference text default '',p_notes text default ''
) returns uuid language plpgsql security definer set search_path=public as $$
begin
 if not public.is_association_treasurer() then raise exception 'শুধু কোষাধ্যক্ষ আয়-ব্যয়ের লেনদেন সংশোধন করতে পারবেন'; end if;
 if p_date is null or p_direction not in ('income','expense') or nullif(trim(p_category),'') is null
   or nullif(trim(p_description),'') is null or p_amount is null or p_amount<=0
   or p_method not in ('বিকাশ','নগদ','ব্যাংক') then raise exception 'লেনদেনের তথ্য সঠিক নয়'; end if;
 update public.association_fund_transactions set transaction_date=p_date,direction=p_direction,
  category=trim(p_category),description=trim(p_description),amount=p_amount,payment_method=p_method,
  reference=coalesce(p_reference,''),notes=coalesce(p_notes,'')
 where id=p_id and reversed_at is null;
 if not found then raise exception 'লেনদেন পাওয়া যায়নি অথবা ইতিমধ্যে বাতিল হয়েছে'; end if;
 return p_id;
end $$;
revoke all on function public.update_association_fund_transaction(uuid,date,text,text,text,numeric,text,text,text) from public,anon;
grant execute on function public.update_association_fund_transaction(uuid,date,text,text,text,numeric,text,text,text) to authenticated;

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
revoke all on function public.update_association_investment_transaction(uuid,uuid,text,date,numeric,text,text,text,numeric) from public,anon;
grant execute on function public.update_association_investment_transaction(uuid,uuid,text,date,numeric,text,text,text,numeric) to authenticated;

create or replace function public.rebuild_association_fine_allocations(p_member_ids uuid[])
returns void language plpgsql security definer set search_path=public as $$
declare v_member uuid;v_payment record;v_fine record;v_left numeric(14,2);v_paid numeric(14,2);v_apply numeric(14,2);
begin
 for v_member in select distinct member_uuid from unnest(p_member_ids) as u(member_uuid) where member_uuid is not null loop
  delete from public.association_fine_allocations a using public.association_fine_payments p
   where a.fine_payment_id=p.id and p.member_id=v_member;
  for v_payment in select id,amount from public.association_fine_payments where member_id=v_member order by paid_on,created_at,id loop
   v_left:=v_payment.amount;
   for v_fine in select id,amount from public.association_fines where member_id=v_member order by fine_month,created_at,id loop
    exit when v_left<=0;
    select coalesce(sum(a.amount),0) into v_paid from public.association_fine_allocations a where a.fine_id=v_fine.id;
    v_apply:=least(v_left,greatest(v_fine.amount-v_paid,0));
    if v_apply>0 then insert into public.association_fine_allocations(fine_payment_id,fine_id,amount) values(v_payment.id,v_fine.id,v_apply);v_left:=v_left-v_apply;end if;
   end loop;
  end loop;
 end loop;
end $$;
revoke all on function public.rebuild_association_fine_allocations(uuid[]) from public,anon;

create or replace function public.update_association_fine_payment(
 p_id uuid,p_member_id uuid,p_amount numeric,p_paid_on date,p_method text,p_reference text default '',p_notes text default ''
) returns uuid language plpgsql security definer set search_path=public as $$
declare v_old public.association_fine_payments%rowtype;
begin
 if not public.is_association_treasurer() then raise exception 'শুধু কোষাধ্যক্ষ জরিমানার জমা সংশোধন করতে পারবেন'; end if;
 if p_amount is null or p_amount<=0 or p_paid_on is null or p_method not in ('বিকাশ','নগদ','ব্যাংক') then raise exception 'জরিমানার জমার তথ্য সঠিক নয়'; end if;
 select * into v_old from public.association_fine_payments where id=p_id for update;
 if not found then raise exception 'জরিমানার জমা পাওয়া যায়নি'; end if;
 perform 1 from public.members where id in (v_old.member_id,p_member_id) order by id for update;
 if not exists(select 1 from public.members where id=p_member_id) then raise exception 'সদস্য পাওয়া যায়নি'; end if;
 update public.association_fine_payments set member_id=p_member_id,amount=p_amount,paid_on=p_paid_on,payment_method=p_method,
  reference=coalesce(p_reference,''),notes=coalesce(p_notes,'') where id=p_id;
 perform public.rebuild_association_fine_allocations(array[v_old.member_id,p_member_id]);
 return p_id;
end $$;
revoke all on function public.update_association_fine_payment(uuid,uuid,numeric,date,text,text,text) from public,anon;
grant execute on function public.update_association_fine_payment(uuid,uuid,numeric,date,text,text,text) to authenticated;

create or replace function public.update_association_fine(
 p_id uuid,p_member_id uuid,p_fine_month date,p_amount numeric,p_reason text default ''
) returns uuid language plpgsql security definer set search_path=public as $$
declare v_old public.association_fines%rowtype;
begin
 if not public.is_association_treasurer() then raise exception 'শুধু কোষাধ্যক্ষ জরিমানা সংশোধন করতে পারবেন'; end if;
 if p_fine_month is null or extract(day from p_fine_month)<>1 or p_amount is null or p_amount<=0 then raise exception 'জরিমানার তথ্য সঠিক নয়'; end if;
 select * into v_old from public.association_fines where id=p_id for update;
 if not found then raise exception 'জরিমানার রেকর্ড পাওয়া যায়নি'; end if;
 perform 1 from public.members where id in (v_old.member_id,p_member_id) order by id for update;
 if not exists(select 1 from public.members where id=p_member_id) then raise exception 'সদস্য পাওয়া যায়নি'; end if;
 update public.association_fines set member_id=p_member_id,fine_month=p_fine_month,amount=p_amount,reason=coalesce(p_reason,'')
 where id=p_id;
 perform public.rebuild_association_fine_allocations(array[v_old.member_id,p_member_id]);
 return p_id;
end $$;
revoke all on function public.update_association_fine(uuid,uuid,date,numeric,text) from public,anon;
grant execute on function public.update_association_fine(uuid,uuid,date,numeric,text) to authenticated;

-- v9: automatically accumulate realized investment profit and capture its distributable share at receipt time.
-- Existing realized profit is reconciled without reducing any previously configured distributable amount.

alter table public.association_investment_transactions
  add column if not exists distributable_profit_amount numeric(14,2) not null default 0
  check (distributable_profit_amount >= 0 and distributable_profit_amount <= amount);

update public.association_profit_controls c
set total_earned_profit = greatest(
      coalesce(c.total_earned_profit,0),
      coalesce((select sum(t.amount) from public.association_investment_transactions t where t.transaction_type='profit'),0)
    ),
    distributable_profit = least(
      coalesce(c.distributable_profit,0),
      greatest(coalesce(c.total_earned_profit,0),
        coalesce((select sum(t.amount) from public.association_investment_transactions t where t.transaction_type='profit'),0))
    )
where c.control_key='current';

drop function if exists public.record_association_investment_transaction(uuid,text,date,numeric,text,text,text);

create function public.record_association_investment_transaction(
 p_investment_id uuid,
 p_type text,
 p_date date,
 p_amount numeric,
 p_method text default 'নগদ',
 p_reference text default '',
 p_notes text default '',
 p_distributable_profit numeric default 0
) returns uuid
language plpgsql security definer set search_path=public
as $$
declare
 v_id uuid;
 v_current numeric(14,2);
 v_cash numeric(14,2);
 v_member numeric(14,2);
 v_fund_income numeric(14,2);
 v_fund_expense numeric(14,2);
 v_old_controls jsonb;
 v_new_controls jsonb;
begin
 if auth.uid() is null or not exists(
   select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer'
 ) then raise exception 'অনুমতি নেই'; end if;

 if p_date is null or p_amount is null or p_amount<=0
    or p_type not in ('invest','principal_return','profit','loss')
    or p_method not in ('বিকাশ','নগদ','ব্যাংক') then
   raise exception 'লেনদেনের তথ্য সঠিক নয়';
 end if;

 if p_type='profit' then
   if p_distributable_profit is null or p_distributable_profit<0 or p_distributable_profit>p_amount then
     raise exception 'শেয়ারযোগ্য লাভ বাস্তব প্রাপ্ত লাভের বেশি হতে পারবে না';
   end if;
 elsif coalesce(p_distributable_profit,0)<>0 then
   raise exception 'শুধু বাস্তব লাভ গ্রহণের সময় শেয়ারযোগ্য লাভ নির্ধারণ করা যাবে';
 end if;

 perform 1 from public.association_investments where id=p_investment_id for update;
 if not found then raise exception 'বিনিয়োগ পাওয়া যায়নি'; end if;

 select coalesce(sum(amount),0) into v_member from public.association_payments;
 select coalesce(sum(case when direction='income' then amount else 0 end),0),
        coalesce(sum(case when direction='expense' then amount else 0 end),0)
 into v_fund_income,v_fund_expense
 from public.association_fund_transactions where reversed_at is null;

 -- Cash includes received profit and returned principal; investment deployment reduces cash.
 select v_member+v_fund_income-v_fund_expense
   -coalesce(sum(case
      when transaction_type='invest' then amount
      when transaction_type='principal_return' then -amount
      when transaction_type='profit' then -amount
      else 0 end),0)
 into v_cash from public.association_investment_transactions;

 select coalesce(sum(case
   when transaction_type='invest' then amount
   when transaction_type in ('principal_return','loss') then -amount
   else 0 end),0)
 into v_current
 from public.association_investment_transactions
 where investment_id=p_investment_id;

 if p_type='invest' and p_amount>v_cash then
   raise exception 'পর্যাপ্ত নগদ তহবিল নেই। বর্তমানে বিনিয়োগযোগ্য নগদ: %',round(v_cash,2);
 end if;
 if p_type in ('principal_return','loss') and p_amount>v_current then
   raise exception 'ফেরত/ক্ষতির পরিমাণ অবশিষ্ট বিনিয়োগ মূলধনের বেশি হতে পারবে না';
 end if;

 insert into public.association_investment_transactions(
   investment_id,transaction_type,transaction_date,amount,distributable_profit_amount,
   payment_method,reference,notes,created_by
 ) values(
   p_investment_id,p_type,p_date,p_amount,
   case when p_type='profit' then coalesce(p_distributable_profit,0) else 0 end,
   p_method,coalesce(p_reference,''),coalesce(p_notes,''),auth.uid()
 ) returning id into v_id;

 if p_type='profit' then
   select to_jsonb(c) into v_old_controls
   from public.association_profit_controls c
   where c.control_key='current' for update;

   update public.association_profit_controls c
   set total_earned_profit=c.total_earned_profit+p_amount,
       distributable_profit=c.distributable_profit+coalesce(p_distributable_profit,0),
       updated_by=auth.uid(),
       updated_at=now()
   where c.control_key='current'
   returning to_jsonb(c) into v_new_controls;

   insert into public.association_profit_control_history(old_values,new_values,reason,actor_id)
   values(v_old_controls,v_new_controls,
     'বিনিয়োগ থেকে বাস্তব লাভ গ্রহণ: '||p_amount||' টাকা; শেয়ারযোগ্য: '||coalesce(p_distributable_profit,0)||' টাকা',
     auth.uid());
 end if;

 return v_id;
end;
$$;

revoke all on function public.record_association_investment_transaction(uuid,text,date,numeric,text,text,text,numeric) from public,anon;
grant execute on function public.record_association_investment_transaction(uuid,text,date,numeric,text,text,text,numeric) to authenticated;

comment on column public.association_investment_transactions.distributable_profit_amount
 is 'বাস্তব বিনিয়োগ লাভের যে অংশ গ্রহণের সময় সদস্যদের মধ্যে লভ্যাংশ হিসেবে বণ্টনের জন্য নির্ধারিত হয়েছে।';

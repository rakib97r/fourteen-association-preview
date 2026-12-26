-- v12: enforce the 90% distributable investment-profit rule in the database and add atomic investment completion.

create or replace function public.record_association_investment_transaction(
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
 v_distributable numeric(14,2) := 0;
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
   v_distributable := round(p_amount*0.90,2);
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
   v_distributable,
   p_method,coalesce(p_reference,''),coalesce(p_notes,''),auth.uid()
 ) returning id into v_id;

 if p_type='profit' then
   select to_jsonb(c) into v_old_controls
   from public.association_profit_controls c
   where c.control_key='current' for update;

   update public.association_profit_controls c
   set total_earned_profit=c.total_earned_profit+p_amount,
       distributable_profit=c.distributable_profit+v_distributable,
       updated_by=auth.uid(),
       updated_at=now()
   where c.control_key='current'
   returning to_jsonb(c) into v_new_controls;

   insert into public.association_profit_control_history(old_values,new_values,reason,actor_id)
   values(v_old_controls,v_new_controls,
     'বিনিয়োগ থেকে বাস্তব লাভ গ্রহণ: '||p_amount||' টাকা; শেয়ারযোগ্য: '||v_distributable||' টাকা',
     auth.uid());
 end if;

 return v_id;
end;
$$;


revoke all on function public.record_association_investment_transaction(uuid,text,date,numeric,text,text,text,numeric) from public,anon;
grant execute on function public.record_association_investment_transaction(uuid,text,date,numeric,text,text,text,numeric) to authenticated;


create or replace function public.complete_association_investment(
 p_investment_id uuid,
 p_date date,
 p_principal_return numeric,
 p_profit numeric,
 p_method text default 'নগদ',
 p_notes text default ''
) returns uuid
language plpgsql security definer set search_path=public
as $$
declare
 v_remaining numeric(14,2);
 v_status text;
 v_result uuid;
begin
 if auth.uid() is null or not exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer') then
   raise exception 'অনুমতি নেই';
 end if;
 if p_date is null or coalesce(p_principal_return,0)<0 or coalesce(p_profit,0)<0
    or coalesce(p_principal_return,0)+coalesce(p_profit,0)<=0
    or p_method not in ('বিকাশ','নগদ','ব্যাংক') then
   raise exception 'সমাপ্তির তথ্য সঠিক নয়';
 end if;
 select status into v_status from public.association_investments where id=p_investment_id for update;
 if not found then raise exception 'বিনিয়োগ পাওয়া যায়নি'; end if;
 if v_status='closed' then raise exception 'এই বিনিয়োগ ইতিমধ্যে সমাপ্ত'; end if;
 select coalesce(sum(case when transaction_type='invest' then amount when transaction_type in ('principal_return','loss') then -amount else 0 end),0)
 into v_remaining from public.association_investment_transactions where investment_id=p_investment_id;
 if p_principal_return>v_remaining then raise exception 'ফেরত মূলধন অবশিষ্ট মূলধনের বেশি হতে পারবে না'; end if;
 if p_principal_return>0 then
   perform public.record_association_investment_transaction(p_investment_id,'principal_return',p_date,p_principal_return,p_method,'',coalesce(p_notes,'বিনিয়োগ সমাপ্তির সময় মূলধন ফেরত'),0);
 end if;
 if p_profit>0 then
   perform public.record_association_investment_transaction(p_investment_id,'profit',p_date,p_profit,p_method,'',coalesce(p_notes,'বিনিয়োগ সমাপ্তির সময় বাস্তব লাভ গ্রহণ'),round(p_profit*0.90,2));
 end if;
 update public.association_investments set status='closed',updated_at=now() where id=p_investment_id;
 return p_investment_id;
end;
$$;
revoke all on function public.complete_association_investment(uuid,date,numeric,numeric,text,text) from public,anon;
grant execute on function public.complete_association_investment(uuid,date,numeric,numeric,text,text) to authenticated;

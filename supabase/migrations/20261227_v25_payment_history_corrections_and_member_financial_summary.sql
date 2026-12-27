-- v25: auditable payment corrections and member financial summary
create or replace function public.update_association_payment(
 p_payment_id uuid,p_member_id uuid,p_amount numeric,p_payment_method text,p_paid_on date,
 p_reference text default '',p_notes text default ''
) returns jsonb
language plpgsql security definer set search_path=public
as $$
declare
 v_old public.association_payments%rowtype;
 v_new_member_name text;
 v_member_id uuid;
 v_payment record;
 v_due record;
 v_left numeric(14,2);
 v_paid numeric(14,2);
 v_apply numeric(14,2);
 v_advance numeric(14,2);
 v_cutoff date;
 v_month date;
 v_old_json jsonb;
 v_new_json jsonb;
begin
 if not public.is_association_treasurer() then raise exception 'শুধু কোষাধ্যক্ষ লেনদেন সংশোধন করতে পারবেন'; end if;
 if p_amount is null or p_amount<=0 then raise exception 'জমার পরিমাণ শূন্যের বেশি হতে হবে'; end if;
 if p_paid_on is null or p_payment_method not in ('বিকাশ','নগদ','ব্যাংক') then raise exception 'লেনদেনের তথ্য সঠিক নয়'; end if;
 select * into v_old from public.association_payments where id=p_payment_id for update;
 if not found then raise exception 'লেনদেন পাওয়া যায়নি'; end if;
 perform 1 from public.members where id in (v_old.member_id,p_member_id) order by id for update;
 if not exists(select 1 from public.members where id=p_member_id) then raise exception 'নির্বাচিত সদস্য পাওয়া যায়নি'; end if;
 v_old_json:=to_jsonb(v_old)-'created_by';
 update public.association_payments
 set member_id=p_member_id,amount=p_amount,payment_method=p_payment_method,paid_on=p_paid_on,
     reference=coalesce(p_reference,''),notes=coalesce(p_notes,'')
 where id=p_payment_id;
 select full_name into v_new_member_name from public.members where id=p_member_id;
 v_new_json:=jsonb_build_object('id',p_payment_id,'member_id',p_member_id,'member_name',v_new_member_name,
   'amount',p_amount,'payment_method',p_payment_method,'paid_on',p_paid_on,
   'reference',coalesce(p_reference,''),'notes',coalesce(p_notes,''));
 insert into public.association_audit_events(table_name,record_id,action,actor_id,old_data,new_data)
 values('association_payments',p_payment_id,'UPDATE',auth.uid(),v_old_json,v_new_json);

 for v_member_id in
   select distinct member_uuid from unnest(array[v_old.member_id,p_member_id]) as u(member_uuid)
 loop
   select case when current_date >= least(date_trunc('month',current_date)::date+29,
       (date_trunc('month',current_date)::date+interval '1 month - 1 day')::date)
       then date_trunc('month',current_date)::date
       else (date_trunc('month',current_date)::date-interval '1 month')::date end into v_cutoff;
   if v_cutoff>=date '2026-05-01' then
     insert into public.association_monthly_dues(member_id,due_month,due_amount)
     select v_member_id,g.month_start,coalesce(m.legacy_current_share_amount,0)
     from generate_series(date '2026-05-01',v_cutoff,interval '1 month') g(month_start)
     join public.members m on m.id=v_member_id
     on conflict(member_id,due_month) do update set due_amount=excluded.due_amount;
   end if;
   delete from public.association_payment_allocations a
   using public.association_payments p
   where a.payment_id=p.id and p.member_id=v_member_id;
   for v_payment in
     select id,amount from public.association_payments
     where member_id=v_member_id order by paid_on,created_at,id
   loop
     v_left:=v_payment.amount;
     for v_due in
       select d.id,d.due_amount from public.association_monthly_dues d
       where d.member_id=v_member_id order by d.due_month for update
     loop
       exit when v_left<=0;
       select coalesce(sum(a.amount),0) into v_paid
       from public.association_payment_allocations a where a.due_id=v_due.id;
       v_apply:=least(v_left,greatest(v_due.due_amount-v_paid,0));
       if v_apply>0 then
         insert into public.association_payment_allocations(payment_id,due_id,amount)
         values(v_payment.id,v_due.id,v_apply);
         v_left:=v_left-v_apply;
       end if;
     end loop;
     update public.association_payments set advance_amount=greatest(v_left,0) where id=v_payment.id;
   end loop;
 end loop;
 select advance_amount into v_advance from public.association_payments where id=p_payment_id;
 return jsonb_build_object('payment_id',p_payment_id,'member_id',p_member_id,
   'member_name',v_new_member_name,'amount',p_amount,'advance',coalesce(v_advance,0));
end;
$$;
revoke all on function public.update_association_payment(uuid,uuid,numeric,text,date,text,text) from public,anon;
grant execute on function public.update_association_payment(uuid,uuid,numeric,text,date,text,text) to authenticated;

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
  'total_deposits',coalesce((select sum(p.amount) from public.association_payments p where p.member_id=m.id),0),
  'dues_paid',coalesce((select sum(a.amount) from public.association_payment_allocations a join public.association_monthly_dues d on d.id=a.due_id where d.member_id=m.id),0),
  'dues_total',coalesce((select sum(d.due_amount) from public.association_monthly_dues d where d.member_id=m.id),0),
  'arrears',greatest(coalesce((select sum(d.due_amount) from public.association_monthly_dues d where d.member_id=m.id),0)-coalesce((select sum(a.amount) from public.association_payment_allocations a join public.association_monthly_dues d on d.id=a.due_id where d.member_id=m.id),0),0),
  'overdue_months',coalesce((select count(*) from public.association_monthly_dues d where d.member_id=m.id and d.due_month<date_trunc('month',current_date)::date and d.due_amount>coalesce((select sum(a.amount) from public.association_payment_allocations a where a.due_id=d.id),0)),0),
  'advance',coalesce((select sum(p.advance_amount) from public.association_payments p where p.member_id=m.id),0),
  'fine_total',coalesce((select sum(f.amount) from public.association_fines f where f.member_id=m.id),0),
  'fine_paid',coalesce((select sum(a.amount) from public.association_fine_allocations a join public.association_fines f on f.id=a.fine_id where f.member_id=m.id),0)
 ) into v_result from public.members m where m.id=p_member_id;
 if v_result is null then raise exception 'সদস্য পাওয়া যায়নি'; end if;
 return v_result;
end;
$$;
revoke all on function public.get_association_member_financial_summary(uuid) from public,anon;
grant execute on function public.get_association_member_financial_summary(uuid) to authenticated;

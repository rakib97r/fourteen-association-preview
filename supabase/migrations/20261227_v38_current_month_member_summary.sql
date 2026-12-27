-- v38: member financial summary counts the current month as overdue from day one.
-- The arrears amount already included the current month, but overdue_months excluded it.
create or replace function public.get_association_member_financial_summary(p_member_id uuid)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare v_result jsonb; v_cutoff date; v_share numeric(14,2);
begin
 if not public.is_association_treasurer() then
  raise exception 'শুধু কোষাধ্যক্ষ সদস্যের পূর্ণ আর্থিক সারাংশ দেখতে পারবেন';
 end if;

 select coalesce(m.legacy_current_share_amount,0)
 into v_share
 from public.members m
 where m.id=p_member_id;

 if not found then raise exception 'সদস্য পাওয়া যায়নি'; end if;

 -- Include the current calendar month from its first day.
 v_cutoff:=date_trunc('month',current_date)::date;

 insert into public.association_monthly_dues(member_id,due_month,due_amount)
 select p_member_id,g.month_start,v_share
 from generate_series(date '2026-05-01',v_cutoff,interval '1 month') g(month_start)
 on conflict(member_id,due_month) do update set due_amount=excluded.due_amount;

 select jsonb_build_object(
  'member_id',m.id,
  'full_name',m.full_name,
  'total_deposits',coalesce((select sum(p.amount) from public.association_payments p where p.member_id=m.id and p.reversed_at is null),0),
  'dues_paid',coalesce((select sum(a.amount) from public.association_payment_allocations a join public.association_monthly_dues d on d.id=a.due_id where d.member_id=m.id),0),
  'dues_total',coalesce((select sum(d.due_amount) from public.association_monthly_dues d where d.member_id=m.id),0),
  'arrears',greatest(
    coalesce((select sum(d.due_amount) from public.association_monthly_dues d where d.member_id=m.id),0)
    -coalesce((select sum(a.amount) from public.association_payment_allocations a join public.association_monthly_dues d on d.id=a.due_id where d.member_id=m.id),0),0),
  -- Count every unpaid/partially-paid month through the current month, including this month.
  'overdue_months',coalesce((
    select count(*)
    from public.association_monthly_dues d
    where d.member_id=m.id
      and d.due_month<=date_trunc('month',current_date)::date
      and d.due_amount>coalesce((
        select sum(a.amount)
        from public.association_payment_allocations a
        where a.due_id=d.id
      ),0)
  ),0),
  'advance',coalesce((select sum(p.advance_amount) from public.association_payments p where p.member_id=m.id and p.reversed_at is null),0),
  'fine_total',coalesce((select sum(f.amount) from public.association_fines f where f.member_id=m.id),0),
  'fine_paid',coalesce((select sum(a.amount) from public.association_fine_allocations a join public.association_fines f on f.id=a.fine_id where f.member_id=m.id),0)
 ) into v_result
 from public.members m
 where m.id=p_member_id;

 if v_result is null then raise exception 'সদস্য পাওয়া যায়নি'; end if;
 return v_result;
end;
$$;

revoke all on function public.get_association_member_financial_summary(uuid) from public,anon;
grant execute on function public.get_association_member_financial_summary(uuid) to authenticated;

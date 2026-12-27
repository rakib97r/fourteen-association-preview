-- v39: safely cast legacy share amount before numeric COALESCE in member account.
-- Also count the current calendar month from day one, consistently with the agreed dues rule.
create or replace function public.get_association_member_account(p_member_id uuid)
returns jsonb
language plpgsql security definer set search_path=public
as $$
declare
  v_result jsonb;
  v_share numeric(14,2);
  v_cutoff date;
begin
  if not exists(
    select 1 from public.user_profiles p
    where p.id=auth.uid() and lower(p.role)='treasurer'
  ) then
    raise exception 'অনুমতি নেই';
  end if;

  select coalesce(nullif(trim(m.legacy_current_share_amount::text), '')::numeric, 0)
    into v_share
  from public.members m
  where m.id=p_member_id;

  if not found then raise exception 'সদস্য পাওয়া যায়নি'; end if;

  -- The current month is due from its first day.
  v_cutoff := date_trunc('month', current_date)::date;

  insert into public.association_monthly_dues(member_id,due_month,due_amount)
  select p_member_id, months.month_start, v_share
  from generate_series(date '2026-05-01', v_cutoff, interval '1 month')
       as months(month_start)
  on conflict(member_id,due_month)
  do update set due_amount=excluded.due_amount;

  select jsonb_build_object(
    'member_id',m.id,
    'full_name',m.full_name,
    'member_no',coalesce(m.member_id,m.legacy_id),
    'share_amount',v_share,
    'dues_total',coalesce((
      select sum(d.due_amount) from public.association_monthly_dues d
      where d.member_id=m.id
    ),0),
    'dues_paid',coalesce((
      select sum(a.amount)
      from public.association_payment_allocations a
      join public.association_monthly_dues d on d.id=a.due_id
      where d.member_id=m.id
    ),0),
    'advance_total',coalesce((
      select sum(p.advance_amount)
      from public.association_payments p
      where p.member_id=m.id and p.reversed_at is null
    ),0),
    'payments',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',p.id,'amount',p.amount,'paid_on',p.paid_on,
        'method',p.payment_method,'reference',p.reference,
        'advance',p.advance_amount
      ) order by p.paid_on desc,p.created_at desc)
      from public.association_payments p
      where p.member_id=m.id and p.reversed_at is null
    ),'[]'::jsonb)
  ) into v_result
  from public.members m
  where m.id=p_member_id;

  if v_result is null then raise exception 'সদস্য পাওয়া যায়নি'; end if;
  return v_result;
end;
$$;

revoke all on function public.get_association_member_account(uuid) from public,anon;
grant execute on function public.get_association_member_account(uuid) to authenticated;

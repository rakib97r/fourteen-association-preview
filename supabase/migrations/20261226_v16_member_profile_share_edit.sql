-- Update a member's current share value and recalculate monthly dues from May 2026.
create or replace function public.update_member_share_and_recalculate_dues(
  p_member_id uuid,
  p_new_share_amount numeric
)
returns void
language plpgsql
security definer
set search_path=public
as $$
declare
  v_is_treasurer boolean;
  v_cutoff date;
begin
  if auth.uid() is null then
    raise exception 'লগইন প্রয়োজন';
  end if;

  select exists(
    select 1 from public.user_profiles p
    where p.id=auth.uid() and lower(p.role)='treasurer'
  ) into v_is_treasurer;

  if not v_is_treasurer then
    raise exception 'শেয়ার পরিবর্তনের অনুমতি নেই';
  end if;

  if p_member_id is null or p_new_share_amount is null or p_new_share_amount < 0 then
    raise exception 'সঠিক সদস্য ও শেয়ার মূল্য দিতে হবে';
  end if;

  update public.members
  set legacy_current_share_amount=p_new_share_amount
  where id=p_member_id;

  if not found then
    raise exception 'সদস্য পাওয়া যায়নি';
  end if;

  v_cutoff := date_trunc('month',current_date)::date;

  insert into public.association_monthly_dues(member_id,due_month,due_amount)
  select p_member_id,months.month_start,p_new_share_amount
  from generate_series(date '2026-05-01',v_cutoff,interval '1 month') as months(month_start)
  on conflict(member_id,due_month)
  do update set due_amount=excluded.due_amount;
end;
$$;

revoke all on function public.update_member_share_and_recalculate_dues(uuid,numeric) from public;
grant execute on function public.update_member_share_and_recalculate_dues(uuid,numeric) to authenticated;

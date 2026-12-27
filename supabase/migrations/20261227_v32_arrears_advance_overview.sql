-- v32: one secure aggregate RPC for outstanding dues and member advances.
-- Read-only officers may inspect the organization-wide lists; ordinary members may not.
create or replace function public.get_association_arrears_overview()
returns jsonb
language plpgsql
security definer
set search_path=public
as $$
declare v_result jsonb;
begin
 if not public.is_association_treasurer() and not public.is_association_readonly_officer() then
  raise exception 'এই হিসাব দেখার অনুমতি নেই';
 end if;

 with paid_by_due as (
  select a.due_id,sum(a.amount) paid
  from public.association_payment_allocations a
  group by a.due_id
 ), dues_by_member as (
  select d.member_id,
   count(*) filter(where greatest(d.due_amount-coalesce(p.paid,0),0)>0) outstanding_months,
   sum(greatest(d.due_amount-coalesce(p.paid,0),0)) outstanding_amount,
   coalesce(jsonb_agg(to_char(d.due_month,'YYYY-MM') order by d.due_month)
    filter(where greatest(d.due_amount-coalesce(p.paid,0),0)>0),'[]'::jsonb) month_labels
  from public.association_monthly_dues d
  left join paid_by_due p on p.due_id=d.id
  group by d.member_id
 ), advances_by_member as (
  select p.member_id,sum(coalesce(p.advance_amount,0)) advance_amount
  from public.association_payments p
  group by p.member_id
 )
 select jsonb_build_object('members',coalesce(jsonb_agg(jsonb_build_object(
  'id',m.id,'full_name',m.full_name,'member_id',coalesce(m.member_id,m.legacy_id),
  'outstanding_months',coalesce(d.outstanding_months,0),
  'outstanding_amount',coalesce(d.outstanding_amount,0),
  'month_labels',coalesce(d.month_labels,'[]'::jsonb),
  'advance_amount',coalesce(a.advance_amount,0)
 ) order by m.member_id nulls last,m.full_name),'[]'::jsonb))
 into v_result
 from public.members m
 left join dues_by_member d on d.member_id=m.id
 left join advances_by_member a on a.member_id=m.id
 where coalesce(d.outstanding_amount,0)>0 or coalesce(a.advance_amount,0)>0;

 return coalesce(v_result,jsonb_build_object('members','[]'::jsonb));
end;
$$;
revoke all on function public.get_association_arrears_overview() from public,anon;
grant execute on function public.get_association_arrears_overview() to authenticated;

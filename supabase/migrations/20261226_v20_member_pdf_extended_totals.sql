-- FOURTEEN ASSOCIATION: enrich official member PDF totals.
-- Keeps the existing secure member/Treasurer authorization and adds active member count.
create or replace function public.get_member_profile_pdf_totals(p_member_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path=public
as $$
declare
  v_member_id uuid;
  v_is_treasurer boolean;
  v_email text;
  v_result jsonb;
begin
  if auth.uid() is null then raise exception 'লগইন প্রয়োজন'; end if;

  select exists(
    select 1 from public.user_profiles p
    where p.id=auth.uid() and lower(p.role)='treasurer'
  ) into v_is_treasurer;

  if v_is_treasurer then
    if p_member_id is null then raise exception 'সদস্য নির্বাচন করতে হবে'; end if;
    v_member_id:=p_member_id;
  else
    if p_member_id is not null then raise exception 'অন্য সদস্যের তথ্য দেখার অনুমতি নেই'; end if;
    v_email:=public.current_user_verified_email();
    if v_email is null or v_email='' then raise exception 'যাচাইকৃত ইমেইল পাওয়া যায়নি'; end if;
    select m.id into v_member_id
    from public.members m
    where lower(coalesce(m.legacy_payload #>> '{profile,email}',''))=lower(v_email)
      and coalesce(m.legacy_active,true)=true
    limit 1;
    if v_member_id is null then raise exception 'সক্রিয় সদস্য প্রোফাইল পাওয়া যায়নি'; end if;
  end if;

  if not exists(select 1 from public.members where id=v_member_id) then
    raise exception 'সদস্য পাওয়া যায়নি';
  end if;

  select jsonb_build_object(
    'total_share_value',coalesce((
      select sum(coalesce(m.legacy_current_share_amount,0))
      from public.members m where coalesce(m.legacy_active,true)=true
    ),0),
    'total_active_members',(
      select count(*) from public.members m where coalesce(m.legacy_active,true)=true
    ),
    'member_total_deposits',coalesce((
      select sum(p.amount) from public.association_payments p
      where p.member_id=v_member_id and p.paid_on<=current_date
    ),0),
    'as_of_date',current_date
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.get_member_profile_pdf_totals(uuid) from public;
grant execute on function public.get_member_profile_pdf_totals(uuid) to authenticated;

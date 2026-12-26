-- Fine assessment must only be applied to a matured, unpaid monthly due.
create or replace function public.assess_association_fine(p_member_id uuid,p_fine_month date)
returns uuid language plpgsql security definer set search_path=public as $$
declare
 v_share numeric(14,2); v_paused boolean; v_id uuid; v_due_id uuid;
 v_due numeric(14,2); v_paid numeric(14,2); v_month date;
begin
 if not exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer') then raise exception 'অনুমতি নেই'; end if;
 if p_fine_month is null or extract(day from p_fine_month)<>1 then raise exception 'জরিমানার মাসের প্রথম তারিখ দিতে হবে'; end if;
 if p_fine_month>=date_trunc('month',current_date)::date then raise exception 'বর্তমান বা ভবিষ্যৎ মাসের জরিমানা ধার্য করা যাবে না'; end if;
 select coalesce(legacy_current_share_amount,0),coalesce(fine_paused,false) into v_share,v_paused
 from public.members where id=p_member_id for update;
 if not found then raise exception 'সদস্য পাওয়া যায়নি'; end if;
 if v_paused then raise exception 'এই সদস্যের জরিমানা সাময়িক বন্ধ আছে'; end if;
 if v_share<=0 then raise exception 'সদস্যের শেয়ার মূল্য নেই'; end if;
 insert into public.association_monthly_dues(member_id,due_month,due_amount)
 values(p_member_id,p_fine_month,v_share)
 on conflict(member_id,due_month) do update set due_amount=excluded.due_amount
 returning id,due_amount into v_due_id,v_due;
 select coalesce(sum(a.amount),0) into v_paid
 from public.association_payment_allocations a where a.due_id=v_due_id;
 if v_paid>=v_due then raise exception 'এই মাসের চাঁদা সম্পূর্ণ পরিশোধিত; জরিমানা ধার্য করা যাবে না'; end if;
 insert into public.association_fines(member_id,fine_month,amount,reason,created_by)
 values(p_member_id,p_fine_month,round(v_share*0.05,2),'মাসিক চাঁদা বিলম্ব ফি (৫%)',auth.uid())
 on conflict(member_id,fine_month) do nothing returning id into v_id;
 if v_id is null then select id into v_id from public.association_fines where member_id=p_member_id and fine_month=p_fine_month; end if;
 return v_id;
end $$;
grant execute on function public.assess_association_fine(uuid,date) to authenticated;

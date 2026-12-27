-- v30: auditable cancellation of fund income/expense transactions.
-- This is a soft cancellation: the original row remains and is excluded from active fund totals.
create or replace function public.reverse_association_fund_transaction(
 p_id uuid,p_reason text
) returns uuid
language plpgsql security definer set search_path=public as $$
declare v_old public.association_fund_transactions%rowtype;
begin
 if not public.is_association_treasurer() then
  raise exception 'শুধু কোষাধ্যক্ষ আর্থিক লেনদেন বাতিল করতে পারবেন';
 end if;
 if p_id is null or coalesce(length(trim(p_reason)),0)<5 then
  raise exception 'বাতিলের কারণ কমপক্ষে ৫ অক্ষরে লিখতে হবে';
 end if;
 select * into v_old from public.association_fund_transactions where id=p_id for update;
 if not found then raise exception 'লেনদেন পাওয়া যায়নি'; end if;
 if v_old.reversed_at is not null then raise exception 'লেনদেনটি ইতিমধ্যে বাতিল করা হয়েছে'; end if;
 update public.association_fund_transactions
 set reversed_at=now(),reversal_note=trim(p_reason)
 where id=p_id and reversed_at is null;
 if not found then raise exception 'লেনদেন বাতিল করা যায়নি; আবার তালিকা হালনাগাদ করো'; end if;
 return p_id;
end;
$$;
revoke all on function public.reverse_association_fund_transaction(uuid,text) from public,anon;
grant execute on function public.reverse_association_fund_transaction(uuid,text) to authenticated;

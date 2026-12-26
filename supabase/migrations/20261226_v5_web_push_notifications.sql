-- FOURTEEN ASSOCIATION: free Web Push notification subscriptions
create table if not exists public.association_push_subscriptions (
 id uuid primary key default gen_random_uuid(),
 member_id uuid not null references public.members(id) on delete cascade,
 subscription jsonb not null,
 endpoint text not null unique,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists association_push_subscriptions_member_idx on public.association_push_subscriptions(member_id);
alter table public.association_push_subscriptions enable row level security;
revoke all on public.association_push_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.association_push_subscriptions to authenticated;

create or replace function public.save_my_push_subscription(p_subscription jsonb)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_member uuid; v_id uuid; v_endpoint text;
begin
 if auth.uid() is null then raise exception 'লগইন প্রয়োজন'; end if;
 v_member := public.current_fourteen_member_id();
 if v_member is null then raise exception 'এই অ্যাকাউন্টের সঙ্গে কোনো সদস্য প্রোফাইল যুক্ত নেই'; end if;
 v_endpoint := p_subscription->>'endpoint';
 if nullif(v_endpoint,'') is null or nullif(p_subscription #>> '{keys,p256dh}','') is null
    or nullif(p_subscription #>> '{keys,auth}','') is null then raise exception 'নোটিফিকেশন সাবস্ক্রিপশন সঠিক নয়'; end if;
 insert into public.association_push_subscriptions(member_id,subscription,endpoint)
 values(v_member,p_subscription,v_endpoint)
 on conflict(endpoint) do update set member_id=excluded.member_id,subscription=excluded.subscription,updated_at=now()
 returning id into v_id;
 return v_id;
end $$;
revoke all on function public.save_my_push_subscription(jsonb) from public, anon;
grant execute on function public.save_my_push_subscription(jsonb) to authenticated;

create or replace function public.remove_my_push_subscription(p_endpoint text)
returns boolean language plpgsql security definer set search_path=public as $$
declare v_member uuid;
begin
 if auth.uid() is null then raise exception 'লগইন প্রয়োজন'; end if;
 v_member := public.current_fourteen_member_id();
 if v_member is null then return false; end if;
 delete from public.association_push_subscriptions where endpoint=p_endpoint and member_id=v_member;
 return found;
end $$;
revoke all on function public.remove_my_push_subscription(text) from public, anon;
grant execute on function public.remove_my_push_subscription(text) to authenticated;

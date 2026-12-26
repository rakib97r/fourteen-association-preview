-- FOURTEEN ASSOCIATION v7: Treasurer-controlled profit/capital distribution
-- Members can read their own entitlement only through a SECURITY DEFINER RPC.
-- Investment register is exposed to members through the same read-only RPC.

create table if not exists public.association_profit_controls (
  control_key text primary key default 'current' check (control_key='current'),
  total_earned_profit numeric(14,2) not null default 0 check (total_earned_profit>=0),
  distributable_profit numeric(14,2) not null default 0 check (distributable_profit>=0 and distributable_profit<=total_earned_profit),
  distributable_capital numeric(14,2) not null default 0 check (distributable_capital>=0),
  effective_date date not null default current_date,
  notes text not null default '',
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);

insert into public.association_profit_controls(control_key)
values('current') on conflict(control_key) do nothing;

create table if not exists public.association_profit_control_history (
  id bigint generated always as identity primary key,
  old_values jsonb,
  new_values jsonb not null,
  reason text not null default '',
  actor_id uuid references auth.users(id),
  occurred_at timestamptz not null default now()
);

alter table public.association_profit_controls enable row level security;
alter table public.association_profit_control_history enable row level security;
revoke all on public.association_profit_controls, public.association_profit_control_history from anon, authenticated;
grant select on public.association_profit_controls, public.association_profit_control_history to authenticated;

drop policy if exists association_profit_controls_treasurer_read on public.association_profit_controls;
create policy association_profit_controls_treasurer_read
on public.association_profit_controls for select to authenticated
using (exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer'));

drop policy if exists association_profit_history_treasurer_read on public.association_profit_control_history;
create policy association_profit_history_treasurer_read
on public.association_profit_control_history for select to authenticated
using (exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer'));

create or replace function public.set_association_profit_controls(
  p_total_earned_profit numeric,
  p_distributable_profit numeric,
  p_distributable_capital numeric,
  p_effective_date date default current_date,
  p_notes text default ''
) returns jsonb
language plpgsql security definer set search_path=public
as $$
declare v_old jsonb; v_new jsonb;
begin
  if auth.uid() is null or not exists(
    select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer'
  ) then raise exception 'শুধু Treasurer মুনাফা ও বণ্টনযোগ্য মূলধন নির্ধারণ করতে পারবেন'; end if;
  if p_total_earned_profit is null or p_total_earned_profit<0
     or p_distributable_profit is null or p_distributable_profit<0
     or p_distributable_profit>p_total_earned_profit
     or p_distributable_capital is null or p_distributable_capital<0
     or p_effective_date is null then
    raise exception 'মুনাফা/মূলধনের পরিমাণ বা কার্যকর তারিখ সঠিক নয়';
  end if;

  select to_jsonb(c) into v_old from public.association_profit_controls c
  where c.control_key='current' for update;

  update public.association_profit_controls
  set total_earned_profit=p_total_earned_profit,
      distributable_profit=p_distributable_profit,
      distributable_capital=p_distributable_capital,
      effective_date=p_effective_date,
      notes=coalesce(p_notes,''),
      updated_by=auth.uid(),
      updated_at=now()
  where control_key='current'
  returning to_jsonb(association_profit_controls.*) into v_new;

  insert into public.association_profit_control_history(old_values,new_values,reason,actor_id)
  values(v_old,v_new,coalesce(p_notes,''),auth.uid());

  return v_new;
end;
$$;

revoke all on function public.set_association_profit_controls(numeric,numeric,numeric,date,text) from public, anon;
grant execute on function public.set_association_profit_controls(numeric,numeric,numeric,date,text) to authenticated;

create or replace function public.get_member_investment_entitlement()
returns jsonb
language plpgsql stable security definer set search_path=public
as $$
declare
  v_member_id uuid;
  v_member_share numeric(14,2);
  v_total_share numeric(14,2);
  v_controls public.association_profit_controls%rowtype;
  v_result jsonb;
begin
  if auth.uid() is null then raise exception 'লগইন প্রয়োজন'; end if;
  v_member_id := public.current_fourteen_member_id();
  if v_member_id is null then raise exception 'এই অ্যাকাউন্টের সঙ্গে সক্রিয় সদস্য প্রোফাইল যুক্ত নেই'; end if;

  select coalesce(m.legacy_current_share_amount,0)
  into v_member_share
  from public.members m
  where m.id=v_member_id and coalesce(m.legacy_active,true)=true;
  if not found then raise exception 'সক্রিয় সদস্যের শেয়ার তথ্য পাওয়া যায়নি'; end if;

  select coalesce(sum(coalesce(m.legacy_current_share_amount,0)),0)
  into v_total_share
  from public.members m
  where coalesce(m.legacy_active,true)=true and coalesce(m.status,'active')='active';

  select * into v_controls from public.association_profit_controls where control_key='current';
  if not found then
    v_controls.total_earned_profit:=0;
    v_controls.distributable_profit:=0;
    v_controls.distributable_capital:=0;
    v_controls.effective_date:=current_date;
  end if;

  select jsonb_build_object(
    'as_of',current_date,
    'effective_date',v_controls.effective_date,
    'organization',jsonb_build_object(
      'total_earned_profit',v_controls.total_earned_profit,
      'distributable_profit',v_controls.distributable_profit,
      'retained_profit',v_controls.total_earned_profit-v_controls.distributable_profit,
      'distributable_capital',v_controls.distributable_capital,
      'total_eligible_share_value',v_total_share,
      'invested_asset',coalesce((select sum(case when t.transaction_type='invest' then t.amount when t.transaction_type in ('principal_return','loss') then -t.amount else 0 end) from public.association_investment_transactions t),0)
    ),
    'member',jsonb_build_object(
      'member_id',m.id,
      'full_name',m.full_name,
      'member_no',coalesce(m.member_id,m.legacy_id::text),
      'share_value',v_member_share,
      'share_ratio',case when v_total_share>0 then v_member_share/v_total_share else 0 end,
      'capital_entitlement',case when v_total_share>0 then round(v_controls.distributable_capital*v_member_share/v_total_share,2) else 0 end,
      'profit_entitlement',case when v_total_share>0 then round(v_controls.distributable_profit*v_member_share/v_total_share,2) else 0 end,
      'estimated_total_entitlement',case when v_total_share>0 then round((v_controls.distributable_capital+v_controls.distributable_profit)*v_member_share/v_total_share,2) else 0 end
    ),
    'investments',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',i.id,'title',i.title,'institution',i.institution,'investment_type',i.investment_type,
        'invested_on',i.invested_on,'maturity_on',i.maturity_on,'principal',i.principal,
        'expected_return',i.expected_return,'status',i.status,
        'current_principal',coalesce((select sum(case when t.transaction_type='invest' then t.amount when t.transaction_type in ('principal_return','loss') then -t.amount else 0 end) from public.association_investment_transactions t where t.investment_id=i.id),0),
        'realized_profit',coalesce((select sum(t.amount) from public.association_investment_transactions t where t.investment_id=i.id and t.transaction_type='profit'),0),
        'transactions',coalesce((select jsonb_agg(jsonb_build_object('type',t.transaction_type,'date',t.transaction_date,'amount',t.amount) order by t.transaction_date desc,t.created_at desc) from public.association_investment_transactions t where t.investment_id=i.id),'[]'::jsonb)
      ) order by i.invested_on desc)
      from public.association_investments i
    ),'[]'::jsonb)
  ) into v_result
  from public.members m where m.id=v_member_id;

  return v_result;
end;
$$;

revoke all on function public.get_member_investment_entitlement() from public, anon;
grant execute on function public.get_member_investment_entitlement() to authenticated;

comment on table public.association_profit_controls is 'Treasurer-controlled organization total earned profit, distributable profit and distributable capital.';
comment on table public.association_profit_control_history is 'Append-only history of Treasurer profit and capital distribution controls.';

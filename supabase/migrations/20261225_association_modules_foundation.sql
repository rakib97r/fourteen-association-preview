-- FOURTEEN ASSOCIATION: shared module records and audit foundation
-- Additive migration. Does not modify legacy payments, members or Treasurer data.

create or replace function public.current_fourteen_member_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.id
  from public.members m
  join auth.users u on u.id = auth.uid()
  where u.email_confirmed_at is not null
    and lower(coalesce(m.legacy_payload #>> '{profile,email}', '')) = lower(u.email)
  limit 1;
$$;

grant execute on function public.current_fourteen_member_id() to authenticated;

create table if not exists public.association_records (
  id uuid primary key default gen_random_uuid(),
  module_key text not null,
  title text not null default '',
  member_id uuid references public.members(id) on delete restrict,
  record_date date,
  amount numeric(14,2),
  status text not null default 'active',
  data jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint association_records_module_key_check
    check (module_key ~ '^[a-z0-9_]{2,64}$')
);

create index if not exists association_records_module_date_idx
  on public.association_records(module_key, record_date desc);
create index if not exists association_records_member_module_idx
  on public.association_records(member_id, module_key);
create index if not exists association_records_created_at_idx
  on public.association_records(created_at desc);

create table if not exists public.association_audit_events (
  id bigint generated always as identity primary key,
  table_name text not null,
  record_id uuid,
  action text not null,
  actor_id uuid,
  occurred_at timestamptz not null default now(),
  old_data jsonb,
  new_data jsonb
);

create index if not exists association_audit_events_occurred_idx
  on public.association_audit_events(occurred_at desc);

alter table public.association_records enable row level security;
alter table public.association_audit_events enable row level security;

grant select, insert, update, delete on public.association_records to authenticated;
grant select on public.association_audit_events to authenticated;

drop policy if exists association_records_treasurer_all on public.association_records;
create policy association_records_treasurer_all
on public.association_records
for all to authenticated
using (
  exists (
    select 1 from public.user_profiles p
    where p.id = auth.uid() and lower(p.role) = 'treasurer'
  )
)
with check (
  exists (
    select 1 from public.user_profiles p
    where p.id = auth.uid() and lower(p.role) = 'treasurer'
  )
);

drop policy if exists association_records_member_read_own on public.association_records;
create policy association_records_member_read_own
on public.association_records
for select to authenticated
using (
  member_id = public.current_fourteen_member_id()
  or (module_key = 'member_notifications' and member_id is null)
);

drop policy if exists association_records_member_create_requests on public.association_records;
create policy association_records_member_create_requests
on public.association_records
for insert to authenticated
with check (
  member_id = public.current_fourteen_member_id()
  and module_key in ('profile_requests','nominee_requests','account_queries')
  and created_by = auth.uid()
);

drop policy if exists association_audit_treasurer_read on public.association_audit_events;
create policy association_audit_treasurer_read
on public.association_audit_events
for select to authenticated
using (
  exists (
    select 1 from public.user_profiles p
    where p.id = auth.uid() and lower(p.role) = 'treasurer'
  )
);

create or replace function public.set_association_record_metadata()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := coalesce(new.created_by, auth.uid());
    new.updated_by := auth.uid();
    new.updated_at := now();
    if not exists (
      select 1 from public.user_profiles p
      where p.id = auth.uid() and lower(p.role) = 'treasurer'
    ) then
      new.member_id := public.current_fourteen_member_id();
      new.status := 'pending';
      if new.module_key not in ('profile_requests','nominee_requests','account_queries') then
        raise exception 'সদস্য এই ধরনের রেকর্ড তৈরি করতে পারবেন না';
      end if;
    end if;
    return new;
  end if;
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists association_records_metadata_trigger on public.association_records;
create trigger association_records_metadata_trigger
before insert or update on public.association_records
for each row execute function public.set_association_record_metadata();

create or replace function public.audit_association_record_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    insert into public.association_audit_events
      (table_name, record_id, action, actor_id, old_data, new_data)
    values ('association_records', old.id, tg_op, auth.uid(), to_jsonb(old), null);
    return old;
  elsif tg_op = 'INSERT' then
    insert into public.association_audit_events
      (table_name, record_id, action, actor_id, old_data, new_data)
    values ('association_records', new.id, tg_op, auth.uid(), null, to_jsonb(new));
    return new;
  else
    insert into public.association_audit_events
      (table_name, record_id, action, actor_id, old_data, new_data)
    values ('association_records', new.id, tg_op, auth.uid(), to_jsonb(old), to_jsonb(new));
    return new;
  end if;
end;
$$;

drop trigger if exists association_records_audit_trigger on public.association_records;
create trigger association_records_audit_trigger
after insert or update or delete on public.association_records
for each row execute function public.audit_association_record_change();

comment on table public.association_records is
'Flexible structured records for association operational modules. Official financial calculations remain in their dedicated ledger tables.';
comment on table public.association_audit_events is
'Append-only audit history for association_records changes.';

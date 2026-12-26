-- Persist both nominees submitted through member profile correction requests.
create or replace function public.decide_member_profile_request(
  p_request_id uuid,
  p_decision text,
  p_status_note text default null
)
returns void
language plpgsql
security definer
set search_path=public
as $$
declare
  v_is_treasurer boolean;
  v_request public.association_records%rowtype;
  v_data jsonb;
  v_nominee jsonb;
  v_nominee2 jsonb;
  v_blood_group text;
  v_pct1 numeric;
  v_pct2 numeric;
begin
  if auth.uid() is null then raise exception using message = 'লগইন প্রয়োজন'; end if;
  select exists(select 1 from public.user_profiles p where p.id=auth.uid() and lower(p.role)='treasurer') into v_is_treasurer;
  if not v_is_treasurer then raise exception using message = 'প্রোফাইল আবেদন অনুমোদনের অনুমতি নেই'; end if;
  if p_decision not in ('approved','rejected') then raise exception using message = 'সঠিক সিদ্ধান্ত নির্বাচন করতে হবে'; end if;
  select * into v_request from public.association_records where id=p_request_id and module_key='profile_requests' for update;
  if not found then raise exception using message = 'প্রোফাইল আবেদন পাওয়া যায়নি'; end if;
  if v_request.status <> 'pending' then raise exception using message = 'এই আবেদন ইতোমধ্যে নিষ্পত্তি হয়েছে'; end if;
  v_data := coalesce(v_request.data,'{}'::jsonb);
  if p_decision='approved' then
    if v_request.member_id is null then raise exception using message = 'আবেদনের সদস্য শনাক্ত করা যায়নি'; end if;
    if coalesce(nullif(v_data->>'full_name',''),'')='' then raise exception using message = 'সদস্যের নাম ফাঁকা রাখা যাবে না'; end if;
    v_blood_group := nullif(upper(trim(coalesce(v_data->>'blood_group',''))),'');
    if v_blood_group is not null and v_blood_group not in ('A+','A-','B+','B-','AB+','AB-','O+','O-') then raise exception using message = 'সঠিক রক্তের গ্রুপ নির্বাচন করতে হবে'; end if;
    v_nominee := coalesce(v_data->'nominee','{}'::jsonb);
    v_nominee2 := coalesce(v_data->'nominee2','{}'::jsonb);
    if nullif(v_nominee->>'share_percent','') is not null then
      if (v_nominee->>'share_percent') !~ '^([0-9]+)([.][0-9]+)?$' then raise exception using message = 'নমিনি–১ এর অংশ সঠিক নয়'; end if;
      v_pct1 := (v_nominee->>'share_percent')::numeric;
      if v_pct1 < 0 or v_pct1 > 100 then raise exception using message = 'নমিনি–১ এর অংশ ০ থেকে ১০০-এর মধ্যে হতে হবে'; end if;
    else v_pct1 := 0; end if;
    if nullif(v_nominee2->>'share_percent','') is not null then
      if (v_nominee2->>'share_percent') !~ '^([0-9]+)([.][0-9]+)?$' then raise exception using message = 'নমিনি–২ এর অংশ সঠিক নয়'; end if;
      v_pct2 := (v_nominee2->>'share_percent')::numeric;
      if v_pct2 < 0 or v_pct2 > 100 then raise exception using message = 'নমিনি–২ এর অংশ ০ থেকে ১০০-এর মধ্যে হতে হবে'; end if;
    else v_pct2 := 0; end if;
    if v_pct1+v_pct2 > 100 then raise exception using message = 'দুই নমিনির মোট প্রাপ্য অংশ একশ শতাংশের বেশি হতে পারবে না'; end if;
    update public.members m
    set full_name=v_data->>'full_name',
        father_name=nullif(v_data->>'father_name',''),
        mother_name=nullif(v_data->>'mother_name',''),
        phone=nullif(v_data->>'phone',''),
        address=nullif(v_data->>'address',''),
        legacy_payload=jsonb_set(
          coalesce(m.legacy_payload,'{}'::jsonb),
          '{profile}',
          coalesce(m.legacy_payload->'profile','{}'::jsonb) ||
          jsonb_build_object(
            'date_of_birth',coalesce(v_data->>'date_of_birth',''),
            'blood_group',coalesce(v_blood_group,''),
            'occupation',coalesce(v_data->>'occupation',''),
            'nid_number',coalesce(v_data->>'nid_number',''),
            'notes',coalesce(v_data->>'notes',''),
            'nominee',v_nominee,
            'nominee2',v_nominee2
          ),
          true
        )
    where m.id=v_request.member_id;
    if not found then raise exception using message = 'সদস্যের মূল প্রোফাইল পাওয়া যায়নি'; end if;
  end if;
  update public.association_records
  set status=p_decision,
      data=v_data || jsonb_build_object('review_note',coalesce(p_status_note,''),'reviewed_at',now(),'reviewed_by',auth.uid())
  where id=p_request_id;
end;
$$;
revoke all on function public.decide_member_profile_request(uuid,text,text) from public;
grant execute on function public.decide_member_profile_request(uuid,text,text) to authenticated;

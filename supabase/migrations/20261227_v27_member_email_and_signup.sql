-- v27: member self-registration without email confirmation and Treasurer-approved atomic email changes.
create or replace function public.current_user_verified_email()
returns text language sql stable security definer set search_path=''
as $$
  select lower(u.email::text) from auth.users u where u.id=auth.uid() and u.email is not null limit 1;
$$;
revoke all on function public.current_user_verified_email() from public, anon;
grant execute on function public.current_user_verified_email() to authenticated;

create or replace function public.get_association_user_directory()
returns table(user_id uuid, email text, full_name text, role text)
language plpgsql stable security definer set search_path=public
as $$
begin
  if not public.is_association_treasurer() then raise exception 'শুধু কোষাধ্যক্ষ দায়িত্বশীলদের অ্যাকাউন্ট পরিচালনা করতে পারবেন'; end if;
  return query select u.id,u.email::text,coalesce(p.full_name,''),lower(coalesce(p.role,'member'))
    from auth.users u left join public.user_profiles p on p.id=u.id
    order by coalesce(p.full_name,''),u.email;
end;
$$;
revoke all on function public.get_association_user_directory() from public, anon;
grant execute on function public.get_association_user_directory() to authenticated;

-- v23: approve only the exact member profile field submitted; retain legacy request compatibility.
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
  v_key text;
  v_text text;
  v_new jsonb;
  v_parts text[];
  v_old_email text;
  v_auth_user_id uuid;
begin
  if auth.uid() is null then raise exception using message = 'লগইন প্রয়োজন'; end if;
  select exists(
    select 1 from public.user_profiles p
    where p.id=auth.uid() and lower(p.role)='treasurer'
  ) into v_is_treasurer;
  if not v_is_treasurer then raise exception using message = 'প্রোফাইল আবেদন অনুমোদনের অনুমতি নেই'; end if;
  if p_decision not in ('approved','rejected') then raise exception using message = 'সঠিক সিদ্ধান্ত নির্বাচন করতে হবে'; end if;

  select * into v_request
  from public.association_records
  where id=p_request_id and module_key='profile_requests'
  for update;
  if not found then raise exception using message = 'প্রোফাইল আবেদন পাওয়া যায়নি'; end if;
  if v_request.status <> 'pending' then raise exception using message = 'এই আবেদন ইতোমধ্যে নিষ্পত্তি হয়েছে'; end if;

  v_data := coalesce(v_request.data,'{}'::jsonb);
  if p_decision='approved' then
    if v_request.member_id is null then raise exception using message = 'আবেদনের সদস্য শনাক্ত করা যায়নি'; end if;

    if v_data ? 'field_key' then
      v_key := v_data->>'field_key';
      v_new := coalesce(v_data->'new_value','null'::jsonb);
      v_text := case when v_new='null'::jsonb then '' else v_new #>> '{}' end;

      if v_key='email' then
        if lower(trim(v_text)) !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
          raise exception using message = 'সঠিক ইমেইল ঠিকানা লিখতে হবে';
        end if;
        v_text := lower(trim(v_text));
        select lower(coalesce(m.legacy_payload #>> '{profile,email}','')) into v_old_email
          from public.members m where m.id=v_request.member_id;
        if v_old_email is null or v_old_email='' then raise exception using message = 'সদস্যের বর্তমান ইমেইল পাওয়া যায়নি'; end if;
        if v_text=v_old_email then raise exception using message = 'নতুন ইমেইল বর্তমান ইমেইলের মতোই'; end if;
        if exists(select 1 from public.members m where m.id<>v_request.member_id and lower(coalesce(m.legacy_payload #>> '{profile,email}',''))=v_text) then
          raise exception using message = 'এই ইমেইল অন্য সদস্যের সঙ্গে যুক্ত';
        end if;
        select u.id into v_auth_user_id from auth.users u where lower(u.email)=v_old_email limit 1;
        if v_auth_user_id is null then raise exception using message = 'পুরোনো ইমেইলের লগইন অ্যাকাউন্ট পাওয়া যায়নি'; end if;
        if exists(select 1 from auth.users u where u.id<>v_auth_user_id and lower(u.email)=v_text) then
          raise exception using message = 'এই ইমেইল ইতোমধ্যে অন্য লগইন অ্যাকাউন্টে ব্যবহৃত';
        end if;
        update auth.users set email=v_text,email_change='',email_change_token_current='',email_change_confirm_status=0,updated_at=now() where id=v_auth_user_id;
        if not found then raise exception using message = 'লগইন ইমেইল হালনাগাদ করা যায়নি'; end if;
        update auth.identities set identity_data=jsonb_set(coalesce(identity_data,'{}'::jsonb),'{email}',to_jsonb(v_text),true),updated_at=now() where user_id=v_auth_user_id and provider='email';
        if not found then raise exception using message = 'ইমেইল লগইন পরিচয় হালনাগাদ করা যায়নি'; end if;
        update public.members m set legacy_payload=jsonb_set(coalesce(m.legacy_payload,'{}'::jsonb),'{profile}',coalesce(m.legacy_payload->'profile','{}'::jsonb)||jsonb_build_object('email',v_text),true) where m.id=v_request.member_id;
      elsif v_key='blood_group' then
        v_text := upper(trim(v_text));
        if v_text<>'' and v_text not in ('A+','A-','B+','B-','AB+','AB-','O+','O-') then
          raise exception using message = 'সঠিক রক্তের গ্রুপ নির্বাচন করতে হবে';
        end if;
        v_new := to_jsonb(v_text);
      end if;
      if v_key='email' then
        null;
      elsif v_key in ('full_name','father_name','mother_name','phone','address') then
        if v_key='full_name' and v_text='' then
          raise exception using message = 'সদস্যের নাম ফাঁকা রাখা যাবে না';
        end if;
        update public.members set
          full_name=case when v_key='full_name' then v_text else full_name end,
          father_name=case when v_key='father_name' then nullif(v_text,'') else father_name end,
          mother_name=case when v_key='mother_name' then nullif(v_text,'') else mother_name end,
          phone=case when v_key='phone' then nullif(v_text,'') else phone end,
          address=case when v_key='address' then nullif(v_text,'') else address end
        where id=v_request.member_id;

      elsif v_key in ('date_of_birth','blood_group','occupation','nid_number','notes') then
        update public.members m
        set legacy_payload=jsonb_set(
          coalesce(m.legacy_payload,'{}'::jsonb),
          '{profile}',
          coalesce(m.legacy_payload->'profile','{}'::jsonb) || jsonb_build_object(v_key,v_new),
          true
        )
        where m.id=v_request.member_id;

      elsif v_key like 'nominee.%' or v_key like 'nominee2.%' then
        v_parts := string_to_array(v_key,'.');
        if array_length(v_parts,1)<>2
           or v_parts[1] not in ('nominee','nominee2')
           or v_parts[2] not in ('name','relationship','nid_number','phone','address','share_percent') then
          raise exception using message = 'নমিনির তথ্যের ক্ষেত্রটি সঠিক নয়';
        end if;

        if v_parts[2]='share_percent' and v_text<>'' then
          if v_text !~ '^([0-9]+)([.][0-9]+)?$' then
            raise exception using message = 'নমিনির প্রাপ্য অংশ সঠিক নয়';
          end if;
          if v_text::numeric<0 or v_text::numeric>100 then
            raise exception using message = 'নমিনির প্রাপ্য অংশ ০ থেকে ১০০-এর মধ্যে হতে হবে';
          end if;
          v_new := to_jsonb(v_text::numeric);

          select
            coalesce(nullif(m.legacy_payload->'profile'->'nominee'->>'share_percent','')::numeric,0),
            coalesce(nullif(coalesce(m.legacy_payload->'profile'->'nominee2',m.legacy_payload->'profile'->'nominee_2')->>'share_percent','')::numeric,0)
          into v_pct1,v_pct2
          from public.members m where m.id=v_request.member_id;

          if v_parts[1]='nominee' then v_pct1:=v_text::numeric;
          else v_pct2:=v_text::numeric; end if;
          if v_pct1+v_pct2>100 then
            raise exception using message = 'দুই নমিনির মোট প্রাপ্য অংশ ১০০%-এর বেশি হতে পারবে না';
          end if;
        end if;

        update public.members m
        set legacy_payload=jsonb_set(
          coalesce(m.legacy_payload,'{}'::jsonb),
          '{profile}',
          coalesce(m.legacy_payload->'profile','{}'::jsonb) ||
          jsonb_build_object(
            v_parts[1],
            coalesce(m.legacy_payload->'profile'->v_parts[1],'{}'::jsonb) ||
            jsonb_build_object(v_parts[2],v_new)
          ),
          true
        )
        where m.id=v_request.member_id;

      else
        raise exception using message = 'এই তথ্য সংশোধনের অনুমতি নেই';
      end if;

      if not found then raise exception using message = 'সদস্যের মূল প্রোফাইল পাওয়া যায়নি'; end if;

    else
      -- Legacy full-profile requests remain supported.
      if coalesce(nullif(v_data->>'full_name',''),'')='' then
        raise exception using message = 'সদস্যের নাম ফাঁকা রাখা যাবে না';
      end if;
      v_blood_group := nullif(upper(trim(coalesce(v_data->>'blood_group',''))),'');
      if v_blood_group is not null and v_blood_group not in ('A+','A-','B+','B-','AB+','AB-','O+','O-') then
        raise exception using message = 'সঠিক রক্তের গ্রুপ নির্বাচন করতে হবে';
      end if;

      v_nominee := coalesce(v_data->'nominee','{}'::jsonb);
      v_nominee2 := coalesce(v_data->'nominee2','{}'::jsonb);
      if nullif(v_nominee->>'share_percent','') is not null then
        if (v_nominee->>'share_percent') !~ '^([0-9]+)([.][0-9]+)?$' then
          raise exception using message = 'নমিনি–১ এর অংশ সঠিক নয়';
        end if;
        v_pct1 := (v_nominee->>'share_percent')::numeric;
        if v_pct1<0 or v_pct1>100 then raise exception using message = 'নমিনি–১ এর অংশ ০ থেকে ১০০-এর মধ্যে হতে হবে'; end if;
      else v_pct1:=0; end if;

      if nullif(v_nominee2->>'share_percent','') is not null then
        if (v_nominee2->>'share_percent') !~ '^([0-9]+)([.][0-9]+)?$' then
          raise exception using message = 'নমিনি–২ এর অংশ সঠিক নয়';
        end if;
        v_pct2 := (v_nominee2->>'share_percent')::numeric;
        if v_pct2<0 or v_pct2>100 then raise exception using message = 'নমিনি–২ এর অংশ ০ থেকে ১০০-এর মধ্যে হতে হবে'; end if;
      else v_pct2:=0; end if;

      if v_pct1+v_pct2>100 then
        raise exception using message = 'দুই নমিনির মোট প্রাপ্য অংশ একশ শতাংশের বেশি হতে পারবে না';
      end if;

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
  end if;

  update public.association_records
  set status=p_decision,
      data=v_data || jsonb_build_object(
        'review_note',coalesce(p_status_note,''),
        'reviewed_at',now(),
        'reviewed_by',auth.uid()
      )
  where id=p_request_id;
end;
$$;

revoke all on function public.decide_member_profile_request(uuid,text,text) from public;
grant execute on function public.decide_member_profile_request(uuid,text,text) to authenticated;
 then
          raise exception using message = 'সঠিক ইমেইল ঠিকানা লিখতে হবে';
        end if;
        v_text := lower(trim(v_text));
        select lower(coalesce(m.legacy_payload #>> '{profile,email}',''))
          into v_old_email from public.members m where m.id=v_request.member_id;
        if v_old_email is null or v_old_email='' then raise exception using message = 'সদস্যের বর্তমান ইমেইল পাওয়া যায়নি'; end if;
        if v_text=v_old_email then raise exception using message = 'নতুন ইমেইল বর্তমান ইমেইলের মতোই'; end if;
        if exists(select 1 from public.members m where m.id<>v_request.member_id
          and lower(coalesce(m.legacy_payload #>> '{profile,email}',''))=v_text) then
          raise exception using message = 'এই ইমেইল অন্য সদস্যের সঙ্গে যুক্ত';
        end if;
        select u.id into v_auth_user_id from auth.users u where lower(u.email)=v_old_email limit 1;
        if v_auth_user_id is null then raise exception using message = 'পুরোনো ইমেইলের লগইন অ্যাকাউন্ট পাওয়া যায়নি'; end if;
        if exists(select 1 from auth.users u where u.id<>v_auth_user_id and lower(u.email)=v_text) then
          raise exception using message = 'এই ইমেইল ইতোমধ্যে অন্য লগইন অ্যাকাউন্টে ব্যবহৃত';
        end if;
        update auth.users set email=v_text, email_change='', email_change_token_current='',
          email_change_confirm_status=0, updated_at=now() where id=v_auth_user_id;
        if not found then raise exception using message = 'লগইন ইমেইল হালনাগাদ করা যায়নি'; end if;
        update auth.identities set identity_data=jsonb_set(coalesce(identity_data,'{}'::jsonb),'{email}',to_jsonb(v_text),true),
          updated_at=now() where user_id=v_auth_user_id and provider='email';
        if not found then raise exception using message = 'ইমেইল লগইন পরিচয় হালনাগাদ করা যায়নি'; end if;
        update public.members m set legacy_payload=jsonb_set(coalesce(m.legacy_payload,'{}'::jsonb),'{profile}',
          coalesce(m.legacy_payload->'profile','{}'::jsonb)||jsonb_build_object('email',v_text),true)
          where m.id=v_request.member_id;
      elsif v_key='blood_group' then
        v_text := upper(trim(v_text));
        if v_text<>'' and v_text not in ('A+','A-','B+','B-','AB+','AB-','O+','O-') then
          raise exception using message = 'সঠিক রক্তের গ্রুপ নির্বাচন করতে হবে';
        end if;
        v_new := to_jsonb(v_text);
      end if;

      if v_key in ('full_name','father_name','mother_name','phone','address') then
        if v_key='full_name' and v_text='' then
          raise exception using message = 'সদস্যের নাম ফাঁকা রাখা যাবে না';
        end if;
        update public.members set
          full_name=case when v_key='full_name' then v_text else full_name end,
          father_name=case when v_key='father_name' then nullif(v_text,'') else father_name end,
          mother_name=case when v_key='mother_name' then nullif(v_text,'') else mother_name end,
          phone=case when v_key='phone' then nullif(v_text,'') else phone end,
          address=case when v_key='address' then nullif(v_text,'') else address end
        where id=v_request.member_id;

      elsif v_key in ('date_of_birth','blood_group','occupation','nid_number','notes') then
        update public.members m
        set legacy_payload=jsonb_set(
          coalesce(m.legacy_payload,'{}'::jsonb),
          '{profile}',
          coalesce(m.legacy_payload->'profile','{}'::jsonb) || jsonb_build_object(v_key,v_new),
          true
        )
        where m.id=v_request.member_id;

      elsif v_key like 'nominee.%' or v_key like 'nominee2.%' then
        v_parts := string_to_array(v_key,'.');
        if array_length(v_parts,1)<>2
           or v_parts[1] not in ('nominee','nominee2')
           or v_parts[2] not in ('name','relationship','nid_number','phone','address','share_percent') then
          raise exception using message = 'নমিনির তথ্যের ক্ষেত্রটি সঠিক নয়';
        end if;

        if v_parts[2]='share_percent' and v_text<>'' then
          if v_text !~ '^([0-9]+)([.][0-9]+)?$' then
            raise exception using message = 'নমিনির প্রাপ্য অংশ সঠিক নয়';
          end if;
          if v_text::numeric<0 or v_text::numeric>100 then
            raise exception using message = 'নমিনির প্রাপ্য অংশ ০ থেকে ১০০-এর মধ্যে হতে হবে';
          end if;
          v_new := to_jsonb(v_text::numeric);

          select
            coalesce(nullif(m.legacy_payload->'profile'->'nominee'->>'share_percent','')::numeric,0),
            coalesce(nullif(coalesce(m.legacy_payload->'profile'->'nominee2',m.legacy_payload->'profile'->'nominee_2')->>'share_percent','')::numeric,0)
          into v_pct1,v_pct2
          from public.members m where m.id=v_request.member_id;

          if v_parts[1]='nominee' then v_pct1:=v_text::numeric;
          else v_pct2:=v_text::numeric; end if;
          if v_pct1+v_pct2>100 then
            raise exception using message = 'দুই নমিনির মোট প্রাপ্য অংশ ১০০%-এর বেশি হতে পারবে না';
          end if;
        end if;

        update public.members m
        set legacy_payload=jsonb_set(
          coalesce(m.legacy_payload,'{}'::jsonb),
          '{profile}',
          coalesce(m.legacy_payload->'profile','{}'::jsonb) ||
          jsonb_build_object(
            v_parts[1],
            coalesce(m.legacy_payload->'profile'->v_parts[1],'{}'::jsonb) ||
            jsonb_build_object(v_parts[2],v_new)
          ),
          true
        )
        where m.id=v_request.member_id;

      else
        raise exception using message = 'এই তথ্য সংশোধনের অনুমতি নেই';
      end if;

      if not found then raise exception using message = 'সদস্যের মূল প্রোফাইল পাওয়া যায়নি'; end if;

    else
      -- Legacy full-profile requests remain supported.
      if coalesce(nullif(v_data->>'full_name',''),'')='' then
        raise exception using message = 'সদস্যের নাম ফাঁকা রাখা যাবে না';
      end if;
      v_blood_group := nullif(upper(trim(coalesce(v_data->>'blood_group',''))),'');
      if v_blood_group is not null and v_blood_group not in ('A+','A-','B+','B-','AB+','AB-','O+','O-') then
        raise exception using message = 'সঠিক রক্তের গ্রুপ নির্বাচন করতে হবে';
      end if;

      v_nominee := coalesce(v_data->'nominee','{}'::jsonb);
      v_nominee2 := coalesce(v_data->'nominee2','{}'::jsonb);
      if nullif(v_nominee->>'share_percent','') is not null then
        if (v_nominee->>'share_percent') !~ '^([0-9]+)([.][0-9]+)?$' then
          raise exception using message = 'নমিনি–১ এর অংশ সঠিক নয়';
        end if;
        v_pct1 := (v_nominee->>'share_percent')::numeric;
        if v_pct1<0 or v_pct1>100 then raise exception using message = 'নমিনি–১ এর অংশ ০ থেকে ১০০-এর মধ্যে হতে হবে'; end if;
      else v_pct1:=0; end if;

      if nullif(v_nominee2->>'share_percent','') is not null then
        if (v_nominee2->>'share_percent') !~ '^([0-9]+)([.][0-9]+)?$' then
          raise exception using message = 'নমিনি–২ এর অংশ সঠিক নয়';
        end if;
        v_pct2 := (v_nominee2->>'share_percent')::numeric;
        if v_pct2<0 or v_pct2>100 then raise exception using message = 'নমিনি–২ এর অংশ ০ থেকে ১০০-এর মধ্যে হতে হবে'; end if;
      else v_pct2:=0; end if;

      if v_pct1+v_pct2>100 then
        raise exception using message = 'দুই নমিনির মোট প্রাপ্য অংশ একশ শতাংশের বেশি হতে পারবে না';
      end if;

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
  end if;

  update public.association_records
  set status=p_decision,
      data=v_data || jsonb_build_object(
        'review_note',coalesce(p_status_note,''),
        'reviewed_at',now(),
        'reviewed_by',auth.uid()
      )
  where id=p_request_id;
end;
$$;

revoke all on function public.decide_member_profile_request(uuid,text,text) from public;
grant execute on function public.decide_member_profile_request(uuid,text,text) to authenticated;

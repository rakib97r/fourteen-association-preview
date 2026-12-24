-- FOURTEEN ASSOCIATION: legacy JSON import
-- Run once in Supabase SQL Editor as project owner.

ALTER TABLE public.members
  ADD COLUMN IF NOT EXISTS legacy_id BIGINT,
  ADD COLUMN IF NOT EXISTS legacy_current_share_amount NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS legacy_active BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS fine_paused BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS legacy_payload JSONB;

CREATE UNIQUE INDEX IF NOT EXISTS members_legacy_id_uidx
  ON public.members(legacy_id);

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS legacy_id BIGINT,
  ADD COLUMN IF NOT EXISTS cancelled BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS legacy_payload JSONB;

CREATE UNIQUE INDEX IF NOT EXISTS payments_legacy_id_uidx
  ON public.payments(legacy_id);

ALTER TABLE public.share_history
  ADD COLUMN IF NOT EXISTS legacy_event_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS share_history_legacy_event_key_uidx
  ON public.share_history(legacy_event_key);

CREATE TABLE IF NOT EXISTS public.legacy_backup_imports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  checksum TEXT NOT NULL UNIQUE,
  app_name TEXT NOT NULL,
  backup_version INTEGER,
  exported_at TIMESTAMPTZ,
  raw_backup JSONB NOT NULL,
  imported_by UUID REFERENCES auth.users(id),
  imported_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.legacy_backup_imports ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON public.legacy_backup_imports TO authenticated;

DROP POLICY IF EXISTS legacy_backup_treasurer_read ON public.legacy_backup_imports;
CREATE POLICY legacy_backup_treasurer_read ON public.legacy_backup_imports
  FOR SELECT TO authenticated USING (public.is_treasurer());

DROP POLICY IF EXISTS legacy_backup_treasurer_insert ON public.legacy_backup_imports;
CREATE POLICY legacy_backup_treasurer_insert ON public.legacy_backup_imports
  FOR INSERT TO authenticated WITH CHECK (public.is_treasurer());

CREATE OR REPLACE FUNCTION public.import_legacy_backup(p_backup JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_member JSONB;
  v_payment JSONB;
  v_event JSONB;
  v_member_id UUID;
  v_legacy_member_id BIGINT;
  v_members_count INTEGER := 0;
  v_payments_count INTEGER := 0;
  v_history_count INTEGER := 0;
  v_checksum TEXT;
  v_effective DATE;
  v_share_amount NUMERIC;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_treasurer() THEN
    RAISE EXCEPTION 'শুধু Treasurer ডেটা ইমপোর্ট করতে পারবেন';
  END IF;

  IF p_backup->>'app' <> 'Fourteen Association'
     OR jsonb_typeof(p_backup->'data'->'members') <> 'array' THEN
    RAISE EXCEPTION 'অকার্যকর Fourteen Association JSON ব্যাকআপ';
  END IF;

  v_checksum := md5(p_backup::text);

  INSERT INTO public.legacy_backup_imports
    (checksum, app_name, backup_version, exported_at, raw_backup, imported_by)
  VALUES
    (v_checksum, p_backup->>'app',
     NULLIF(p_backup->>'version','')::INTEGER,
     NULLIF(p_backup->>'exportedAt','')::TIMESTAMPTZ,
     p_backup, auth.uid())
  ON CONFLICT (checksum) DO NOTHING;

  -- Members: keep legacy numeric IDs and never overwrite existing records.
  FOR v_member IN SELECT value FROM jsonb_array_elements(p_backup->'data'->'members')
  LOOP
    INSERT INTO public.members
      (legacy_id, member_id, full_name, father_name, mother_name, phone,
       address, join_date, status, legacy_current_share_amount,
       legacy_active, fine_paused, legacy_payload)
    VALUES
      ((v_member->>'id')::BIGINT,
       v_member->>'id',
       NULLIF(v_member->>'name',''),
       NULLIF(v_member->'profile'->>'father',''),
       NULLIF(v_member->'profile'->>'mother',''),
       NULLIF(v_member->'profile'->>'phone',''),
       NULLIF(v_member->'profile'->>'address',''),
       NULLIF(v_member->'profile'->>'joinDate','')::DATE,
       CASE WHEN COALESCE((v_member->>'active')::BOOLEAN, TRUE)
            THEN 'active' ELSE 'inactive' END,
       COALESCE(NULLIF(v_member->>'share','')::NUMERIC,0),
       COALESCE((v_member->>'active')::BOOLEAN, TRUE),
       COALESCE((v_member->>'paused')::BOOLEAN, FALSE),
       v_member)
    ON CONFLICT (legacy_id) DO NOTHING;

    IF FOUND THEN v_members_count := v_members_count + 1; END IF;
  END LOOP;

  -- Payments: preserve cancelled entries, but flag them as cancelled.
  IF jsonb_typeof(p_backup->'data'->'payments') = 'array' THEN
    FOR v_payment IN SELECT value FROM jsonb_array_elements(p_backup->'data'->'payments')
    LOOP
      SELECT id INTO v_member_id
      FROM public.members
      WHERE legacy_id = (v_payment->>'memberId')::BIGINT;

      IF v_member_id IS NULL THEN
        RAISE EXCEPTION 'পেমেন্টের সদস্য পাওয়া যায়নি: legacy member ID %', v_payment->>'memberId';
      END IF;

      INSERT INTO public.payments
        (legacy_id, member_id, amount, payment_date, payment_method,
         cancelled, recorded_by, notes, legacy_payload)
      VALUES
        ((v_payment->>'id')::BIGINT,
         v_member_id,
         (v_payment->>'amount')::NUMERIC,
         (v_payment->>'date')::DATE,
         COALESCE(NULLIF(v_payment->>'method',''),'অনির্ধারিত'),
         COALESCE((v_payment->>'cancelled')::BOOLEAN,FALSE),
         auth.uid(),
         'Legacy import • old payment ID: ' || (v_payment->>'id'),
         v_payment)
      ON CONFLICT (legacy_id) DO NOTHING;

      IF FOUND THEN v_payments_count := v_payments_count + 1; END IF;
    END LOOP;
  END IF;

  -- Share history embedded in each member record.
  FOR v_member IN SELECT value FROM jsonb_array_elements(p_backup->'data'->'members')
  LOOP
    SELECT id INTO v_member_id
    FROM public.members
    WHERE legacy_id = (v_member->>'id')::BIGINT;

    IF jsonb_typeof(v_member->'shareHistory') = 'array' THEN
      FOR v_event IN SELECT value FROM jsonb_array_elements(v_member->'shareHistory')
      LOOP
        v_effective := (NULLIF(v_event->>'effectiveFrom','') || '-01')::DATE;
        v_share_amount := COALESCE(NULLIF(v_event->>'newShare','')::NUMERIC,0);
        INSERT INTO public.share_history
          (member_id, share_count, share_value, effective_from, notes, created_by, legacy_event_key)
        VALUES
          (v_member_id,
           CASE WHEN v_share_amount > 0 THEN (v_share_amount / 1000)::INTEGER ELSE 0 END,
           1000,
           v_effective,
           'Legacy share change: ' || COALESCE(v_event->>'oldShare','?') || ' to ' || COALESCE(v_event->>'newShare','?') ||
             '; changedAt=' || COALESCE(v_event->>'changedAt',''),
           auth.uid(),
           'member:' || (v_member->>'id') || ':share:' || COALESCE(v_event->>'changedAt','') || ':' || COALESCE(v_event->>'effectiveFrom',''))
        ON CONFLICT (legacy_event_key) DO NOTHING;
        IF FOUND THEN v_history_count := v_history_count + 1; END IF;
      END LOOP;
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'members_imported', v_members_count,
    'payments_imported', v_payments_count,
    'share_history_imported', v_history_count,
    'backup_checksum', v_checksum,
    'message', 'মূল JSON ব্যাকআপ সংরক্ষিত হয়েছে; একই ব্যাকআপ পুনরায় দিলে ডুপ্লিকেট তৈরি হবে না।'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.import_legacy_backup(JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.import_legacy_backup(JSONB) TO authenticated;

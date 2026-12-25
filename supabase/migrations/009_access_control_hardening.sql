-- ============================================================
-- 009 — Access control hardening
-- Run in the Supabase SQL Editor after 008.
--
-- RLS decides which ROWS a user can touch, not which COLUMNS.
-- Several policies in 002-008 let a tenant change columns they
-- should never control, so column grants are added here.
-- Runs as one transaction: it applies completely or not at all.
-- ============================================================

BEGIN;

-- ============================================================
-- USERS — a tenant could set role = 'admin' on their own row
-- ============================================================

REVOKE INSERT, UPDATE, DELETE ON public.users FROM anon, authenticated;
GRANT UPDATE (full_name, phone) ON public.users TO authenticated;

-- ============================================================
-- MESSAGES — a recipient could rewrite the content and sender of
-- a message, and a tenant could message any user id
-- ============================================================

REVOKE INSERT, UPDATE, DELETE ON public.messages FROM anon, authenticated;
GRANT INSERT (sender_id, recipient_id, content) ON public.messages TO authenticated;
GRANT UPDATE (read) ON public.messages TO authenticated;

CREATE OR REPLACE FUNCTION public.is_admin_user(user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = is_admin_user.user_id
    AND u.role = 'admin'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin_user(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin_user(UUID) TO authenticated;

-- Tenants message the landlord only, never another tenant
DROP POLICY IF EXISTS tenant_insert_own_messages ON public.messages;
CREATE POLICY tenant_insert_own_messages
  ON public.messages FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND public.is_admin_user(recipient_id)
  );

-- Admins write as themselves, never as a tenant
DROP POLICY IF EXISTS admin_insert_messages ON public.messages;
CREATE POLICY admin_insert_messages
  ON public.messages FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin() AND sender_id = auth.uid());

-- Tenants cannot read the admin's users row, so the messages page
-- had nobody to write to. This returns only an id and a name, and
-- only to someone who has a lease.
CREATE OR REPLACE FUNCTION public.get_landlord()
RETURNS TABLE (id UUID, full_name TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER SET search_path = ''
AS $$
  SELECT u.id, u.full_name
  FROM public.users u
  WHERE u.role = 'admin'
  AND EXISTS (SELECT 1 FROM public.leases l WHERE l.tenant_id = auth.uid())
  ORDER BY u.created_at
  LIMIT 1;
$$;

REVOKE EXECUTE ON FUNCTION public.get_landlord() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_landlord() TO authenticated;

-- ============================================================
-- MAINTENANCE — a tenant could file a request that already carried
-- admin notes, a resolved status or a false date
-- ============================================================

REVOKE INSERT ON public.maintenance_requests FROM anon, authenticated;
GRANT INSERT (unit_id, tenant_id, title, description, priority)
  ON public.maintenance_requests TO authenticated;

-- ============================================================
-- RENT — a tenant could re-flag a payment that is already settled
-- ============================================================

CREATE OR REPLACE FUNCTION public.mark_rent_paid(payment_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.rent_payments rp
    JOIN public.leases l ON l.id = rp.lease_id
    WHERE rp.id = payment_id
    AND l.tenant_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  UPDATE public.rent_payments
  SET tenant_marked_paid = true
  WHERE id = payment_id
  AND tenant_marked_paid = false
  AND admin_confirmed = false
  AND status <> 'paid';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.mark_rent_paid(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_rent_paid(UUID) TO authenticated;

-- ============================================================
-- DOCUMENTS — a new tenant could open the previous tenant's lease
-- and ID, because access followed the unit and not the person
--
--   tenant_id set              that tenant only
--   tenant_id null, 'other'    whoever currently rents the unit
--   tenant_id null, the rest   landlord only
-- ============================================================

-- Existing documents: safe to attribute only where the unit has had
-- a single tenant. Anything else stays landlord-only.
UPDATE public.documents d
SET tenant_id = only_tenant.tenant_id
FROM (
  SELECT unit_id, (array_agg(tenant_id))[1] AS tenant_id
  FROM public.leases
  GROUP BY unit_id
  HAVING count(DISTINCT tenant_id) = 1
) AS only_tenant
WHERE d.unit_id = only_tenant.unit_id
AND d.tenant_id IS NULL
AND d.document_type <> 'other';

DROP POLICY IF EXISTS tenant_select_own_documents ON public.documents;
CREATE POLICY tenant_select_own_documents
  ON public.documents FOR SELECT
  TO authenticated
  USING (
    tenant_id = auth.uid()
    OR (
      tenant_id IS NULL
      AND document_type = 'other'
      AND unit_id IN (
        SELECT leases.unit_id FROM public.leases
        WHERE leases.tenant_id = auth.uid()
        AND leases.status = 'active'
      )
    )
  );

-- ============================================================
-- STORAGE — the buckets and their policies were never in a
-- migration. Both must be private.
-- ============================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false), ('receipts', 'receipts', false)
ON CONFLICT (id) DO UPDATE SET public = false;

DROP POLICY IF EXISTS rentals_admin_files ON storage.objects;
CREATE POLICY rentals_admin_files
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id IN ('documents', 'receipts') AND public.is_admin())
  WITH CHECK (bucket_id IN ('documents', 'receipts') AND public.is_admin());

-- The subquery runs under the caller's own RLS on documents, so a
-- file is readable exactly when its documents row is.
DROP POLICY IF EXISTS rentals_tenant_read_documents ON storage.objects;
CREATE POLICY rentals_tenant_read_documents
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND EXISTS (
      SELECT 1 FROM public.documents d WHERE d.file_url = objects.name
    )
  );

-- Policies made by hand in the dashboard may be looser. RESTRICTIVE
-- policies are ANDed with them, so these limits hold regardless.
DROP POLICY IF EXISTS rentals_limit_select ON storage.objects;
CREATE POLICY rentals_limit_select
  ON storage.objects AS RESTRICTIVE FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id NOT IN ('documents', 'receipts')
    OR public.is_admin()
    OR (
      bucket_id = 'documents'
      AND EXISTS (
        SELECT 1 FROM public.documents d WHERE d.file_url = objects.name
      )
    )
  );

DROP POLICY IF EXISTS rentals_limit_insert ON storage.objects;
CREATE POLICY rentals_limit_insert
  ON storage.objects AS RESTRICTIVE FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id NOT IN ('documents', 'receipts') OR public.is_admin());

DROP POLICY IF EXISTS rentals_limit_update ON storage.objects;
CREATE POLICY rentals_limit_update
  ON storage.objects AS RESTRICTIVE FOR UPDATE
  TO anon, authenticated
  USING (bucket_id NOT IN ('documents', 'receipts') OR public.is_admin())
  WITH CHECK (bucket_id NOT IN ('documents', 'receipts') OR public.is_admin());

DROP POLICY IF EXISTS rentals_limit_delete ON storage.objects;
CREATE POLICY rentals_limit_delete
  ON storage.objects AS RESTRICTIVE FOR DELETE
  TO anon, authenticated
  USING (bucket_id NOT IN ('documents', 'receipts') OR public.is_admin());

COMMIT;

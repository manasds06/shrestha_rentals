-- ============================================================
-- RLS Policies for rent_payments table
-- Run in Supabase SQL Editor after 003
-- ============================================================

-- Admin: full CRUD
CREATE POLICY "admin_select_rent_payments"
  ON rent_payments FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "admin_insert_rent_payments"
  ON rent_payments FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "admin_update_rent_payments"
  ON rent_payments FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "admin_delete_rent_payments"
  ON rent_payments FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Tenant: can READ their own payments (via lease → tenant_id)
CREATE POLICY "tenant_select_own_rent_payments"
  ON rent_payments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM leases
      WHERE leases.id = rent_payments.lease_id
      AND leases.tenant_id = auth.uid()
    )
  );

-- ============================================================
-- CRITICAL: Tenants get NO direct UPDATE policy on rent_payments.
-- Instead, they call mark_rent_paid() which is SECURITY DEFINER
-- and only sets tenant_marked_paid = true. This prevents tenants
-- from writing to status, admin_confirmed, amount_paid, etc.
-- ============================================================

CREATE OR REPLACE FUNCTION public.mark_rent_paid(payment_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  -- Verify the caller owns this payment via their lease
  IF NOT EXISTS (
    SELECT 1
    FROM public.rent_payments rp
    JOIN public.leases l ON l.id = rp.lease_id
    WHERE rp.id = payment_id
    AND l.tenant_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  -- Only set tenant_marked_paid — nothing else
  UPDATE public.rent_payments
  SET tenant_marked_paid = true
  WHERE id = payment_id
  AND tenant_marked_paid = false;
END;
$$;

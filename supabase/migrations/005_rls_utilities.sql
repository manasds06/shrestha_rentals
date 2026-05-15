-- ============================================================
-- RLS Policies for utilities table
-- Run in Supabase SQL Editor after 004
-- ============================================================

-- Admin: full CRUD
CREATE POLICY "admin_select_utilities"
  ON utilities FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "admin_insert_utilities"
  ON utilities FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "admin_update_utilities"
  ON utilities FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "admin_delete_utilities"
  ON utilities FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Tenant: can read utilities for their own unit (via active lease)
CREATE POLICY "tenant_select_own_utilities"
  ON utilities FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM leases
      WHERE leases.unit_id = utilities.unit_id
      AND leases.tenant_id = auth.uid()
      AND leases.status = 'active'
    )
    OR
    EXISTS (
      SELECT 1 FROM leases
      JOIN units ON units.id = leases.unit_id
      WHERE units.property_id = utilities.property_id
      AND utilities.unit_id IS NULL
      AND leases.tenant_id = auth.uid()
      AND leases.status = 'active'
    )
  );

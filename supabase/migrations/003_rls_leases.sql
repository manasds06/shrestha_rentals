-- ============================================================
-- RLS Policies for leases table
-- Run in Supabase SQL Editor after 002
-- ============================================================

-- Admin: full CRUD on leases
CREATE POLICY "admin_select_leases"
  ON leases FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "admin_insert_leases"
  ON leases FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "admin_update_leases"
  ON leases FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "admin_delete_leases"
  ON leases FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Tenant: can read only their own leases
CREATE POLICY "tenant_select_own_leases"
  ON leases FOR SELECT
  TO authenticated
  USING (tenant_id = auth.uid());

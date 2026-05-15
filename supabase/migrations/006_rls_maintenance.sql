-- ============================================================
-- 006 — RLS policies for maintenance_requests
-- Admins: full CRUD
-- Tenants: INSERT their own, SELECT their own, no UPDATE/DELETE
-- ============================================================

-- Admin policies
CREATE POLICY admin_select_maintenance
  ON maintenance_requests FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY admin_insert_maintenance
  ON maintenance_requests FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY admin_update_maintenance
  ON maintenance_requests FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY admin_delete_maintenance
  ON maintenance_requests FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Tenant policies: read own requests
CREATE POLICY tenant_select_own_maintenance
  ON maintenance_requests FOR SELECT
  TO authenticated
  USING (tenant_id = auth.uid());

-- Tenant policies: insert for own unit only
CREATE POLICY tenant_insert_own_maintenance
  ON maintenance_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    tenant_id = auth.uid()
    AND unit_id IN (
      SELECT leases.unit_id FROM leases
      WHERE leases.tenant_id = auth.uid()
        AND leases.status = 'active'
    )
  );

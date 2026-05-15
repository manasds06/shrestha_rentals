-- ============================================================
-- 007 — RLS policies for expenses and documents
-- Expenses: admins full CRUD, tenants no access
-- Documents: admins full CRUD, tenants read own unit docs only
-- ============================================================

-- ============================================================
-- EXPENSES
-- ============================================================

CREATE POLICY admin_select_expenses
  ON expenses FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY admin_insert_expenses
  ON expenses FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY admin_update_expenses
  ON expenses FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY admin_delete_expenses
  ON expenses FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================
-- DOCUMENTS
-- ============================================================

CREATE POLICY admin_select_documents
  ON documents FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY admin_insert_documents
  ON documents FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY admin_update_documents
  ON documents FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY admin_delete_documents
  ON documents FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Tenants: read documents for their own unit
CREATE POLICY tenant_select_own_documents
  ON documents FOR SELECT
  TO authenticated
  USING (
    unit_id IN (
      SELECT leases.unit_id FROM leases
      WHERE leases.tenant_id = auth.uid()
        AND leases.status = 'active'
    )
  );

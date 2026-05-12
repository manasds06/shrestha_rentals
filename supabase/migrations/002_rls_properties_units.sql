-- ============================================================
-- RLS Policies for users, properties, and units tables
-- Run this in the Supabase SQL Editor after 001_initial_schema.sql
-- ============================================================

-- ============================================================
-- HELPER: is_admin() — SECURITY DEFINER function
-- Checks if the current auth user has role='admin' in the users
-- table WITHOUT triggering RLS (avoids infinite recursion when
-- used inside policies on the users table itself).
-- ============================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid()
    AND role = 'admin'
  );
END;
$$;

-- ============================================================
-- USERS — everyone can read their own row, admins can read all
-- ============================================================

-- Any authenticated user can read their own row
CREATE POLICY "users_select_own"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Admins can read all user rows (for tenant management later)
CREATE POLICY "admin_select_all_users"
  ON users FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- Users can update their own profile (name, phone)
CREATE POLICY "users_update_own"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ============================================================
-- PROPERTIES — admins full access, tenants no direct access
-- ============================================================

CREATE POLICY "admin_select_properties"
  ON properties FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "admin_insert_properties"
  ON properties FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "admin_update_properties"
  ON properties FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "admin_delete_properties"
  ON properties FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================
-- UNITS — admins full access, tenants read only their own unit
-- ============================================================

CREATE POLICY "admin_select_units"
  ON units FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "admin_insert_units"
  ON units FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "admin_update_units"
  ON units FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "admin_delete_units"
  ON units FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Tenant: can read only units they have an active lease on
CREATE POLICY "tenant_select_own_units"
  ON units FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM leases
      WHERE leases.unit_id = units.id
      AND leases.tenant_id = auth.uid()
      AND leases.status = 'active'
    )
  );

-- ============================================================
-- 008 — RLS policies for messages
-- Admins: full read + insert on all messages
-- Tenants: read and insert only where they are sender or recipient
-- ============================================================

-- Admin policies
CREATE POLICY admin_select_messages
  ON messages FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY admin_insert_messages
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY admin_update_messages
  ON messages FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Tenant policies: read messages where they are sender or recipient
CREATE POLICY tenant_select_own_messages
  ON messages FOR SELECT
  TO authenticated
  USING (
    sender_id = auth.uid()
    OR recipient_id = auth.uid()
  );

-- Tenant policies: insert messages where they are the sender
CREATE POLICY tenant_insert_own_messages
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (sender_id = auth.uid());

-- Tenant policies: update (mark as read) messages where they are the recipient
CREATE POLICY tenant_update_own_messages
  ON messages FOR UPDATE
  TO authenticated
  USING (recipient_id = auth.uid())
  WITH CHECK (recipient_id = auth.uid());

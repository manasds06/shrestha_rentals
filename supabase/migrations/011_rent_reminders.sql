-- ============================================================
-- 011 — Remember when a rent reminder was emailed
-- Run in the Supabase SQL Editor after 010.
--
-- Tenants have no UPDATE policy on rent_payments, so only the
-- landlord can set this.
-- ============================================================

ALTER TABLE public.rent_payments ADD COLUMN reminded_on DATE;

-- ============================================================
-- 012 — Remember the amount before the last recorded payment
-- Run in the Supabase SQL Editor after 011.
--
-- Confirming or recording a payment overwrites amount_paid. This
-- keeps the earlier amount so the landlord can undo a mistake.
-- NULL means there is nothing recorded to go back to.
-- ============================================================

ALTER TABLE public.rent_payments ADD COLUMN amount_paid_before NUMERIC;

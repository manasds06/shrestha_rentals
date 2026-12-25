-- ============================================================
-- 010 — Duplicate rent protection and tenant unit details
-- Run in the Supabase SQL Editor after 009.
--
-- If this stops with "could not create unique index", a lease has
-- two payments with the same due date. Nothing is changed. Find them
-- with the query below, remove the wrong one, and run this again.
--   SELECT lease_id, due_date, count(*) FROM rent_payments
--   GROUP BY 1, 2 HAVING count(*) > 1;
-- ============================================================

BEGIN;

CREATE UNIQUE INDEX rent_payments_one_per_due_date
  ON public.rent_payments (lease_id, due_date);

-- Tenants cannot read properties, which holds purchase and mortgage
-- figures. This gives them only the address of units they lease.
CREATE OR REPLACE FUNCTION public.get_my_units()
RETURNS TABLE (lease_id UUID, unit_id UUID, unit_name TEXT, address TEXT, city TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER SET search_path = ''
AS $$
  SELECT l.id, u.id, u.unit_name, p.address, p.city
  FROM public.leases l
  JOIN public.units u ON u.id = l.unit_id
  JOIN public.properties p ON p.id = u.property_id
  WHERE l.tenant_id = auth.uid();
$$;

REVOKE EXECUTE ON FUNCTION public.get_my_units() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_units() TO authenticated;

COMMIT;

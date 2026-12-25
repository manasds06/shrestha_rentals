-- ============================================================
-- Seed Data — Shrestha Rental Portfolio
-- Run in Supabase SQL Editor after schema + RLS migrations
--
-- This inserts 3 properties, 5 units, 2 sample tenants (with
-- auth accounts), and 2 active leases.
--
-- Sample tenant password: password123
-- ============================================================

-- ============================================================
-- PROPERTIES
-- ============================================================

INSERT INTO properties (id, address, city, province, property_type, purchase_price, purchase_date, mortgage_amount, mortgage_balance, monthly_mortgage_payment, interest_rate, notes)
VALUES (
  'a1111111-1111-1111-1111-111111111111',
  '42 Sunforest Drive', 'Brampton', 'ON', 'townhouse',
  620000.00, '2019-06-15', 496000.00, 438000.00, 2480.00, 5.45,
  '3BR townhouse with finished basement. Single rental unit.'
);

INSERT INTO properties (id, address, city, province, property_type, purchase_price, purchase_date, mortgage_amount, mortgage_balance, monthly_mortgage_payment, interest_rate, notes)
VALUES (
  'b2222222-2222-2222-2222-222222222222',
  '18 Pinebrook Crescent', 'Brampton', 'ON', 'detached',
  875000.00, '2017-09-01', 700000.00, 582000.00, 3650.00, 5.25,
  'Detached 4BR upper + 2BR basement + 1BR basement. Upper floor currently vacant.'
);

INSERT INTO properties (id, address, city, province, property_type, purchase_price, purchase_date, mortgage_amount, mortgage_balance, monthly_mortgage_payment, interest_rate, notes)
VALUES (
  'c3333333-3333-3333-3333-333333333333',
  '7 Lakeridge Road', 'Oshawa', 'ON', 'detached',
  710000.00, '2021-03-20', 568000.00, 521000.00, 3180.00, 5.89,
  'Primary residence. No rental income.'
);

-- ============================================================
-- UNITS
-- ============================================================

INSERT INTO units (id, property_id, unit_name, bedrooms, bathrooms, monthly_rent, status)
VALUES
  ('a1111111-1111-1111-1111-aaaaaaaaa101', 'a1111111-1111-1111-1111-111111111111', 'Main Unit',    3, 2.5, 2300.00, 'occupied'),
  ('b2222222-2222-2222-2222-aaaaaaaaa201', 'b2222222-2222-2222-2222-222222222222', 'Upper Floor',  4, 2,   2500.00, 'vacant'),
  ('b2222222-2222-2222-2222-aaaaaaaaa202', 'b2222222-2222-2222-2222-222222222222', 'Basement 2BR', 2, 1,   1600.00, 'occupied'),
  ('b2222222-2222-2222-2222-aaaaaaaaa203', 'b2222222-2222-2222-2222-222222222222', 'Basement 1BR', 1, 1,   1200.00, 'occupied'),
  ('c3333333-3333-3333-3333-aaaaaaaaa301', 'c3333333-3333-3333-3333-333333333333', 'Main Unit',    4, 3,   0.00,    'occupied');

-- ============================================================
-- SAMPLE TENANTS (inserted into auth.users — trigger creates
-- public.users rows automatically). Password: password123
-- ============================================================

INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
VALUES (
  'dddddddd-1111-1111-1111-dddddddddd01',
  '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated',
  'priya.sharma@example.com',
  crypt('password123', gen_salt('bf')),
  now(),
  '{"full_name": "Priya Sharma"}'::jsonb,
  now(), now()
);

INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
VALUES (
  'dddddddd-2222-2222-2222-dddddddddd02',
  '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated',
  'raj.patel@example.com',
  crypt('password123', gen_salt('bf')),
  now(),
  '{"full_name": "Raj Patel"}'::jsonb,
  now(), now()
);

-- Sign-in fails with "Database error querying schema" while these are NULL
UPDATE auth.users
SET confirmation_token = '', recovery_token = '', email_change = '', email_change_token_new = ''
WHERE id IN ('dddddddd-1111-1111-1111-dddddddddd01', 'dddddddd-2222-2222-2222-dddddddddd02');

-- Identity records (required for email/password login)
INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
VALUES (
  'dddddddd-1111-1111-1111-dddddddddd01',
  'dddddddd-1111-1111-1111-dddddddddd01',
  jsonb_build_object('sub', 'dddddddd-1111-1111-1111-dddddddddd01', 'email', 'priya.sharma@example.com'),
  'email', 'dddddddd-1111-1111-1111-dddddddddd01',
  now(), now(), now()
);

INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
VALUES (
  'dddddddd-2222-2222-2222-dddddddddd02',
  'dddddddd-2222-2222-2222-dddddddddd02',
  jsonb_build_object('sub', 'dddddddd-2222-2222-2222-dddddddddd02', 'email', 'raj.patel@example.com'),
  'email', 'dddddddd-2222-2222-2222-dddddddddd02',
  now(), now(), now()
);

-- Add phone numbers (trigger doesn't handle phone)
UPDATE users SET phone = '(905) 555-0101' WHERE id = 'dddddddd-1111-1111-1111-dddddddddd01';
UPDATE users SET phone = '(647) 555-0202' WHERE id = 'dddddddd-2222-2222-2222-dddddddddd02';

-- ============================================================
-- LEASES
-- ============================================================

INSERT INTO leases (unit_id, tenant_id, start_date, end_date, monthly_rent, deposit_amount, status)
VALUES (
  'a1111111-1111-1111-1111-aaaaaaaaa101',
  'dddddddd-1111-1111-1111-dddddddddd01',
  '2025-01-01', '2026-12-31', 2300.00, 2300.00, 'active'
);

INSERT INTO leases (unit_id, tenant_id, start_date, end_date, monthly_rent, deposit_amount, status)
VALUES (
  'b2222222-2222-2222-2222-aaaaaaaaa202',
  'dddddddd-2222-2222-2222-dddddddddd02',
  '2025-03-01', '2026-08-31', 1600.00, 1600.00, 'active'
);

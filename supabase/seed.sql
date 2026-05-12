-- ============================================================
-- Seed Data — Shrestha Rental Portfolio
-- Run in Supabase SQL Editor after schema + RLS migrations
--
-- This inserts 3 properties and 5 units matching the real
-- portfolio described in README Section 10.
--
-- NOTE: This does NOT create auth users. You must create the
-- admin user via Supabase Auth first, then update the users
-- table role to 'admin'. Tenant users come in Step 3.
-- ============================================================

-- Use fixed UUIDs so we can reference them for units
-- Property 1: Townhouse in SE Brampton (rental)
INSERT INTO properties (id, address, city, province, property_type, purchase_price, purchase_date, mortgage_amount, mortgage_balance, monthly_mortgage_payment, interest_rate, notes)
VALUES (
  'a1111111-1111-1111-1111-111111111111',
  '42 Sunforest Drive',
  'Brampton',
  'ON',
  'townhouse',
  620000.00,
  '2019-06-15',
  496000.00,
  438000.00,
  2480.00,
  5.45,
  '3BR townhouse with finished basement. Single rental unit.'
);

-- Property 2: Detached house in SE Brampton (rental, 3 units)
INSERT INTO properties (id, address, city, province, property_type, purchase_price, purchase_date, mortgage_amount, mortgage_balance, monthly_mortgage_payment, interest_rate, notes)
VALUES (
  'b2222222-2222-2222-2222-222222222222',
  '18 Pinebrook Crescent',
  'Brampton',
  'ON',
  'detached',
  875000.00,
  '2017-09-01',
  700000.00,
  582000.00,
  3650.00,
  5.25,
  'Detached 4BR upper + 2BR basement + 1BR basement. Upper floor currently vacant.'
);

-- Property 3: Primary residence in north Oshawa (no rental income)
INSERT INTO properties (id, address, city, province, property_type, purchase_price, purchase_date, mortgage_amount, mortgage_balance, monthly_mortgage_payment, interest_rate, notes)
VALUES (
  'c3333333-3333-3333-3333-333333333333',
  '7 Lakeridge Road',
  'Oshawa',
  'ON',
  'detached',
  710000.00,
  '2021-03-20',
  568000.00,
  521000.00,
  3180.00,
  5.89,
  'Primary residence. No rental income.'
);

-- ============================================================
-- UNITS
-- ============================================================

-- Townhouse: 1 unit (the whole house)
INSERT INTO units (property_id, unit_name, bedrooms, bathrooms, monthly_rent, status)
VALUES (
  'a1111111-1111-1111-1111-111111111111',
  'Main Unit',
  3,
  2.5,
  2300.00,
  'occupied'
);

-- Detached Brampton: 3 units
-- Upper floor — currently VACANT
INSERT INTO units (property_id, unit_name, bedrooms, bathrooms, monthly_rent, status)
VALUES (
  'b2222222-2222-2222-2222-222222222222',
  'Upper Floor',
  4,
  2,
  2500.00,
  'vacant'
);

-- Basement 2BR
INSERT INTO units (property_id, unit_name, bedrooms, bathrooms, monthly_rent, status)
VALUES (
  'b2222222-2222-2222-2222-222222222222',
  'Basement 2BR',
  2,
  1,
  1600.00,
  'occupied'
);

-- Basement 1BR
INSERT INTO units (property_id, unit_name, bedrooms, bathrooms, monthly_rent, status)
VALUES (
  'b2222222-2222-2222-2222-222222222222',
  'Basement 1BR',
  1,
  1,
  1200.00,
  'occupied'
);

-- Primary residence Oshawa: 1 unit (the whole house, no lease)
INSERT INTO units (property_id, unit_name, bedrooms, bathrooms, monthly_rent, status)
VALUES (
  'c3333333-3333-3333-3333-333333333333',
  'Main Unit',
  4,
  3,
  0.00,
  'occupied'
);

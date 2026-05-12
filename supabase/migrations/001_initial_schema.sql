-- ============================================================
-- Shrestha Rentals — Full Initial Schema
-- Run this in the Supabase SQL Editor (Dashboard > SQL Editor)
-- ============================================================

-- ============================================================
-- 1. ENUMS
-- ============================================================

CREATE TYPE user_role AS ENUM ('admin', 'tenant');
CREATE TYPE property_type AS ENUM ('townhouse', 'detached', 'condo', 'other');
CREATE TYPE unit_status AS ENUM ('occupied', 'vacant', 'maintenance');
CREATE TYPE lease_status AS ENUM ('active', 'expired', 'terminated');
CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'late', 'partial');
CREATE TYPE utility_type AS ENUM ('hydro', 'gas', 'water', 'internet', 'other');
CREATE TYPE paid_by_type AS ENUM ('landlord', 'tenant');
CREATE TYPE maintenance_priority AS ENUM ('low', 'medium', 'high');
CREATE TYPE maintenance_status AS ENUM ('open', 'in_progress', 'resolved', 'closed');
CREATE TYPE expense_category AS ENUM ('repair', 'insurance', 'property_tax', 'utility', 'other');
CREATE TYPE document_type AS ENUM ('lease', 'inspection', 'id', 'other');

-- ============================================================
-- 2. TABLES
-- ============================================================

-- users: extends Supabase auth.users
CREATE TABLE users (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL,
  full_name   TEXT NOT NULL,
  role        user_role NOT NULL DEFAULT 'tenant',
  phone       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- properties
CREATE TABLE properties (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  address                  TEXT NOT NULL,
  city                     TEXT NOT NULL,
  province                 TEXT NOT NULL,
  property_type            property_type NOT NULL,
  purchase_price           NUMERIC NOT NULL,
  purchase_date            DATE NOT NULL,
  mortgage_amount          NUMERIC NOT NULL,
  mortgage_balance         NUMERIC NOT NULL,
  monthly_mortgage_payment NUMERIC NOT NULL,
  interest_rate            NUMERIC NOT NULL,
  notes                    TEXT,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- units: a property has many units
CREATE TABLE units (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id   UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  unit_name     TEXT NOT NULL,
  bedrooms      INTEGER NOT NULL,
  bathrooms     NUMERIC NOT NULL,
  monthly_rent  NUMERIC NOT NULL,
  status        unit_status NOT NULL DEFAULT 'vacant',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- leases
CREATE TABLE leases (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id             UUID NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  tenant_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_date          DATE NOT NULL,
  end_date            DATE NOT NULL,
  monthly_rent        NUMERIC NOT NULL,
  deposit_amount      NUMERIC NOT NULL,
  status              lease_status NOT NULL DEFAULT 'active',
  lease_document_url  TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- rent_payments
CREATE TABLE rent_payments (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lease_id            UUID NOT NULL REFERENCES leases(id) ON DELETE CASCADE,
  due_date            DATE NOT NULL,
  amount_due          NUMERIC NOT NULL,
  amount_paid         NUMERIC NOT NULL DEFAULT 0,
  paid_date           DATE,
  status              payment_status NOT NULL DEFAULT 'pending',
  tenant_marked_paid  BOOLEAN NOT NULL DEFAULT false,
  admin_confirmed     BOOLEAN NOT NULL DEFAULT false,
  notes               TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- utilities
CREATE TABLE utilities (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id       UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  unit_id           UUID REFERENCES units(id) ON DELETE SET NULL,
  utility_type      utility_type NOT NULL,
  provider          TEXT NOT NULL,
  monthly_amount    NUMERIC NOT NULL,
  paid_by           paid_by_type NOT NULL,
  due_day_of_month  INTEGER NOT NULL CHECK (due_day_of_month BETWEEN 1 AND 31),
  notes             TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- maintenance_requests
CREATE TABLE maintenance_requests (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id       UUID NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  tenant_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  description   TEXT NOT NULL,
  priority      maintenance_priority NOT NULL DEFAULT 'medium',
  status        maintenance_status NOT NULL DEFAULT 'open',
  admin_notes   TEXT,
  resolved_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- expenses
CREATE TABLE expenses (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id   UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  unit_id       UUID REFERENCES units(id) ON DELETE SET NULL,
  category      expense_category NOT NULL,
  amount        NUMERIC NOT NULL,
  expense_date  DATE NOT NULL,
  description   TEXT NOT NULL,
  receipt_url   TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- documents
CREATE TABLE documents (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id         UUID REFERENCES units(id) ON DELETE SET NULL,
  property_id     UUID REFERENCES properties(id) ON DELETE SET NULL,
  tenant_id       UUID REFERENCES users(id) ON DELETE SET NULL,
  document_type   document_type NOT NULL,
  name            TEXT NOT NULL,
  file_url        TEXT NOT NULL,
  uploaded_by     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- messages
CREATE TABLE messages (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content       TEXT NOT NULL,
  read          BOOLEAN NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 3. INDEXES (for common lookups)
-- ============================================================

CREATE INDEX idx_units_property_id ON units(property_id);
CREATE INDEX idx_leases_unit_id ON leases(unit_id);
CREATE INDEX idx_leases_tenant_id ON leases(tenant_id);
CREATE INDEX idx_rent_payments_lease_id ON rent_payments(lease_id);
CREATE INDEX idx_utilities_property_id ON utilities(property_id);
CREATE INDEX idx_maintenance_requests_unit_id ON maintenance_requests(unit_id);
CREATE INDEX idx_maintenance_requests_tenant_id ON maintenance_requests(tenant_id);
CREATE INDEX idx_expenses_property_id ON expenses(property_id);
CREATE INDEX idx_documents_unit_id ON documents(unit_id);
CREATE INDEX idx_documents_property_id ON documents(property_id);
CREATE INDEX idx_messages_sender_id ON messages(sender_id);
CREATE INDEX idx_messages_recipient_id ON messages(recipient_id);

-- ============================================================
-- 4. ENABLE ROW LEVEL SECURITY (policies added separately)
-- ============================================================

ALTER TABLE users                ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties           ENABLE ROW LEVEL SECURITY;
ALTER TABLE units                ENABLE ROW LEVEL SECURITY;
ALTER TABLE leases               ENABLE ROW LEVEL SECURITY;
ALTER TABLE rent_payments        ENABLE ROW LEVEL SECURITY;
ALTER TABLE utilities            ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses             ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents            ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages             ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 5. AUTH TRIGGER — auto-create a users row on signup
-- ============================================================
-- New signups default to 'tenant' role. The first admin must
-- be set manually via the Supabase dashboard or a SQL update.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'tenant'
  );
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

# Property Management App — Project README

> **For the AI Agent:** Read this file at the start of every coding session. It contains the full context, scope, schema, conventions, and constraints for this project. Do not invent features or table names. If something is unclear, ask before generating code.

---

## 1. Project Overview

A custom property management web app built for a small Canadian real estate portfolio (3 properties, multiple units). The app replaces ad-hoc spreadsheets and manual tracking with a centralized system that has both an **admin side** (landlord) and a **tenant side** (renters).

**Why custom (not Innago/etc.)?** Existing platforms like Innago are US-built and don't integrate with Canadian banking / Interac e-Transfer (the dominant rent payment method in Canada). This app is designed for the Canadian market and the specific operational needs of a small family-owned portfolio.

**Primary users:**
- **Admin** — the landlord, managing 3 properties with multiple units
- **Tenants** — renters in those units

---

## 2. Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | Full-stack in one place, great AI tooling support |
| Database / Auth / Storage | **Supabase** | Postgres + auth + file storage out of the box |
| Styling | **Tailwind CSS** | Fast, matches minimal aesthetic |
| Deployment | **Vercel** | Free tier, zero-config Next.js deploys |

**Do not introduce new dependencies** without checking first. Especially avoid: heavy UI libraries (Material UI, Chakra), state management libraries (Redux, Zustand) unless absolutely needed, ORMs beyond Supabase's built-in client.

---

## 3. Design Aesthetic

**Minimal. White and grey only. No other colors.**

- Background: white (`#FFFFFF`) and light grey (`#F5F5F5`, `#FAFAFA`)
- Text: dark grey / near-black (`#1A1A1A`, `#404040`)
- Borders / dividers: light grey (`#E5E5E5`)
- Accents / hover states: medium grey (`#737373`)
- **No blue, no green, no purple. No gradients. No color accents.**
- Status indicators use grey shades + iconography or text labels, not color
- Generous whitespace, clean typography, sharp edges or very subtle rounded corners (`rounded-md` max)
- Sans-serif font, refined and minimal

Think: Linear, Notion's minimal mode, Vercel dashboard — but stripped of all color.

---

## 4. Full Feature Scope

### Admin Side
- Property management (add / edit / remove properties)
- Unit management within each property (a property has many units)
- Tenant invitation and assignment to units
- Lease creation and management
- Mortgage tracker per property (original amount, balance, monthly payment, interest rate)
- Utility tracking per property and/or per unit
- Rent collection status (manual confirmation flow — tenant marks paid, admin confirms)
- Maintenance request inbox (view, respond, mark resolved)
- Expense tracker per property (repairs, insurance, property tax, etc.)
- Document storage per unit (leases, inspection reports, IDs)
- Messaging with tenants

### Tenant Side
- View their unit and lease info
- Rent payment reminders + mark-as-paid action
- Utility bill visibility
- Lease expiry info and reminders
- Submit maintenance requests
- View documents for their unit
- Message the admin

### Explicitly OUT of scope (do not build)
- In-app payment processing (Stripe, ACH, etc.) — tenants pay via e-Transfer, app only tracks status
- Tenant screening / credit checks
- Renters insurance integration
- Credit reporting
- Listing syndication to Zillow/Realtor
- Contractor marketplace
- Mobile native app (web app should be responsive instead)

---

## 5. Database Schema

All tables use `uuid` primary keys (`gen_random_uuid()`) and include `created_at` (`timestamptz`, default `now()`).

### `users`
Extends Supabase `auth.users`. Created via trigger on signup or manually for admin.
- `id` — uuid (FK to `auth.users.id`)
- `email` — text
- `full_name` — text
- `role` — enum: `admin` | `tenant`
- `phone` — text, nullable

### `properties`
- `id` — uuid
- `address` — text
- `city` — text
- `province` — text (e.g., "ON")
- `property_type` — enum: `townhouse` | `detached` | `condo` | `other`
- `purchase_price` — numeric
- `purchase_date` — date
- `mortgage_amount` — numeric (original)
- `mortgage_balance` — numeric (remaining)
- `monthly_mortgage_payment` — numeric
- `interest_rate` — numeric (e.g., 5.25 for 5.25%)
- `notes` — text, nullable

### `units`
A property has many units. A standalone house = 1 unit.
- `id` — uuid
- `property_id` — FK → `properties`
- `unit_name` — text (e.g., "Upper Floor", "Basement 2BR", "Main Unit")
- `bedrooms` — integer
- `bathrooms` — numeric (allows half baths, e.g., 1.5)
- `monthly_rent` — numeric
- `status` — enum: `occupied` | `vacant` | `maintenance`

### `leases`
- `id` — uuid
- `unit_id` — FK → `units`
- `tenant_id` — FK → `users`
- `start_date` — date
- `end_date` — date
- `monthly_rent` — numeric
- `deposit_amount` — numeric
- `status` — enum: `active` | `expired` | `terminated`
- `lease_document_url` — text, nullable (Supabase storage path)

### `rent_payments`
- `id` — uuid
- `lease_id` — FK → `leases`
- `due_date` — date
- `amount_due` — numeric
- `amount_paid` — numeric, default 0
- `paid_date` — date, nullable
- `status` — enum: `pending` | `paid` | `late` | `partial`
- `tenant_marked_paid` — boolean, default false
- `admin_confirmed` — boolean, default false
- `notes` — text, nullable

### `utilities`
- `id` — uuid
- `property_id` — FK → `properties`
- `unit_id` — FK → `units`, nullable (null = property-wide)
- `utility_type` — enum: `hydro` | `gas` | `water` | `internet` | `other`
- `provider` — text
- `monthly_amount` — numeric
- `paid_by` — enum: `landlord` | `tenant`
- `due_day_of_month` — integer (1-31)
- `notes` — text, nullable

### `maintenance_requests`
- `id` — uuid
- `unit_id` — FK → `units`
- `tenant_id` — FK → `users`
- `title` — text
- `description` — text
- `priority` — enum: `low` | `medium` | `high`
- `status` — enum: `open` | `in_progress` | `resolved` | `closed`
- `admin_notes` — text, nullable
- `resolved_at` — timestamptz, nullable

### `expenses`
- `id` — uuid
- `property_id` — FK → `properties`
- `unit_id` — FK → `units`, nullable
- `category` — enum: `repair` | `insurance` | `property_tax` | `utility` | `other`
- `amount` — numeric
- `expense_date` — date
- `description` — text
- `receipt_url` — text, nullable

### `documents`
- `id` — uuid
- `unit_id` — FK → `units`, nullable
- `property_id` — FK → `properties`, nullable
- `tenant_id` — FK → `users`, nullable
- `document_type` — enum: `lease` | `inspection` | `id` | `other`
- `name` — text
- `file_url` — text (Supabase storage path)
- `uploaded_by` — FK → `users`

### `messages`
- `id` — uuid
- `sender_id` — FK → `users`
- `recipient_id` — FK → `users`
- `content` — text
- `read` — boolean, default false

---

## 6. Row Level Security (RLS) — CRITICAL

Supabase requires RLS policies on every table. Get this wrong and tenants can see each other's data.

**Core rules:**
- Admins can read/write everything
- Tenants can only read/write rows tied to their own `user_id`, `tenant_id`, or via their active `lease_id`
- Always check `role` from the `users` table in policies
- Test policies with a tenant account before considering a feature done

---

## 7. Build Order

Follow this exact sequence. Do not skip ahead — each step depends on the previous.

1. Supabase project setup, schema migration, auth configured with admin/tenant roles
2. Property + unit CRUD (admin only) — basic dashboard listing
3. Tenant invite flow + assigning a tenant to a unit
4. Lease creation linked to a unit + tenant
5. Rent payment tracking (manual create + mark-paid + admin confirm flow)
6. Mortgage tracking on property detail page
7. Utility tracking (property and unit level)
8. Tenant dashboard — read-only view of their unit, lease, rent status, utilities
9. Maintenance request submission (tenant) + inbox (admin)
10. Expense tracker (admin only)
11. Document upload + storage (Supabase storage buckets, RLS-aware)
12. Messaging (build last — most complex realtime piece)

**Per-feature workflow:**
1. Schema change first (if needed)
2. Server actions / API route
3. Admin UI
4. Tenant UI (where applicable)
5. RLS policy verification
6. Add fake data, click through end-to-end before moving on

---

## 8. Conventions and Guardrails for the AI Agent

- **Always reference this README's schema.** Do not invent table or column names.
- **Always use server components by default** in Next.js App Router. Only mark `"use client"` when needed (interactivity, hooks).
- **Always include RLS considerations** when generating new tables or queries.
- **Never use color other than greyscale.** No blue buttons, no green success states, no red errors. Use text, icons, and grey shades.
- **Never add libraries without asking.** Especially: no Material UI, no Chakra, no Bootstrap, no Redux.
- **Never build features that are listed as out of scope** (Section 4). If the user requests one, flag that it's out of original scope before building.
- **Prefer simple solutions.** Manual confirmation > automation. CRUD pages > complex workflows. Working > clever.
- **One feature end-to-end before the next.** Do not build all admin pages then realize tenant side doesn't connect.
- **Test with fake data.** Generate seed data scripts when adding new features.

---

## 9. Real-World Context (Important)

This is not a hypothetical project. The portfolio is real:
- **3 properties:** townhouse and a detached house in southeast Brampton (rental); a current home in north Oshawa (no rental income)
- **Detached house:** 4BR upper floor + 2BR basement unit + 1BR basement unit
- **Townhouse:** 3BR with finished basement
- The detached house upper floor is currently vacant and needs to be rented
- The landlord (Manas's father) self-manages and is financially stretched

The app's purpose is operational: help the landlord run the portfolio more easily and surface vacancies, expiring leases, and bleeding cash flow. The first real users will be the landlord and actual tenants — design accordingly.

---

## 10. Initial Seed Data Targets

When building seed scripts, mirror the real portfolio:
- 1 admin user (the landlord)
- 3 properties (townhouse Brampton, detached Brampton, primary residence Oshawa)
- Units: townhouse = 1 unit; detached = 3 units (upper, basement 2BR, basement 1BR); primary residence = 1 unit (no leases)
- A few sample tenants and active leases
- A few past and upcoming rent payments
- One or two open maintenance requests

---

## 11. Running and Testing Locally

Tests and local work use a Supabase running on your own machine, never the project in `.env.local`. This needs Docker (or Colima) and the Supabase CLI.

```sh
supabase start                                       # database, auth, storage, and a mail catcher
sh scripts/with-local-supabase.sh npm run dev        # the app, against the local database
npm test                                             # rent rules, dates, page and action guards
sh scripts/with-local-supabase.sh npm run test:db    # what a tenant can and cannot reach
supabase stop
```

Emails never leave the machine; read them at http://127.0.0.1:54324.

**New or restored Supabase project:** apply every migration, including `009_access_control_hardening.sql`, before anyone signs up or is invited. Without 009, any signed-in tenant can make themselves an admin. Do not run `supabase/seed.sql` there: it creates sample tenants with a published password.

**Updating a hosted project:** run any new files in `supabase/migrations/` in order in the SQL Editor *before* deploying the matching app version. In Authentication settings, turn public sign-up off, and add `https://<your site>/**` to the redirect URLs so invite and password-reset links work.

**Rent reminder emails:** the landlord sends these with the Remind button on overdue rent, at most once a day per payment. Nothing is sent automatically, and the button stays off until both of these are set where the app runs:

- `RESEND_API_KEY`: a key from a [Resend](https://resend.com) account
- `RENT_EMAIL_FROM`: the sender, such as `Rentals <rent@your-domain.ca>`, on a domain verified in Resend

Replies go to the landlord's own email. `scripts/with-local-supabase.sh` never uses these settings, so local work cannot email a tenant. To try reminders locally, set `TEST_EMAIL_URL` to a stand-in server on `http://127.0.0.1`.

**Rent rules:** rent is due on the 1st. A lease that starts or ends mid-month is charged by the day for that month, and a mid-month start is due on the start date.

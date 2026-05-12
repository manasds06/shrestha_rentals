import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createProperty } from "../actions";

export default async function NewPropertyPage() {
  await requireAdmin();

  return (
    <main className="max-w-2xl mx-auto px-6 py-10">
      <div className="mb-8">
        <Link
          href="/dashboard/properties"
          className="text-sm text-accent hover:text-foreground transition-colors"
        >
          &larr; Back to properties
        </Link>
        <h2 className="text-lg font-medium text-foreground mt-4">
          Add property
        </h2>
      </div>

      <form action={createProperty} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-foreground-muted mb-1">
              Address
            </label>
            <input
              name="address"
              type="text"
              required
              className="w-full border border-border rounded-md px-3 py-2 text-sm text-foreground bg-background placeholder:text-accent focus:outline-none focus:border-accent"
              placeholder="123 Main Street"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground-muted mb-1">
              City
            </label>
            <input
              name="city"
              type="text"
              required
              className="w-full border border-border rounded-md px-3 py-2 text-sm text-foreground bg-background placeholder:text-accent focus:outline-none focus:border-accent"
              placeholder="Brampton"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground-muted mb-1">
              Province
            </label>
            <input
              name="province"
              type="text"
              required
              className="w-full border border-border rounded-md px-3 py-2 text-sm text-foreground bg-background placeholder:text-accent focus:outline-none focus:border-accent"
              placeholder="ON"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground-muted mb-1">
              Property type
            </label>
            <select
              name="property_type"
              required
              className="w-full border border-border rounded-md px-3 py-2 text-sm text-foreground bg-background focus:outline-none focus:border-accent"
            >
              <option value="townhouse">Townhouse</option>
              <option value="detached">Detached</option>
              <option value="condo">Condo</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground-muted mb-1">
              Purchase date
            </label>
            <input
              name="purchase_date"
              type="date"
              required
              className="w-full border border-border rounded-md px-3 py-2 text-sm text-foreground bg-background focus:outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground-muted mb-1">
              Purchase price ($)
            </label>
            <input
              name="purchase_price"
              type="number"
              step="0.01"
              required
              className="w-full border border-border rounded-md px-3 py-2 text-sm text-foreground bg-background placeholder:text-accent focus:outline-none focus:border-accent"
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground-muted mb-1">
              Mortgage amount ($)
            </label>
            <input
              name="mortgage_amount"
              type="number"
              step="0.01"
              required
              className="w-full border border-border rounded-md px-3 py-2 text-sm text-foreground bg-background placeholder:text-accent focus:outline-none focus:border-accent"
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground-muted mb-1">
              Mortgage balance ($)
            </label>
            <input
              name="mortgage_balance"
              type="number"
              step="0.01"
              required
              className="w-full border border-border rounded-md px-3 py-2 text-sm text-foreground bg-background placeholder:text-accent focus:outline-none focus:border-accent"
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground-muted mb-1">
              Monthly mortgage payment ($)
            </label>
            <input
              name="monthly_mortgage_payment"
              type="number"
              step="0.01"
              required
              className="w-full border border-border rounded-md px-3 py-2 text-sm text-foreground bg-background placeholder:text-accent focus:outline-none focus:border-accent"
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground-muted mb-1">
              Interest rate (%)
            </label>
            <input
              name="interest_rate"
              type="number"
              step="0.01"
              required
              className="w-full border border-border rounded-md px-3 py-2 text-sm text-foreground bg-background placeholder:text-accent focus:outline-none focus:border-accent"
              placeholder="5.25"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-foreground-muted mb-1">
              Notes
            </label>
            <textarea
              name="notes"
              rows={3}
              className="w-full border border-border rounded-md px-3 py-2 text-sm text-foreground bg-background placeholder:text-accent focus:outline-none focus:border-accent resize-none"
              placeholder="Optional notes about this property"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="text-sm font-medium bg-foreground text-background px-4 py-2 rounded-md hover:bg-foreground-muted transition-colors"
          >
            Create property
          </button>
          <Link
            href="/dashboard/properties"
            className="text-sm text-accent hover:text-foreground transition-colors"
          >
            Cancel
          </Link>
        </div>
      </form>
    </main>
  );
}

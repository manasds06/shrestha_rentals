import Link from "next/link";
import { requireAuth } from "@/lib/auth";

export default async function DashboardPage() {
  const { user, profile } = await requireAuth();
  const isAdmin = profile?.role === "admin";

  return (
    <main className="max-w-5xl mx-auto px-6 py-10">
      <h2 className="text-lg font-medium text-foreground mb-2">Dashboard</h2>
      <p className="text-sm text-foreground-muted mb-8">
        Welcome back, {profile?.full_name || user.email}.
      </p>

      {isAdmin && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            href="/dashboard/properties"
            className="block bg-background border border-border rounded-md p-6 hover:border-accent transition-colors"
          >
            <h3 className="text-sm font-medium text-foreground mb-1">
              Properties
            </h3>
            <p className="text-xs text-foreground-muted">
              Manage properties and units
            </p>
          </Link>
        </div>
      )}

      {!isAdmin && (
        <p className="text-sm text-foreground-muted">
          Tenant dashboard coming soon.
        </p>
      )}
    </main>
  );
}

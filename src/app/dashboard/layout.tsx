import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import SignOutButton from "./sign-out-button";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile } = await requireAuth();
  const isAdmin = profile?.role === "admin";

  return (
    <div className="min-h-screen bg-muted">
      <header className="bg-background border-b border-border">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link
              href="/dashboard"
              className="text-lg font-semibold text-foreground"
            >
              Shrestha Rentals
            </Link>
            <nav className="flex items-center gap-6">
              {isAdmin && (
                <Link
                  href="/dashboard/properties"
                  className="text-sm text-foreground-muted hover:text-foreground transition-colors"
                >
                  Properties
                </Link>
              )}
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-foreground-muted">
              {profile?.full_name || user.email}
              {profile?.role && (
                <span className="ml-2 text-xs text-accent border border-border rounded px-1.5 py-0.5">
                  {profile.role}
                </span>
              )}
            </span>
            <SignOutButton />
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}

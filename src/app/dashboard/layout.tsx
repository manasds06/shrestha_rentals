import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import SignOutButton from "./sign-out-button";
import NavLinks from "./nav-links";

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile } = await requireAuth();
  const isAdmin = profile?.role === "admin";
  const displayName = profile?.full_name || user.email || "";

  return (
    <div style={{ minHeight: "100vh", background: "var(--paper)" }}>
      <header className="topbar">
        <div className="topbar-inner">
          <Link href="/dashboard" className="brand">
            <span className="brand-mark" />
            <span className="brand-name">Shrestha Rentals</span>
          </Link>

          <NavLinks isAdmin={isAdmin} />

          <div className="who">
            <span className="who-name">{displayName}</span>
            {profile?.role && (
              <span className="role-pill">{profile.role}</span>
            )}
            <span className="avatar">{getInitials(displayName)}</span>
            <SignOutButton />
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}

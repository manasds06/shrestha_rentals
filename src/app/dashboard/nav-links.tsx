"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ADMIN_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/dashboard/properties", label: "Properties" },
  { href: "/dashboard/tenants", label: "Tenants" },
  { href: "/dashboard/leases", label: "Leases" },
  { href: "/dashboard/rent", label: "Rent" },
  { href: "/dashboard/maintenance", label: "Maintenance" },
  { href: "/dashboard/expenses", label: "Expenses" },
  { href: "/dashboard/messages", label: "Messages" },
];

const TENANT_LINKS = [
  { href: "/dashboard", label: "Home" },
  { href: "/dashboard/rent", label: "Rent" },
  { href: "/dashboard/unit", label: "My Unit" },
  { href: "/dashboard/maintenance", label: "Maintenance" },
  { href: "/dashboard/messages", label: "Messages" },
];

export default function NavLinks({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const links = isAdmin ? ADMIN_LINKS : TENANT_LINKS;

  return (
    <nav className="nav">
      {links.map((link) => {
        const isActive =
          link.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={isActive ? "active" : ""}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { inviteTenant } from "../actions";
import ActionForm, { type FormResult } from "@/components/ui/ActionForm";

export default async function InviteTenantPage() {
  await requireAdmin();

  async function handleInvite(_previous: FormResult, formData: FormData) {
    "use server";
    return await inviteTenant(formData);
  }

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="page-head">
        <Link href="/dashboard/tenants" className="muted" style={{ fontSize: 13, textDecoration: "none" }}>
          ← Back to tenants
        </Link>
        <h1 className="page-title" style={{ marginTop: 12 }}>Invite tenant</h1>
        <p className="page-sub">The tenant will receive an email with a magic link to set up their account.</p>
      </div>

      <ActionForm action={handleInvite} className="card" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={{ gridColumn: "1 / -1" }}>
            <label htmlFor="full_name">Full name</label>
            <input name="full_name" id="full_name" type="text" required placeholder="John Doe" />
          </div>
          <div>
            <label htmlFor="email">Email</label>
            <input name="email" id="email" type="email" required placeholder="tenant@example.com" />
          </div>
          <div>
            <label htmlFor="phone">Phone</label>
            <input name="phone" id="phone" type="tel" placeholder="(416) 555-0123" />
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button type="submit" className="btn btn-primary">Send invite</button>
          <Link href="/dashboard/tenants" className="btn btn-ghost">Cancel</Link>
        </div>
      </ActionForm>
    </div>
  );
}

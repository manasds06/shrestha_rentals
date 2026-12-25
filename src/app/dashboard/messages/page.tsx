import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { sendMessage, markThreadAsRead } from "./actions";
import MessageForm from "./message-form";
import Pill from "@/components/ui/Pill";

export default async function MessagesPage() {
  const { user, profile } = await requireAuth();
  const isAdmin = profile?.role === "admin";
  const supabase = await createClient();

  if (isAdmin) return <AdminMessagesView userId={user.id} />;
  return <TenantMessagesView userId={user.id} userName={profile?.full_name || user.email} />;
}

async function AdminMessagesView({ userId }: { userId: string }) {
  const supabase = await createClient();

  const { data: tenants } = await supabase
    .from("users")
    .select("id, full_name, email")
    .eq("role", "tenant")
    .order("full_name");

  const { data: allMessages } = await supabase
    .from("messages")
    .select("id, sender_id, recipient_id, content, read, created_at")
    .order("created_at", { ascending: false });

  const tenantThreads = (tenants || []).map((tenant) => {
    const threadMessages = (allMessages || []).filter(
      (m) => (m.sender_id === tenant.id && m.recipient_id === userId) || (m.sender_id === userId && m.recipient_id === tenant.id)
    );
    const unreadCount = threadMessages.filter((m) => m.recipient_id === userId && !m.read).length;
    const lastMessage = threadMessages[0] || null;
    return { ...tenant, unreadCount, lastMessage };
  });

  tenantThreads.sort((a, b) => {
    if (a.unreadCount !== b.unreadCount) return b.unreadCount - a.unreadCount;
    const aTime = a.lastMessage?.created_at || "";
    const bTime = b.lastMessage?.created_at || "";
    return bTime.localeCompare(aTime);
  });

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Your <em>messages</em>.</h1>
      </div>

      {tenantThreads.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 40 }}>
          <p className="muted">No tenants to message.</p>
        </div>
      ) : (
        <div className="tbl-wrap">
          {tenantThreads.map((tenant) => (
            <Link
              key={tenant.id}
              href={`/dashboard/messages/${tenant.id}`}
              style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                padding: "14px 16px", borderBottom: "1px solid var(--rule)",
                textDecoration: "none", color: "var(--ink)", transition: "background 0.15s",
              }}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontWeight: 500, fontSize: 13 }}>{tenant.full_name}</span>
                  {tenant.unreadCount > 0 && <Pill tone="info">{tenant.unreadCount} new</Pill>}
                </div>
                <p className="muted" style={{ fontSize: 12, marginTop: 2 }}>{tenant.email}</p>
                {tenant.lastMessage && (
                  <p className="muted" style={{ fontSize: 12, marginTop: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 400 }}>
                    {tenant.lastMessage.sender_id === tenant.id ? "" : "You: "}
                    {tenant.lastMessage.content}
                  </p>
                )}
              </div>
              {tenant.lastMessage && (
                <span className="mono muted" style={{ fontSize: 11, flexShrink: 0, marginLeft: 16 }}>
                  {new Date(tenant.lastMessage.created_at).toLocaleDateString("en-CA")}
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

async function TenantMessagesView({ userId, userName }: { userId: string; userName: string }) {
  const supabase = await createClient();

  // Tenants cannot read the users table; this returns only an id and a name.
  const { data: landlord } = await supabase.rpc("get_landlord").maybeSingle();
  const admin = landlord as { id: string; full_name: string } | null;

  if (!admin) {
    return (
      <div className="page">
        <h1 className="page-title">Your <em>messages</em>.</h1>
        <div className="card" style={{ textAlign: "center", padding: 40 }}>
          <p className="muted">Messaging is not available at the moment.</p>
        </div>
      </div>
    );
  }

  await markThreadAsRead(admin.id);

  const { data: messages } = await supabase
    .from("messages")
    .select("id, sender_id, content, created_at")
    .or(`and(sender_id.eq.${userId},recipient_id.eq.${admin.id}),and(sender_id.eq.${admin.id},recipient_id.eq.${userId})`)
    .order("created_at", { ascending: true });

  const sendToAdmin = sendMessage.bind(null, admin.id);

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Your <em>messages</em>.</h1>
        <p className="page-sub">Conversation with {admin.full_name}</p>
      </div>

      <div className="card" style={{ marginBottom: 16, padding: 24 }}>
        {!messages || messages.length === 0 ? (
          <p className="muted" style={{ textAlign: "center", padding: 32 }}>No messages yet. Send one below.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, maxHeight: 500, overflowY: "auto" }}>
            {messages.map((msg) => {
              const isSent = msg.sender_id === userId;
              return (
                <div key={msg.id} style={{ display: "flex", flexDirection: "column", alignItems: isSent ? "flex-end" : "flex-start" }}>
                  <div className={isSent ? "msg msg-sent" : "msg msg-recv"}>
                    <p style={{ fontSize: 13, whiteSpace: "pre-wrap" }}>{msg.content}</p>
                  </div>
                  <span className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                    {isSent ? "You" : admin.full_name || "Landlord"} · {new Date(msg.created_at).toLocaleString("en-CA", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <MessageForm action={sendToAdmin} />
    </div>
  );
}

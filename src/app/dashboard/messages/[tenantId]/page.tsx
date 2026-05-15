import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { sendMessage, markThreadAsRead } from "../actions";
import MessageForm from "../message-form";

export default async function AdminConversationPage({
  params,
}: {
  params: Promise<{ tenantId: string }>;
}) {
  const { user } = await requireAdmin();
  const { tenantId } = await params;
  const supabase = await createClient();

  const { data: tenant } = await supabase
    .from("users")
    .select("id, full_name, email, phone")
    .eq("id", tenantId)
    .single();

  if (!tenant) notFound();

  await markThreadAsRead(tenantId);

  const { data: messages } = await supabase
    .from("messages")
    .select("id, sender_id, content, created_at, users:sender_id(full_name)")
    .or(`and(sender_id.eq.${user.id},recipient_id.eq.${tenantId}),and(sender_id.eq.${tenantId},recipient_id.eq.${user.id})`)
    .order("created_at", { ascending: true });

  const sendToTenant = sendMessage.bind(null, tenantId);

  return (
    <div className="page">
      <div className="page-head">
        <Link href="/dashboard/messages" className="muted" style={{ fontSize: 13, textDecoration: "none" }}>← All conversations</Link>
        <h2 className="serif" style={{ fontSize: 24, marginTop: 12, marginBottom: 2 }}>{tenant.full_name}</h2>
        <p className="muted" style={{ fontSize: 13 }}>
          {tenant.email}{tenant.phone && ` · ${tenant.phone}`}
        </p>
      </div>

      <div className="card" style={{ marginBottom: 16, padding: 24 }}>
        {!messages || messages.length === 0 ? (
          <p className="muted" style={{ textAlign: "center", padding: 32 }}>No messages yet. Start the conversation below.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, maxHeight: 500, overflowY: "auto" }}>
            {messages.map((msg) => {
              const isSent = msg.sender_id === user.id;
              const senderData = msg.users as unknown as { full_name: string } | null;
              return (
                <div key={msg.id} style={{ display: "flex", flexDirection: "column", alignItems: isSent ? "flex-end" : "flex-start" }}>
                  <div className={isSent ? "msg msg-sent" : "msg msg-recv"}>
                    <p style={{ fontSize: 13, whiteSpace: "pre-wrap" }}>{msg.content}</p>
                  </div>
                  <span className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                    {senderData?.full_name || "You"} · {new Date(msg.created_at).toLocaleString("en-CA", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <MessageForm action={sendToTenant} />
    </div>
  );
}

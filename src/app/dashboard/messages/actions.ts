"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAuth } from "@/lib/auth";

export async function sendMessage(recipientId: string, formData: FormData) {
  const { user } = await requireAuth();
  const supabase = await createClient();

  const content = (formData.get("content") as string)?.trim();
  if (!content) return;

  const { error } = await supabase.from("messages").insert({
    sender_id: user.id,
    recipient_id: recipientId,
    content,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard/messages");
}

export async function markThreadAsRead(otherUserId: string) {
  const { user } = await requireAuth();
  const supabase = await createClient();

  await supabase
    .from("messages")
    .update({ read: true })
    .eq("sender_id", otherUserId)
    .eq("recipient_id", user.id)
    .eq("read", false);
}

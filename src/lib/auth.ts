import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  role: "admin" | "tenant";
  phone: string | null;
};

export type AuthResult = {
  user: { id: string; email: string };
  profile: Profile | null;
};

export async function requireAuth(): Promise<AuthResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .single();

  return {
    user: { id: user.id, email: user.email ?? "" },
    profile: profile as Profile | null,
  };
}

export async function requireAdmin(): Promise<AuthResult> {
  const auth = await requireAuth();

  if (!auth.profile || auth.profile.role !== "admin") {
    redirect("/dashboard");
  }

  return auth;
}

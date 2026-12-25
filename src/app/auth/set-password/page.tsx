"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Invite links arrive with the session in the URL fragment, which only the
// browser can see. Reset links arrive through /auth/callback, already signed in.
export default function SetPasswordPage() {
  const [supabase] = useState(() => createClient());
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function start() {
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const access_token = hash.get("access_token");
      const refresh_token = hash.get("refresh_token");
      if (hash.size > 0) window.history.replaceState(null, "", window.location.pathname);
      if (access_token && refresh_token) {
        await supabase.auth.setSession({ access_token, refresh_token });
      } else if (hash.get("error")) {
        // An expired link must not fall back to whoever is signed in here
        setReady(true);
        return;
      }
      const { data } = await supabase.auth.getUser();
      setEmail(data.user?.email ?? null);
      setReady(true);
    }
    start();
  }, [supabase]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== repeat) return setError("The passwords do not match.");
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--paper)" }}>
      <div className="card" style={{ width: "100%", maxWidth: 380, padding: 32 }}>
        <h1 className="serif" style={{ fontSize: 22, margin: 0 }}>Choose a password</h1>
        {!ready ? (
          <p className="muted" style={{ marginTop: 16 }}>Checking your link...</p>
        ) : !email ? (
          <p className="muted" style={{ marginTop: 16 }}>
            This link has expired or was already used. Ask your landlord for a new invite, or{" "}
            <Link href="/login" style={{ color: "var(--ink)" }}>go to sign in</Link> to reset your password.
          </p>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 8 }}>
            <p className="muted" style={{ fontSize: 13 }}>For {email}</p>
            <div>
              <label htmlFor="password">New password</label>
              <input id="password" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div>
              <label htmlFor="repeat">Repeat password</label>
              <input id="repeat" type="password" autoComplete="new-password" required value={repeat} onChange={(e) => setRepeat(e.target.value)} />
            </div>
            {error && <p role="alert" style={{ fontSize: 13, fontWeight: 500 }}>{error}</p>}
            <button type="submit" disabled={saving} className="btn btn-primary">{saving ? "Saving..." : "Save password"}</button>
          </form>
        )}
      </div>
    </div>
  );
}

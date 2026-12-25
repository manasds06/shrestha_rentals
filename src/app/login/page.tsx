"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const [notice, setNotice] = useState("");

  // Supabase falls back to the site root, and so to this page, when the
  // set-password address is not on its redirect allow list.
  useEffect(() => {
    if (window.location.hash.includes("access_token=")) {
      window.location.replace(`/auth/set-password${window.location.hash}`);
    }
  }, []);

  async function handleReset() {
    setError("");
    setNotice("");
    if (!email) {
      setError("Enter your email first.");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/auth/set-password`,
    });
    if (error) setError(error.message);
    else setNotice("If that address has an account, a reset link is on its way. Open it in this browser.");
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--paper)",
      }}
    >
      <div className="card" style={{ width: "100%", maxWidth: 380, padding: 32 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
          <span className="brand-mark" />
          <h1 className="serif" style={{ fontSize: 22, margin: 0 }}>
            Shrestha Rentals
          </h1>
        </div>
        <p className="muted" style={{ fontSize: 13, marginBottom: 28 }}>
          Sign in to your account
        </p>

        <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p
              style={{
                fontSize: 13,
                padding: "8px 12px",
                background: "var(--bad-wash)",
                color: "var(--bad)",
                borderRadius: 8,
                border: "1px solid var(--bad)",
              }}
            >
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: "100%" }}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
          <button type="button" onClick={handleReset} className="btn btn-ghost" style={{ width: "100%" }}>
            Forgot password
          </button>
          {notice && <p role="status" className="muted" style={{ fontSize: 13 }}>{notice}</p>}
        </form>
      </div>
    </div>
  );
}

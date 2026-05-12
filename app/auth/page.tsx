"use client";

import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Field } from "@/components/Field";
import { getSupabase } from "@/lib/supabase";

export default function AuthPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    const supabase = getSupabase();
    const response =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { data: { display_name: email.split("@")[0] } } });

    if (response.error) {
      setError(response.error.message);
      return;
    }

    setMessage(mode === "login" ? "Logged in. Redirecting..." : "Account created. Check your email if confirmation is enabled.");
    if (mode === "login") window.location.href = "/my-brackets";
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-md px-4 py-16">
        <form onSubmit={submit} className="rounded border border-slate-200 bg-white p-6 shadow-panel">
          <h1 className="text-2xl font-black text-ink">{mode === "login" ? "Log in" : "Create account"}</h1>
          <div className="mt-6 space-y-4">
            <Field label="Email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <Field label="Password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} required />
          </div>
          {error ? <p className="mt-4 rounded bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p> : null}
          {message ? <p className="mt-4 rounded bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">{message}</p> : null}
          <button className="mt-6 w-full rounded bg-ink px-4 py-3 font-black text-white hover:bg-field">{mode === "login" ? "Log in" : "Sign up"}</button>
          <button type="button" onClick={() => setMode(mode === "login" ? "signup" : "login")} className="mt-4 w-full text-sm font-bold text-slate-600 hover:text-ink">
            {mode === "login" ? "Need an account? Sign up" : "Already have an account? Log in"}
          </button>
        </form>
      </div>
    </AppShell>
  );
}

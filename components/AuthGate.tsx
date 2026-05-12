"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [configError, setConfigError] = useState("");

  useEffect(() => {
    try {
      const supabase = getSupabase();
      supabase.auth.getUser().then(({ data }) => setUser(data.user));
    } catch (caught) {
      setConfigError(caught instanceof Error ? caught.message : "Supabase is not configured.");
      setUser(null);
    }
  }, []);

  if (user === undefined) {
    return <div className="p-8 text-center text-slate-600">Checking session...</div>;
  }

  if (configError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded border border-amber-200 bg-white p-8 shadow-panel">
          <h1 className="text-2xl font-black text-ink">Supabase setup required</h1>
          <p className="mt-3 text-slate-600">{configError}</p>
          <p className="mt-3 text-sm text-slate-500">Copy `.env.example` to `.env.local`, add your project URL and anon key, then restart the dev server.</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded border border-slate-200 bg-white p-8 shadow-panel">
          <h1 className="text-2xl font-black text-ink">Log in required</h1>
          <p className="mt-3 text-slate-600">You can browse pools, but you must be logged in to create or submit a bracket.</p>
          <Link href="/auth" className="mt-6 inline-flex rounded bg-score px-5 py-3 font-bold text-ink hover:bg-emerald-300">
            Sign up or log in
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

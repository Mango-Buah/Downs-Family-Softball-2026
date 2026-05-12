"use client";

import Link from "next/link";
import { Trophy } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    try {
      const supabase = getSupabase();
      supabase.auth.getUser().then(({ data }) => setUser(data.user));
      const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
      return () => data.subscription.unsubscribe();
    } catch {
      setUser(null);
    }
  }, []);

  async function signOut() {
    try {
      const supabase = getSupabase();
      await supabase.auth.signOut();
    } catch {
      // Missing local env vars mean there is no active Supabase session to end.
    }
    window.location.href = "/";
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200/80 bg-white/85 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3 font-black tracking-tight text-ink">
            <span className="grid h-10 w-10 place-items-center rounded bg-ink text-score">
              <Trophy size={22} />
            </span>
            BracketPool
          </Link>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Link className="hidden rounded px-3 py-2 text-slate-700 hover:bg-slate-100 sm:block" href="/my-brackets">
              My Brackets
            </Link>
            {user ? (
              <button onClick={signOut} className="rounded bg-ink px-4 py-2 text-white hover:bg-field">
                Log out
              </button>
            ) : (
              <Link className="rounded bg-ink px-4 py-2 text-white hover:bg-field" href="/auth">
                Log in
              </Link>
            )}
          </div>
        </nav>
      </header>
      <main>{children}</main>
    </div>
  );
}

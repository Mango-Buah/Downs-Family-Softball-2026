"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { AuthGate } from "@/components/AuthGate";
import { getSupabase } from "@/lib/supabase";
import type { Pool } from "@/lib/types";

type Membership = { pool_id: string; role: string; pools: Pool | null };

export default function MyBracketsPage() {
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const supabase = getSupabase();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const { data } = await supabase.from("pool_members").select("pool_id, role, pools(*)").eq("user_id", auth.user.id);
      setMemberships((data as unknown as Membership[]) ?? []);
      setLoading(false);
    }
    load();
  }, []);

  return (
    <AppShell>
      <AuthGate>
        <div className="mx-auto max-w-5xl px-4 py-10">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-black text-ink">My Brackets</h1>
            <Link href="/join" className="rounded bg-ink px-4 py-2 font-bold text-white">Join Pool</Link>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {loading ? <p className="text-slate-600">Loading...</p> : null}
            {memberships.map((membership) => membership.pools && (
              <Link key={membership.pool_id} href={`/pools/${membership.pool_id}`} className="rounded border border-slate-200 bg-white p-5 shadow-panel hover:border-score">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-black text-ink">{membership.pools.name}</h2>
                    <p className="mt-2 text-sm text-slate-600">Invite code: {membership.pools.invite_code}</p>
                  </div>
                  <span className="rounded bg-slate-100 px-2 py-1 text-xs font-black uppercase text-slate-600">{membership.role}</span>
                </div>
              </Link>
            ))}
            {!loading && !memberships.length ? <p className="rounded border border-slate-200 bg-white p-5 text-slate-600">You have not joined any pools yet.</p> : null}
          </div>
        </div>
      </AuthGate>
    </AppShell>
  );
}

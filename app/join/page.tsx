"use client";

import { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { AuthGate } from "@/components/AuthGate";
import { Field } from "@/components/Field";
import { getSupabase } from "@/lib/supabase";
import type { Pool, Team } from "@/lib/types";

export default function JoinPage() {
  const [inviteCode, setInviteCode] = useState("");
  const [password, setPassword] = useState("");
  const [pool, setPool] = useState<Pool | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [error, setError] = useState("");

  async function findPool(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setPool(null);
    const supabase = getSupabase();
    const { data, error: lookupError } = await supabase.from("pools").select("*").eq("invite_code", inviteCode.trim().toUpperCase()).maybeSingle();

    if (lookupError || !data) {
      setError("Invalid invite code.");
      return;
    }

    const found = data as Pool;
    if (found.password && found.password !== password) {
      setError("Pool password does not match.");
      return;
    }

    const { data: teamRows } = await supabase.from("teams").select("*").eq("pool_id", found.id).order("seed");
    setPool(found);
    setTeams((teamRows as Team[]) ?? []);
  }

  async function joinPool() {
    if (!pool) return;
    const supabase = getSupabase();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setError("You must be logged in to join a pool.");
      return;
    }
    const { error: joinError } = await supabase
      .from("pool_members")
      .upsert({ pool_id: pool.id, user_id: auth.user.id, role: "participant" }, { onConflict: "pool_id,user_id", ignoreDuplicates: true });
    if (joinError) {
      setError(joinError.message);
      return;
    }
    window.location.href = `/pools/${pool.id}`;
  }

  return (
    <AppShell>
      <AuthGate>
        <div className="mx-auto max-w-3xl px-4 py-10">
          <form onSubmit={findPool} className="rounded border border-slate-200 bg-white p-6 shadow-panel">
            <h1 className="text-3xl font-black text-ink">Join Pool</h1>
            <p className="mt-2 text-slate-600">Enter an invite code to preview all 64 teams and join the bracket pool.</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Field label="Invite code" value={inviteCode} onChange={(event) => setInviteCode(event.target.value.toUpperCase())} required />
              <Field label="Password, if required" value={password} onChange={(event) => setPassword(event.target.value)} />
            </div>
            {error ? <p className="mt-4 rounded bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p> : null}
            <button className="mt-6 rounded bg-ink px-5 py-3 font-black text-white">Find Pool</button>
          </form>

          {pool ? (
            <div className="mt-6 rounded border border-slate-200 bg-white p-6 shadow-panel">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-2xl font-black text-ink">{pool.name}</h2>
                  <p className="mt-1 text-sm text-slate-600">{teams.length} teams loaded across 16 groups</p>
                </div>
                <button onClick={joinPool} className="rounded bg-score px-5 py-3 font-black text-ink hover:bg-emerald-300">
                  Join and Fill Bracket
                </button>
              </div>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {teams.map((team) => (
                  <div key={team.id} className="flex items-center justify-between rounded border border-slate-200 px-3 py-2 text-sm">
                    <span className="font-bold text-slate-800">{team.name}</span>
                    <span className="text-slate-500">#{team.seed}</span>
                  </div>
                ))}
              </div>
              <Link href={`/pools/${pool.id}`} className="mt-4 inline-block text-sm font-bold text-slate-600 hover:text-ink">
                Already joined? Open this pool
              </Link>
            </div>
          ) : null}
        </div>
      </AuthGate>
    </AppShell>
  );
}

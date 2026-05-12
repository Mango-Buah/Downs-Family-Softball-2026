"use client";

import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { AuthGate } from "@/components/AuthGate";
import { Field } from "@/components/Field";
import { GROUP_SIZE, makeInviteCode, TOTAL_TEAMS } from "@/lib/bracket";
import { getSupabase } from "@/lib/supabase";

const defaultTeams = Array.from({ length: TOTAL_TEAMS }, (_, index) => `Team ${index + 1}`);

export default function CreatePoolPage() {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [deadline, setDeadline] = useState("");
  const [teams, setTeams] = useState(defaultTeams);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function createPool(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const supabase = getSupabase();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setError("You must be logged in to create a pool.");
      setLoading(false);
      return;
    }

    const inviteCode = makeInviteCode();
    const { data: pool, error: poolError } = await supabase
      .from("pools")
      .insert({
        name,
        password: password || null,
        invite_code: inviteCode,
        lock_deadline: deadline ? new Date(deadline).toISOString() : null,
        admin_id: auth.user.id
      })
      .select()
      .single();

    if (poolError || !pool) {
      setError(poolError?.message ?? "Pool could not be created.");
      setLoading(false);
      return;
    }

    const cleanTeams = teams.map((team) => team.trim()).filter(Boolean);
    if (cleanTeams.length !== TOTAL_TEAMS) {
      setError(`Enter all ${TOTAL_TEAMS} team names.`);
      setLoading(false);
      return;
    }

    const { error: teamsError } = await supabase.from("teams").insert(cleanTeams.map((team, index) => ({ pool_id: pool.id, seed: index + 1, name: team })));
    const { error: memberError } = await supabase.from("pool_members").insert({ pool_id: pool.id, user_id: auth.user.id, role: "admin" });

    if (teamsError || memberError) {
      setError(teamsError?.message ?? memberError?.message ?? "Pool setup failed.");
      setLoading(false);
      return;
    }

    window.location.href = `/pools/${pool.id}/admin`;
  }

  return (
    <AppShell>
      <AuthGate>
        <div className="mx-auto max-w-5xl px-4 py-10">
          <form onSubmit={createPool} className="rounded border border-slate-200 bg-white p-6 shadow-panel">
            <h1 className="text-3xl font-black text-ink">Create Pool</h1>
            <p className="mt-2 text-slate-600">Set the pool rules, add 64 teams across 16 four-team groups, and share the invite code after creation.</p>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <Field label="Pool name" value={name} onChange={(event) => setName(event.target.value)} required />
              <Field label="Optional password" value={password} onChange={(event) => setPassword(event.target.value)} />
              <Field label="Lock deadline" type="datetime-local" value={deadline} onChange={(event) => setDeadline(event.target.value)} />
            </div>
            <h2 className="mt-8 text-lg font-black text-ink">Teams</h2>
            <div className="mt-4 grid gap-5 lg:grid-cols-2">
              {Array.from({ length: TOTAL_TEAMS / GROUP_SIZE }, (_, groupIndex) => (
                <section key={groupIndex} className="rounded border border-slate-200 bg-slate-50 p-3">
                  <h3 className="mb-3 text-sm font-black uppercase tracking-wide text-slate-500">Group {groupIndex + 1}</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {Array.from({ length: GROUP_SIZE }, (_, teamOffset) => {
                      const teamIndex = groupIndex * GROUP_SIZE + teamOffset;
                      return (
                        <Field
                          key={teamIndex}
                          label={`Team ${teamOffset + 1}`}
                          value={teams[teamIndex]}
                          onChange={(event) => {
                            const next = [...teams];
                            next[teamIndex] = event.target.value;
                            setTeams(next);
                          }}
                          required
                        />
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
            {error ? <p className="mt-4 rounded bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p> : null}
            <button disabled={loading} className="mt-6 rounded bg-score px-5 py-3 font-black text-ink hover:bg-emerald-300 disabled:opacity-60">
              {loading ? "Creating..." : "Create Pool"}
            </button>
          </form>
        </div>
      </AuthGate>
    </AppShell>
  );
}

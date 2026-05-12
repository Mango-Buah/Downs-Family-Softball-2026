"use client";

import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { AuthGate } from "@/components/AuthGate";
import { AdminPanel } from "@/components/AdminPanel";
import { TOTAL_TEAMS } from "@/lib/bracket";
import { getSupabase } from "@/lib/supabase";
import type { ActualResult, Bracket, Pick, Pool, Team } from "@/lib/types";

export function AdminClient({ poolId }: { poolId: string }) {
  const [pool, setPool] = useState<Pool | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [actualResults, setActualResults] = useState<ActualResult[]>([]);
  const [brackets, setBrackets] = useState<Bracket[]>([]);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [allowed, setAllowed] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const supabase = getSupabase();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;
    const [{ data: poolData }, { data: teamData }, { data: resultData }, { data: bracketData }] = await Promise.all([
      supabase.from("pools").select("*").eq("id", poolId).single(),
      supabase.from("teams").select("*").eq("pool_id", poolId).order("seed"),
      supabase.from("actual_results").select("*").eq("pool_id", poolId),
      supabase.from("brackets").select("*").eq("pool_id", poolId).eq("status", "submitted")
    ]);
    const poolRow = poolData as Pool;
    setPool(poolRow);
    setAllowed(poolRow?.admin_id === auth.user.id);
    setTeams((teamData as Team[]) ?? []);
    setActualResults((resultData as ActualResult[]) ?? []);
    setBrackets((bracketData as Bracket[]) ?? []);
    const ids = ((bracketData as Bracket[]) ?? []).map((bracket) => bracket.id);
    if (ids.length) {
      const { data: pickData } = await supabase.from("bracket_picks").select("*").in("bracket_id", ids);
      setPicks((pickData as Pick[]) ?? []);
    } else {
      setPicks([]);
    }
    setLoading(false);
  }, [poolId]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveTeams(nextTeams: Team[]) {
    const supabase = getSupabase();
    const updates = await Promise.all(
      nextTeams.map((team) =>
        supabase
          .from("teams")
          .update({ name: team.name, logo_url: team.logo_url?.trim() || null })
          .eq("id", team.id)
      )
    );
    const updateError = updates.find((result) => result.error)?.error;
    if (updateError) throw updateError;
    await load();
  }

  async function addMissingTeams() {
    const supabase = getSupabase();
    const existingSeeds = new Set(teams.map((team) => team.seed));
    const missingTeams = Array.from({ length: TOTAL_TEAMS }, (_, index) => index + 1)
      .filter((seed) => !existingSeeds.has(seed))
      .map((seed) => ({ pool_id: poolId, seed, name: `Team ${seed}` }));

    if (missingTeams.length) {
      const { error } = await supabase.from("teams").insert(missingTeams);
      if (error) throw error;
    }
    await load();
  }

  async function saveDeadline(deadline: string | null) {
    const supabase = getSupabase();
    const { error } = await supabase.from("pools").update({ lock_deadline: deadline }).eq("id", poolId);
    if (error) throw error;
    await load();
  }

  async function saveResults(results: ActualResult[]) {
    const supabase = getSupabase();
    const { error: deleteError } = await supabase.from("actual_results").delete().eq("pool_id", poolId);
    if (deleteError) throw deleteError;
    if (results.length) {
      const { error: insertError } = await supabase.from("actual_results").insert(results.map((result) => ({ ...result, pool_id: poolId })));
      if (insertError) throw insertError;
    }
    await load();
  }

  return (
    <AppShell>
      <AuthGate>
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {loading ? <p className="text-slate-600">Loading admin panel...</p> : null}
          {!loading && !allowed ? <p className="rounded border border-red-200 bg-red-50 p-4 font-semibold text-red-700">Only the pool admin can access this page.</p> : null}
          {!loading && allowed && pool ? (
            <AdminPanel
              teams={teams}
              lockDeadline={pool.lock_deadline}
              actualResults={actualResults}
              submittedBrackets={brackets}
              allPicks={picks}
              onSaveTeams={saveTeams}
              onAddMissingTeams={addMissingTeams}
              onSaveDeadline={saveDeadline}
              onSaveResults={saveResults}
            />
          ) : null}
        </div>
      </AuthGate>
    </AppShell>
  );
}

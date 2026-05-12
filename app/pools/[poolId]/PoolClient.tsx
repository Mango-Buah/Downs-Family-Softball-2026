"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Settings } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AuthGate } from "@/components/AuthGate";
import { BracketBuilder } from "@/components/BracketBuilder";
import { Leaderboard } from "@/components/Leaderboard";
import { championPickName, isLocked, scoreBracket, TOTAL_TEAMS } from "@/lib/bracket";
import { getSupabase } from "@/lib/supabase";
import type { ActualResult, Bracket, LeaderboardEntry, Pick, Pool, Profile, Team } from "@/lib/types";

function errorMessage(caught: unknown) {
  if (caught instanceof Error) return caught.message;
  if (caught && typeof caught === "object" && "message" in caught) {
    const message = (caught as { message?: unknown }).message;
    if (typeof message === "string") return message;
  }
  return "Unable to save bracket.";
}

export function PoolClient({ poolId }: { poolId: string }) {
  const [pool, setPool] = useState<Pool | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [bracket, setBracket] = useState<Bracket | null>(null);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [actualResults, setActualResults] = useState<ActualResult[]>([]);
  const [allBrackets, setAllBrackets] = useState<Bracket[]>([]);
  const [allPicks, setAllPicks] = useState<Pick[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [userId, setUserId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const supabase = getSupabase();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;
    setUserId(auth.user.id);

    const [{ data: poolData }, { data: teamData }, { data: resultData }, { data: bracketData }, { data: bracketRows }] = await Promise.all([
      supabase.from("pools").select("*").eq("id", poolId).single(),
      supabase.from("teams").select("*").eq("pool_id", poolId).order("seed"),
      supabase.from("actual_results").select("*").eq("pool_id", poolId),
      supabase.from("brackets").select("*").eq("pool_id", poolId).eq("user_id", auth.user.id).maybeSingle(),
      supabase.from("brackets").select("*").eq("pool_id", poolId)
    ]);

    setPool(poolData as Pool);
    setTeams((teamData as Team[]) ?? []);
    setActualResults((resultData as ActualResult[]) ?? []);
    setBracket((bracketData as Bracket) ?? null);
    setAllBrackets((bracketRows as Bracket[]) ?? []);

    const bracketIds = ((bracketRows as Bracket[]) ?? []).map((row) => row.id);
    if (bracketIds.length) {
      const userIds = ((bracketRows as Bracket[]) ?? []).map((row) => row.user_id);
      const [{ data: pickRows }, { data: profileRows }] = await Promise.all([
        supabase.from("bracket_picks").select("*").in("bracket_id", bracketIds),
        supabase.from("profiles").select("*").in("id", userIds)
      ]);
      setAllPicks((pickRows as Pick[]) ?? []);
      setProfiles((profileRows as Profile[]) ?? []);
    } else {
      setAllPicks([]);
      setProfiles([]);
    }

    if (bracketData?.id) {
      const { data: myPicks } = await supabase.from("bracket_picks").select("*").eq("bracket_id", bracketData.id);
      setPicks((myPicks as Pick[]) ?? []);
    }
  }, [poolId]);

  useEffect(() => {
    load();
  }, [load]);

  const locked = isLocked(pool?.lock_deadline ?? null);
  const isAdmin = pool?.admin_id === userId;

  const leaderboard = useMemo<LeaderboardEntry[]>(() => {
    return allBrackets.map((row) => {
      const rowPicks = allPicks.filter((pick) => pick.bracket_id === row.id);
      const profile = profiles.find((item) => item.id === row.user_id);
      return {
        userId: row.user_id,
        name: profile?.display_name || profile?.email || row.user_id.slice(0, 8),
        status: row.status,
        score: scoreBracket(rowPicks, actualResults),
        championPick: championPickName(rowPicks, teams)
      };
    });
  }, [actualResults, allBrackets, allPicks, profiles, teams]);

  async function ensureBracket() {
    const supabase = getSupabase();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) throw new Error("You must be logged in.");
    const { error: membershipError } = await supabase
      .from("pool_members")
      .upsert({ pool_id: poolId, user_id: auth.user.id, role: isAdmin ? "admin" : "participant" }, { onConflict: "pool_id,user_id" });
    if (membershipError) throw membershipError;
    if (bracket) return bracket;
    const { data, error: insertError } = await supabase.from("brackets").insert({ pool_id: poolId, user_id: auth.user.id, status: "draft" }).select().single();
    if (insertError) throw insertError;
    setBracket(data as Bracket);
    return data as Bracket;
  }

  async function savePicks(status: "draft" | "submitted") {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      if (locked) throw new Error("This pool is locked. Picks are read-only.");
      const supabase = getSupabase();
      const row = await ensureBracket();
      const { error: deleteError } = await supabase.from("bracket_picks").delete().eq("bracket_id", row.id);
      if (deleteError) throw deleteError;
      if (picks.length) {
        const { error: insertError } = await supabase.from("bracket_picks").insert(
          picks.map((pick) => ({
            bracket_id: row.id,
            pool_id: poolId,
            round: pick.round,
            matchup_index: pick.matchup_index,
            winner_team_id: pick.winner_team_id
          }))
        );
        if (insertError) throw insertError;
      }
      const { error: updateError } = await supabase
        .from("brackets")
        .update({ status, submitted_at: status === "submitted" ? new Date().toISOString() : row.submitted_at })
        .eq("id", row.id);
      if (updateError) throw updateError;
      setMessage(status === "submitted" ? "Bracket submitted." : "Draft saved.");
      await load();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell>
      <AuthGate>
        <div className="w-full space-y-4 px-3 py-4 sm:px-4 lg:px-5">
          <div className="flex flex-col gap-4 rounded border border-slate-200 bg-white p-5 shadow-panel sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-black text-ink">{pool?.name ?? "Pool"}</h1>
              <p className="mt-1 text-sm text-slate-600">
                Invite code: <span className="font-black text-ink">{pool?.invite_code}</span>
                {pool?.lock_deadline ? ` · Locks ${new Date(pool.lock_deadline).toLocaleString()}` : " · No lock deadline set"}
              </p>
            </div>
            {isAdmin ? (
              <Link href={`/pools/${poolId}/admin`} className="inline-flex items-center gap-2 rounded bg-ink px-4 py-2 font-bold text-white">
                <Settings size={16} /> Admin
              </Link>
            ) : null}
          </div>
          {error ? <p className="rounded bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p> : null}
          {message ? <p className="rounded bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">{message}</p> : null}
          {teams.length < TOTAL_TEAMS ? (
            <div className="rounded border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-800">
              This pool currently has {teams.length} of {TOTAL_TEAMS} teams, so only {teams.length} teams are selectable. {isAdmin ? "Open Admin and use Add Missing Teams to upgrade this pool." : "Ask the pool admin to add the missing teams."}
            </div>
          ) : null}
          <BracketBuilder
            teams={teams}
            picks={picks}
            readOnly={locked}
            saving={saving}
            submitted={bracket?.status === "submitted"}
            onChange={setPicks}
            onSave={() => savePicks("draft")}
            onSubmit={() => savePicks("submitted")}
          />
          <Leaderboard entries={leaderboard} />
        </div>
      </AuthGate>
    </AppShell>
  );
}

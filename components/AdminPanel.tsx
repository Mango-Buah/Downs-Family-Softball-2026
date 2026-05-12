"use client";

import { useEffect, useMemo, useState } from "react";
import { PlusCircle, ShieldCheck } from "lucide-react";
import { getRoundMatchups, GROUP_SIZE, pickKey, ROUND_NAMES, TOTAL_TEAMS } from "@/lib/bracket";
import type { ActualResult, Bracket, Pick, Team } from "@/lib/types";
import { Field } from "@/components/Field";

type Props = {
  teams: Team[];
  lockDeadline: string | null;
  actualResults: ActualResult[];
  submittedBrackets: Bracket[];
  allPicks: Pick[];
  onSaveTeams: (teams: Team[]) => Promise<void>;
  onAddMissingTeams: () => Promise<void>;
  onSaveDeadline: (deadline: string | null) => Promise<void>;
  onSaveResults: (results: ActualResult[]) => Promise<void>;
};

export function AdminPanel({ teams, lockDeadline, actualResults, submittedBrackets, allPicks, onSaveTeams, onAddMissingTeams, onSaveDeadline, onSaveResults }: Props) {
  const [teamDrafts, setTeamDrafts] = useState(teams);
  const [deadline, setDeadline] = useState(lockDeadline ? lockDeadline.slice(0, 16) : "");
  const [results, setResults] = useState(actualResults);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const resultPicks = useMemo(
    () => results.map((result) => ({ round: result.round, matchup_index: result.matchup_index, winner_team_id: result.winner_team_id })),
    [results]
  );

  useEffect(() => {
    setTeamDrafts(teams);
  }, [teams]);

  useEffect(() => {
    setDeadline(lockDeadline ? lockDeadline.slice(0, 16) : "");
  }, [lockDeadline]);

  useEffect(() => {
    setResults(actualResults);
  }, [actualResults]);

  function setResult(round: number, matchupIndex: number, winnerTeamId: string) {
    setResults((current) => [
      ...current.filter((result) => pickKey(result.round, result.matchup_index) !== pickKey(round, matchupIndex)),
      { round, matchup_index: matchupIndex, winner_team_id: winnerTeamId }
    ]);
  }

  async function wrapSave(action: () => Promise<void>) {
    setMessage("");
    setError("");
    try {
      await action();
      setMessage("Saved.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to save changes.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded border border-slate-200 bg-white p-4 shadow-panel">
        <h2 className="flex items-center gap-2 text-xl font-black text-ink">
          <ShieldCheck size={22} /> Admin Panel
        </h2>
        <p className="mt-1 text-sm text-slate-600">Manage teams, lock deadline, official winners, and submissions.</p>
        {message ? <p className="mt-3 rounded bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-700">{message}</p> : null}
        {error ? <p className="mt-3 rounded bg-red-50 px-3 py-2 text-sm font-bold text-red-700">{error}</p> : null}
      </div>

      <section className="rounded border border-slate-200 bg-white p-4 shadow-panel">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-black text-ink">Teams</h3>
            <p className="mt-1 text-sm text-slate-600">{teamDrafts.length} of {TOTAL_TEAMS} teams in this pool.</p>
          </div>
          {teamDrafts.length < TOTAL_TEAMS ? (
            <button onClick={() => wrapSave(onAddMissingTeams)} className="inline-flex items-center gap-2 rounded bg-score px-4 py-2 font-black text-ink hover:bg-emerald-300">
              <PlusCircle size={18} /> Add Missing Teams
            </button>
          ) : null}
        </div>
        {teamDrafts.length < TOTAL_TEAMS ? (
          <p className="mt-4 rounded bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800">
            This pool was created before the 64-team format. Add the missing teams, then rename them below.
          </p>
        ) : null}
        <div className="mt-4 grid gap-5 lg:grid-cols-2">
          {Array.from({ length: Math.ceil(teamDrafts.length / GROUP_SIZE) }, (_, groupIndex) => (
            <section key={groupIndex} className="rounded border border-slate-200 bg-slate-50 p-3">
              <h4 className="mb-3 text-sm font-black uppercase tracking-wide text-slate-500">Group {groupIndex + 1}</h4>
              <div className="grid gap-3 sm:grid-cols-2">
                {teamDrafts.slice(groupIndex * GROUP_SIZE, groupIndex * GROUP_SIZE + GROUP_SIZE).map((team, index) => {
                  const draftIndex = groupIndex * GROUP_SIZE + index;
                  return (
                    <div key={team.id} className="space-y-2">
                      <Field
                        label={`Team ${index + 1}`}
                        value={team.name}
                        onChange={(event) => {
                          const next = [...teamDrafts];
                          next[draftIndex] = { ...team, name: event.target.value };
                          setTeamDrafts(next);
                        }}
                      />
                      <Field
                        label="Logo URL"
                        value={team.logo_url ?? ""}
                        placeholder="https://..."
                        onChange={(event) => {
                          const next = [...teamDrafts];
                          next[draftIndex] = { ...team, logo_url: event.target.value };
                          setTeamDrafts(next);
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
        <button onClick={() => wrapSave(() => onSaveTeams(teamDrafts))} className="mt-4 rounded bg-ink px-4 py-2 font-bold text-white">
          Save Teams
        </button>
      </section>

      <section className="rounded border border-slate-200 bg-white p-4 shadow-panel">
        <h3 className="font-black text-ink">Lock Deadline</h3>
        <div className="mt-4 max-w-sm">
          <Field label="Deadline" type="datetime-local" value={deadline} onChange={(event) => setDeadline(event.target.value)} />
        </div>
        <button onClick={() => wrapSave(() => onSaveDeadline(deadline ? new Date(deadline).toISOString() : null))} className="mt-4 rounded bg-ink px-4 py-2 font-bold text-white">
          Save Deadline
        </button>
      </section>

      <section className="rounded border border-slate-200 bg-white p-4 shadow-panel">
        <h3 className="font-black text-ink">Official Results</h3>
        <div className="bracket-scroll mt-4 overflow-x-auto">
          <div className="grid min-w-[1000px] grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((round) => (
              <div key={round} className="space-y-3">
                <h4 className="text-sm font-black uppercase text-slate-500">{ROUND_NAMES[round]}</h4>
                {getRoundMatchups(teams, resultPicks, round).map((matchup) => (
                  <div key={matchup.matchupIndex} className="rounded border border-slate-200 bg-slate-50 p-2">
                    {(matchup.round === 1 || matchup.round === 3 ? matchup.teams ?? [] : [matchup.teamA, matchup.teamB]).map((team, index) => (
                      <button
                        key={team?.id ?? `${round}-${matchup.matchupIndex}-${index}`}
                        disabled={!team}
                        onClick={() => team && setResult(round, matchup.matchupIndex, team.id)}
                        className={`mb-1 block h-10 w-full rounded px-3 text-left text-sm font-bold last:mb-0 ${
                          team?.id === results.find((result) => result.round === round && result.matchup_index === matchup.matchupIndex)?.winner_team_id
                            ? "bg-score text-ink"
                            : "bg-white text-slate-700"
                        }`}
                      >
                        {team?.name ?? "Winner TBD"}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
        <button onClick={() => wrapSave(() => onSaveResults(results))} className="mt-4 rounded bg-ink px-4 py-2 font-bold text-white">
          Save Results
        </button>
      </section>

      <section className="rounded border border-slate-200 bg-white p-4 shadow-panel">
        <h3 className="font-black text-ink">Submitted Brackets</h3>
        <div className="mt-3 divide-y divide-slate-100">
          {submittedBrackets.map((bracket) => (
            <div key={bracket.id} className="flex items-center justify-between py-3 text-sm">
              <span className="font-bold text-slate-800">{bracket.user_id}</span>
              <span className="text-slate-500">{allPicks.filter((pick) => pick.bracket_id === bracket.id).length} picks</span>
            </div>
          ))}
          {!submittedBrackets.length ? <p className="py-4 text-sm text-slate-500">No submitted brackets yet.</p> : null}
        </div>
      </section>
    </div>
  );
}

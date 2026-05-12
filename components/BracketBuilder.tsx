"use client";

import { clsx } from "clsx";
import { Crown, Lock, Save, Send } from "lucide-react";
import { canSubmitBracket, clearDependentPicks, getRoundMatchups, pickKey, ROUND_NAMES, TOTAL_MATCHUPS } from "@/lib/bracket";
import type { MatchupSlot, Pick, Team } from "@/lib/types";

type Props = {
  teams: Team[];
  picks: Pick[];
  readOnly?: boolean;
  saving?: boolean;
  submitted?: boolean;
  onChange?: (picks: Pick[]) => void;
  onSave?: () => void;
  onSubmit?: () => void;
};

type DisplaySeedSlot = {
  key: string;
  seed: number;
  team?: Team;
};

function teamLogoRound(round: number) {
  if (round >= 1 && round <= 4) return "h-10 w-10";
  return "";
}

export function BracketBuilder({ teams, picks, readOnly, saving, submitted, onChange, onSave, onSubmit }: Props) {
  const pickMap = new Map(picks.map((pick) => [pickKey(pick.round, pick.matchup_index), pick.winner_team_id]));
  const complete = canSubmitBracket(picks);
  const groupRound = getRoundMatchups(teams, picks, 1);
  const secondRound = getRoundMatchups(teams, picks, 2);
  const sideFinals = getRoundMatchups(teams, picks, 3);
  const championship = getRoundMatchups(teams, picks, 4)[0];
  const secondRoundTopOffsets = ["top-[24px]", "top-[166px]", "top-[308px]", "top-[450px]"];

  function selectWinner(round: number, matchupIndex: number, winnerTeamId: string) {
    if (readOnly || !onChange) return;
    const withoutThisAndDependents = clearDependentPicks(
      picks.filter((pick) => pickKey(pick.round, pick.matchup_index) !== pickKey(round, matchupIndex)),
      round,
      matchupIndex
    );
    onChange([...withoutThisAndDependents, { round, matchup_index: matchupIndex, winner_team_id: winnerTeamId }]);
  }

  function displaySeedSlots(matchup: MatchupSlot): DisplaySeedSlot[] {
    const slotTeams = matchup.teams?.length ? matchup.teams : [matchup.teamA, matchup.teamB].filter((team): team is Team => Boolean(team));
    if (matchup.round !== 1) {
      const teams = matchup.round === 3 ? matchup.teams ?? [] : [matchup.teamA, matchup.teamB];
      return teams.map((team, index) => ({
        key: team?.id ?? `${matchup.round}-${matchup.matchupIndex}-${index}`,
        seed: team?.seed ?? 0,
        team
      }));
    }

    const groupSeedStart = matchup.matchupIndex * 4 + 1;
    return [0, 3, 1, 2].map((offset) => {
      const seed = groupSeedStart + offset;
      const team = slotTeams.find((slotTeam) => slotTeam.seed === seed);
      return {
        key: team?.id ?? `${matchup.round}-${matchup.matchupIndex}-seed-${seed}`,
        seed,
        team
      };
    });
  }

  function renderSlot(matchup: MatchupSlot, side: "left" | "right" | "center", compact = false, className = "") {
    const rows = displaySeedSlots(matchup);
    const showLogo = Boolean(teamLogoRound(matchup.round));

    return (
      <div
        key={`${matchup.round}-${matchup.matchupIndex}`}
        className={clsx(
          "relative rounded border border-slate-300 bg-slate-50 p-1.5 shadow-sm",
          side === "left" && "after:absolute after:-right-3 after:top-1/2 after:h-px after:w-3 after:bg-slate-300",
          side === "right" && "before:absolute before:-left-3 before:top-1/2 before:h-px before:w-3 before:bg-slate-300",
          side === "center" && "border-ink bg-white",
          className
        )}
      >
        {matchup.round === 1 ? (
          <div className="mb-1 flex items-center justify-between border-b border-slate-200 px-1 pb-1 text-[9px] font-black uppercase tracking-wide text-slate-500">
            <span>Regional {matchup.matchupIndex + 1}</span>
            <span>Advance 1</span>
          </div>
        ) : null}
        <div className={clsx((matchup.round === 1 || matchup.round === 3) && "grid grid-cols-2", matchup.round === 1 ? "gap-1" : "gap-2")}>
          {rows.map((row) => {
            const team = row.team;
            const disabled = !team || readOnly;
            const selected = team?.id === pickMap.get(pickKey(matchup.round, matchup.matchupIndex));
            return (
              <button
                key={row.key}
                disabled={disabled}
                onClick={() => team && selectWinner(matchup.round, matchup.matchupIndex, team.id)}
                className={clsx(
                  "flex w-full rounded px-2 text-sm font-bold transition",
                  matchup.round === 1
                    ? "h-20 flex-col items-center justify-center p-1.5 text-center"
                    : matchup.round === 3
                      ? "h-24 flex-col items-center justify-center p-2 text-center"
                    : matchup.round === 2
                      ? "mb-1 h-24 flex-col items-center justify-center py-2 text-center last:mb-0"
                    : matchup.round === 4
                      ? "mb-1 min-h-24 flex-col items-center justify-center py-2 text-center last:mb-0"
                      : "mb-1 h-9 items-center justify-between py-1.5 text-left last:mb-0",
                  !compact && matchup.round !== 1 && matchup.round !== 3 && "h-11",
                  selected ? "border-2 border-score bg-white text-ink ring-2 ring-score/30" : "border border-transparent bg-white text-slate-700 hover:bg-slate-100",
                  disabled && "cursor-not-allowed opacity-60"
                )}
              >
                <span
                  className={clsx(
                    "flex min-w-0",
                    showLogo
                      ? "flex-col items-center justify-center gap-1 text-center text-[10px] leading-3"
                      : matchup.round === 1 || matchup.round === 3
                        ? "text-[9px] leading-[10px]"
                        : "text-[11px] leading-3"
                  )}
                >
                  {showLogo && team?.logo_url ? (
                    <span
                      aria-hidden="true"
                      className={clsx(
                        "shrink-0 rounded bg-white bg-contain bg-center bg-no-repeat",
                        teamLogoRound(matchup.round)
                      )}
                      style={{ backgroundImage: `url("${team.logo_url}")` }}
                    />
                  ) : null}
                  <span className="min-w-0 whitespace-normal break-words">
                    {team ? team.name : matchup.round === 1 ? "Team TBD" : "Winner TBD"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        {matchup.round === 1 ? (
          <div className="mt-1 rounded bg-slate-200 px-2 py-0.5 text-center text-[9px] font-black uppercase tracking-wide text-slate-600">
            Regional winner
          </div>
        ) : null}
      </div>
    );
  }

  function renderHeader(title: string, subtitle: string, side: "left" | "right" | "center" = "left") {
    return (
      <div className={clsx("border-b-2 border-ink pb-1", side === "right" && "text-right", side === "center" && "border-score text-center")}>
        <h3 className="text-[11px] font-black uppercase tracking-wide text-ink">{title}</h3>
        <p className="text-[9px] font-bold uppercase tracking-wide text-slate-500">{subtitle}</p>
      </div>
    );
  }

  return (
    <div className="rounded border border-slate-200 bg-white shadow-panel">
      <div className="flex flex-col gap-2 border-b border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-black text-ink">Bracket Builder</h2>
          <p className="text-sm text-slate-600">
            {readOnly ? "Picks are locked for this pool." : "Pick one winner from each four-team group, then advance winners through the bracket."}
          </p>
        </div>
        <div className="flex gap-2">
          {readOnly ? (
            <span className="inline-flex items-center gap-2 rounded bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700">
              <Lock size={16} /> Read only
            </span>
          ) : (
            <>
              <button onClick={onSave} disabled={saving} className="inline-flex items-center gap-2 rounded border border-slate-300 px-3 py-2 text-sm font-bold hover:bg-slate-50 disabled:opacity-60">
                <Save size={16} /> Save Draft
              </button>
              <button
                onClick={onSubmit}
                disabled={!complete || saving}
                className="inline-flex items-center gap-2 rounded bg-score px-3 py-2 text-sm font-black text-ink hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={16} /> {submitted ? "Update Bracket" : "Submit"}
              </button>
            </>
          )}
        </div>
      </div>
      <div className="bracket-scroll overflow-x-auto lg:overflow-x-visible p-2">
        <div className="relative min-h-[628px] min-w-[1120px] rounded-md bg-slate-100/70 p-2 lg:min-w-0">
          <div className="pointer-events-none absolute inset-2 rounded-md bg-[linear-gradient(90deg,rgba(148,163,184,0.18)_1px,transparent_1px),linear-gradient(180deg,rgba(148,163,184,0.12)_1px,transparent_1px)] bg-[size:140px_74px]" />
          <div className="relative grid grid-cols-[1.22fr_0.84fr_0.96fr_0.7fr_0.96fr_0.84fr_1.22fr] gap-3">
            <section className="space-y-2">
              {renderHeader("Regionals", "Pods 1-8", "left")}
              <div className="space-y-1">{groupRound.slice(0, 8).map((matchup) => renderSlot(matchup, "left"))}</div>
            </section>

            <section className="space-y-2">
              {renderHeader("Second Round", "Winners 1-8", "left")}
              <div className="relative h-[568px]">
                {secondRound.slice(0, 4).map((matchup, index) => renderSlot(matchup, "left", true, clsx("absolute left-0 right-0", secondRoundTopOffsets[index])))}
              </div>
            </section>

            <section className="space-y-2">
              {renderHeader("Side Final", "Pick 1 of 4", "left")}
              <div className="relative h-[568px]">
                {sideFinals[0] ? renderSlot(sideFinals[0], "left", true, "absolute left-0 right-0 top-[226px]") : null}
              </div>
            </section>

            <section className="space-y-2">
              {renderHeader(ROUND_NAMES[4], "Title game", "center")}
              <div className="relative h-[568px]">
                <div className="absolute left-0 right-0 top-[255px]">
                  {championship ? renderSlot(championship, "center", true) : null}
                  <div className="mt-2 flex items-center justify-center gap-1.5 rounded bg-ink px-2 py-2 text-center text-xs font-black text-score">
                    <Crown size={14} /> Champion
                  </div>
                </div>
              </div>
            </section>

            <section className="space-y-2">
              {renderHeader("Side Final", "Pick 1 of 4", "right")}
              <div className="relative h-[568px]">
                {sideFinals[1] ? renderSlot(sideFinals[1], "right", true, "absolute left-0 right-0 top-[226px]") : null}
              </div>
            </section>

            <section className="space-y-2">
              {renderHeader("Second Round", "Winners 9-16", "right")}
              <div className="relative h-[568px]">
                {secondRound.slice(4, 8).map((matchup, index) => renderSlot(matchup, "right", true, clsx("absolute left-0 right-0", secondRoundTopOffsets[index])))}
              </div>
            </section>

            <section className="space-y-2">
              {renderHeader("Regionals", "Pods 9-16", "right")}
              <div className="space-y-1">{groupRound.slice(8, 16).map((matchup) => renderSlot(matchup, "right"))}</div>
            </section>
          </div>
        </div>
      </div>
      {!complete && !readOnly ? <div className="border-t border-slate-200 p-4 text-sm font-semibold text-amber-700">Select winners for all {TOTAL_MATCHUPS} groups and matchups before submitting.</div> : null}
    </div>
  );
}

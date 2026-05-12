import type { ActualResult, LeaderboardEntry, Pick, Team } from "@/lib/types";

export const ROUND_NAMES: Record<number, string> = {
  1: "Group Round",
  2: "Second Round",
  3: "Side Finals",
  4: "Championship"
};

export const ROUND_POINTS: Record<number, number> = {
  1: 1,
  2: 2,
  3: 4,
  4: 8
};

export const TOTAL_TEAMS = 64;
export const TOTAL_GROUPS = 16;
export const GROUP_SIZE = 4;
export const SECOND_ROUND_MATCHUPS = 8;
export const SIDE_FINAL_GROUPS = 2;
export const FINAL_ROUND = 4;
export const TOTAL_MATCHUPS = 27;

export function isLocked(lockDeadline: string | null) {
  return Boolean(lockDeadline && new Date(lockDeadline).getTime() <= Date.now());
}

export function pickKey(round: number, matchupIndex: number) {
  return `${round}-${matchupIndex}`;
}

export function makeInviteCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export function orderedTeams(teams: Team[]) {
  return [...teams].sort((a, b) => a.seed - b.seed);
}

export function getRoundMatchups(teams: Team[], picks: Pick[], round: number) {
  const byKey = new Map(picks.map((pick) => [pickKey(pick.round, pick.matchup_index), pick.winner_team_id]));
  const sortedTeams = orderedTeams(teams);
  const matchupCount = round === 1 ? TOTAL_GROUPS : round === 2 ? SECOND_ROUND_MATCHUPS : round === 3 ? SIDE_FINAL_GROUPS : 1;

  return Array.from({ length: matchupCount }, (_, matchupIndex) => {
    if (round === 1) {
      const firstSeed = matchupIndex * GROUP_SIZE + 1;
      const groupSeeds = Array.from({ length: GROUP_SIZE }, (_, index) => firstSeed + index);
      const groupTeams = groupSeeds
        .map((seed) => sortedTeams.find((team) => team.seed === seed))
        .filter((team): team is Team => Boolean(team));
      return {
        round,
        matchupIndex,
        teams: groupTeams,
        teamA: groupTeams[0],
        teamB: groupTeams[1],
        winnerId: byKey.get(pickKey(round, matchupIndex))
      };
    }

    if (round === 2) {
      const teamAId = byKey.get(pickKey(1, matchupIndex * 2));
      const teamBId = byKey.get(pickKey(1, matchupIndex * 2 + 1));
      const knockoutTeams = [teamAId, teamBId]
        .map((teamId) => sortedTeams.find((team) => team.id === teamId))
        .filter((team): team is Team => Boolean(team));

      return {
        round,
        matchupIndex,
        teams: knockoutTeams,
        teamA: knockoutTeams[0],
        teamB: knockoutTeams[1],
        winnerId: byKey.get(pickKey(round, matchupIndex))
      };
    }

    if (round === 3) {
      const firstSecondRoundMatchup = matchupIndex * 4;
      const sideFinalTeams = Array.from({ length: 4 }, (_, index) => byKey.get(pickKey(2, firstSecondRoundMatchup + index)))
        .map((teamId) => sortedTeams.find((team) => team.id === teamId))
        .filter((team): team is Team => Boolean(team));

      return {
        round,
        matchupIndex,
        teams: sideFinalTeams,
        teamA: sideFinalTeams[0],
        teamB: sideFinalTeams[1],
        winnerId: byKey.get(pickKey(round, matchupIndex))
      };
    }

    const finalTeams = [byKey.get(pickKey(3, 0)), byKey.get(pickKey(3, 1))]
      .map((teamId) => sortedTeams.find((team) => team.id === teamId))
      .filter((team): team is Team => Boolean(team));

    return {
      round,
      matchupIndex,
      teams: finalTeams,
      teamA: finalTeams[0],
      teamB: finalTeams[1],
      winnerId: byKey.get(pickKey(round, matchupIndex))
    };
  });
}

export function canSubmitBracket(picks: Pick[]) {
  const selected = new Set(picks.map((pick) => pickKey(pick.round, pick.matchup_index)));
  return selected.size === TOTAL_MATCHUPS;
}

export function clearDependentPicks(picks: Pick[], changedRound: number, changedMatchup: number) {
  return picks.filter((pick) => {
    if (pick.round <= changedRound) return true;
    if (pick.round === 2 && changedRound === 1) {
      return pick.matchup_index !== Math.floor(changedMatchup / 2);
    }
    if (pick.round === 3) {
      if (changedRound === 1) return pick.matchup_index !== Math.floor(changedMatchup / 8);
      if (changedRound === 2) return pick.matchup_index !== Math.floor(changedMatchup / 4);
    }
    if (pick.round === 4) return false;
    return true;
  });
}

export function scoreBracket(picks: Pick[], actualResults: ActualResult[]) {
  const results = new Map(actualResults.map((result) => [pickKey(result.round, result.matchup_index), result.winner_team_id]));

  // Scoring is centralized here so future rule changes only need ROUND_POINTS changes
  // or a replacement function, without touching leaderboard and bracket UI code.
  return picks.reduce((total, pick) => {
    const actualWinner = results.get(pickKey(pick.round, pick.matchup_index));
    if (!actualWinner || actualWinner !== pick.winner_team_id) return total;
    return total + (ROUND_POINTS[pick.round] ?? 0);
  }, 0);
}

export function championPickName(picks: Pick[], teams: Team[]) {
  const championId = picks.find((pick) => pick.round === FINAL_ROUND && pick.matchup_index === 0)?.winner_team_id;
  return teams.find((team) => team.id === championId)?.name ?? "Incomplete";
}

export function sortLeaderboard(entries: LeaderboardEntry[]) {
  return [...entries].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

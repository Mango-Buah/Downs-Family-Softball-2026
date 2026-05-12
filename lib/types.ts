export type Profile = {
  id: string;
  email: string | null;
  display_name: string | null;
};

export type Pool = {
  id: string;
  name: string;
  invite_code: string;
  password: string | null;
  lock_deadline: string | null;
  admin_id: string;
  created_at: string;
};

export type Team = {
  id: string;
  pool_id: string;
  seed: number;
  name: string;
  logo_url: string | null;
};

export type Bracket = {
  id: string;
  pool_id: string;
  user_id: string;
  status: "draft" | "submitted";
  submitted_at: string | null;
  updated_at: string;
};

export type Pick = {
  id?: string;
  bracket_id?: string;
  pool_id?: string;
  round: number;
  matchup_index: number;
  winner_team_id: string;
};

export type ActualResult = {
  id?: string;
  pool_id?: string;
  round: number;
  matchup_index: number;
  winner_team_id: string;
};

export type MatchupSlot = {
  round: number;
  matchupIndex: number;
  teamA?: Team;
  teamB?: Team;
  teams?: Team[];
  winnerId?: string;
};

export type LeaderboardEntry = {
  userId: string;
  name: string;
  status: string;
  score: number;
  championPick: string;
};

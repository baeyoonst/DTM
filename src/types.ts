export interface Member {
  id: number
  name: string
  guest: boolean
}
export type Result = 'W' | 'D' | 'L'
export interface Stats {
  played: number
  wins: number
  draws: number
  losses: number
  win_rate: number
}
export interface Rank extends Member, Stats {
  rank: number
  points: number
  recent: Result[]
  streak: number
  best_streak: number
  change: number
  games_for: number
  games_against: number
  game_difference: number
}
export interface Match {
  id: number
  date: string
  kind: 'singles' | 'doubles'
  team_a: Member[]
  team_b: Member[]
  score_a: number
  score_b: number
  sample: boolean
  result_override?: 'a' | 'b' | 'draw' | null
}
export interface Pair extends Stats { members: Member[] }
export interface DashboardData {
  members: Member[]
  rankings: Rank[]
  matches: Match[]
  pairs: Pair[]
  months: string[]
  total_matches: number
  month_matches: number
  participant_count: number
  best_streak: number
  updated_at: string
  sample_count: number
  awards: { mvp: Rank[]; most_wins: Rank[]; highest_rate: Rank[] }
  source: { url: string; imported_at: string; matches: number; members: number }
}
export interface Teams { team_a: number[]; team_b: number[] }

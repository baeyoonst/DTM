import type { Match } from '../types'

export type Winner = 'a' | 'b' | 'draw'
export type Correction = Pick<Match, 'score_a' | 'score_b'> & { result_override: Winner | null }
export const resultText: Record<Winner, string> = { a: 'A팀 승리', b: 'B팀 승리', draw: '무승부' }
export const scoreWinner = (a: number, b: number): Winner => a === b ? 'draw' : a > b ? 'a' : 'b'
export function officialResult(m: Pick<Match, 'score_a' | 'score_b' | 'result_override'>): Winner {
  return m.result_override ?? scoreWinner(m.score_a, m.score_b)
}
export function teamPoints(result: Winner, side: 'a' | 'b') {
  return result === 'draw' ? 1 : result === side ? 3 : 0
}

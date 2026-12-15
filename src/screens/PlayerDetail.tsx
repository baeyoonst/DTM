import { useEffect, useState } from 'react'
import type { Match, Member, Rank, Stats } from '../types'
import { api } from '../lib/api'
import EditMatchLink from '../components/EditMatchLink'
import { officialResult } from '../lib/matchResult'
import { Icon, asPercent, displayDate, errorMessage, readResponse } from './screenUtils'
import './screens.css'
type Breakdown = Stats & { member: Member }
type PlayerData = { player: Rank; partners: Breakdown[]; opponents: Breakdown[]; positions: { fore: Stats; back: Stats }; matches: Match[] }
type HistoryFilter = 'all' | 'fore' | 'back'
const resultLabel = { W: '승', D: '무', L: '패' } as const
const positionLabel = { fore: '포', back: '백' } as const
function BreakdownTable({ rows, kind }: { rows: Breakdown[]; kind: 'partners' | 'opponents' }) {
  const partner = kind === 'partners'
  return <section className="detail-panel" aria-labelledby={`detail-${kind}`}>
    <div className="detail-panel-head"><span className="detail-icon"><Icon name={partner ? 'users' : 'target'}/></span><div><h2 id={`detail-${kind}`}>{partner ? '파트너별 전적' : '상대별 전적'}</h2><p>{partner ? '복식에서 함께 뛴 선수와의 성적입니다.' : '맞붙은 선수별 성적입니다.'}</p></div></div>
    {rows.length ? <div className="detail-table-wrap" tabIndex={0} role="region" aria-labelledby={`detail-${kind}`}><table className="detail-table">
      <thead><tr><th scope="col">{partner ? '파트너' : '상대'}</th><th scope="col">경기</th><th scope="col">승·무·패</th><th scope="col">승률</th></tr></thead>
      <tbody>{rows.map(({ member, played, wins, draws, losses, win_rate }) => <tr key={member.id}>
        <th scope="row">{member.name}{member.guest && <small className="detail-guest">게스트</small>}</th><td>{played}</td><td>{wins}–{draws}–{losses}</td><td className="detail-rate">{asPercent(win_rate)}</td>
      </tr>)}</tbody>
    </table></div> : <p className="detail-empty">아직 {partner ? '복식 파트너' : '상대'} 기록이 없어요.</p>}
  </section>
}
// Match payloads may also carry optional position metadata for history filtering.
type HistoryMatch = Match & { positions?: Record<string, 'fore' | 'back' | 'unknown'>; position?: 'fore' | 'back' | 'unknown' }
function MatchHistory({ matches, player }: { matches: HistoryMatch[]; player: Rank }) {
  const [filter, setFilter] = useState<HistoryFilter>('all')
  const getPosition = (match: HistoryMatch) => match.position ?? match.positions?.[String(player.id)]
  const showPositions = matches.some(match => getPosition(match) === 'fore' || getPosition(match) === 'back')
  const sorted = [...matches].filter(match => filter === 'all' || getPosition(match) === filter).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
  return <section className="detail-panel detail-history" aria-labelledby="detail-history-title">
    <div className="detail-panel-head"><span className="detail-icon"><Icon name="calendar"/></span><div><h2 id="detail-history-title">경기 내역</h2><p>경기일 기준 최신순으로 정렬됩니다.</p></div><span className="detail-head-count">{sorted.length}경기</span></div>
    {showPositions && <div className="detail-filters" aria-label="리턴 위치 필터">{(['all', 'fore', 'back'] as const).map(item => <button type="button" aria-pressed={filter === item} key={item} onClick={() => setFilter(item)}>{item === 'all' ? '전체' : positionLabel[item]}</button>)}</div>}
    {sorted.length ? <ul className="detail-match-list">{sorted.map(match => {
      const a = match.team_a.some(member => member.id === player.id)
      const team = a ? match.team_a : match.team_b
      const opposing = a ? match.team_b : match.team_a
      const winner = officialResult(match)
      const result = winner === 'draw' ? 'D' : winner === (a ? 'a' : 'b') ? 'W' : 'L'
      const score = a ? `${match.score_a} : ${match.score_b}` : `${match.score_b} : ${match.score_a}`
      const partner = team.find(member => member.id !== player.id)
      const position = getPosition(match)
      return <li className="detail-match editable-detail" key={match.id}>
        <span className={`detail-result detail-result-${result}`}>{resultLabel[result]}</span>
        <div className="detail-match-players"><strong>vs {opposing.map(member => member.name + (member.guest ? ' (게스트)' : '')).join(' · ')}</strong><small>{partner ? `파트너 ${partner.name}${partner.guest ? ' (게스트)' : ''} · ` : ''}{match.kind === 'doubles' ? '복식' : '단식'}{position === 'fore' || position === 'back' ? ` · ${positionLabel[position]}` : ''}{match.sample ? ' · 예시' : ''}</small></div>
        <strong className="detail-match-score" aria-label={`내 팀 ${score}`}>{score}</strong><time dateTime={match.date}>{displayDate(match.date)}</time>
        <EditMatchLink match={match} player={player.id}/>
      </li>
    })}</ul> : <p className="detail-empty">해당하는 경기 기록이 없어요.</p>}
  </section>
}
export default function PlayerDetail({ id, onBack, revision }: { id: number; onBack: () => void; revision?: string }) {
  const [request, setRequest] = useState(0)
  const [state, setState] = useState<{ id: number; request: number; data?: PlayerData; error?: string } | null>(null)
  const current = state?.id === id && state.request === request ? state : null
  useEffect(() => {
    const controller = new AbortController()
    const load = async () => {
      try {
        const data = await readResponse<PlayerData>(await api(`players/${id}`, { signal: controller.signal }), '선수 전적을 불러올 수 없어요.')
        if (!controller.signal.aborted) setState({ id, request, data })
      } catch (error) {
        if (!controller.signal.aborted) setState({ id, request, error: errorMessage(error, '선수 전적을 불러올 수 없어요. 잠시 후 다시 시도해 주세요.') })
      }
    }
    void load()
    return () => controller.abort()
  }, [id, request, revision])
  const data = current?.data
  const player = data?.player
  return <div className="detail-screen">
    <header className="detail-header"><button type="button" className="detail-back" onClick={onBack}><Icon name="arrow" size={16}/> 대시보드</button><p className="detail-kicker">PLAYER PROFILE <span>/</span> 02</p><h1>개인 전적</h1><p>누적 성적과 최근 흐름, 파트너·상대별 기록을 확인하세요.</p></header>
    {!current && <p className="detail-panel detail-load" role="status">선수 전적을 불러오는 중이에요…</p>}
    {current?.error && <div className="detail-panel detail-load" role="alert"><p>{current.error}</p><button className="detail-secondary" type="button" onClick={() => setRequest(value => value + 1)}>다시 불러오기</button></div>}
    {data && player && <>
      <section className="detail-hero" aria-labelledby="detail-player-name">
        <div className="detail-profile"><span className="detail-avatar" aria-hidden="true">{Array.from(player.name.trim()).slice(0, 2).join('') || 'DT'}</span><div><p>{player.guest ? '게스트 · 랭킹 제외' : player.rank > 0 ? `현재 ${player.rank}위 · 정회원` : '정회원'}</p><h2 id="detail-player-name">{player.name}</h2></div></div>
        <div className="detail-metrics">
          <div><span>누적 포인트</span><strong>{player.guest ? '—' : player.points.toLocaleString('ko-KR')} {!player.guest && <small>P</small>}</strong></div>
          <div><span>누적 전적</span><strong>{player.wins}<small>승</small> {player.draws}<small>무</small> {player.losses}<small>패</small></strong></div>
          <div><span>승률 · {player.played}경기</span><strong>{player.played ? asPercent(player.win_rate) : '—'}</strong></div>
        </div>
      </section>
      <div className="detail-game-totals">
        <span>누적 게임 스코어</span>
        <b>득점 {player.games_for ?? 0}</b><i>:</i><b>실점 {player.games_against ?? 0}</b>
        <strong>득실차 {(player.game_difference||0)>0?'+':''}{player.game_difference??0}</strong>
        <small>클럽 승률 = (승리 + 무승부 × 0.5) ÷ 경기 수</small>
      </div>
      <div className="detail-grid">
        <section className="detail-panel" aria-labelledby="detail-trend-title">
          <div className="detail-panel-head"><span className="detail-icon"><Icon name="trend"/></span><div><h2 id="detail-trend-title">최근 경기와 연승</h2><p>오래된 경기부터 최근 경기 순입니다.</p></div></div>
          {player.recent.length ? <ol className="detail-trend" aria-label="최근 5경기 결과">{player.recent.slice(-5).map((result, index) => <li className={`detail-result detail-result-${result}`} key={index} aria-label={result === 'W' ? '승리' : result === 'D' ? '무승부' : '패배'}>{resultLabel[result]}</li>)}</ol> : <p className="detail-empty">아직 등록된 경기가 없어요.</p>}
          <div className="detail-streaks"><div><span>현재 연승</span><strong>{player.streak}<small>연승</small></strong></div><div><span>최다 연승</span><strong>{player.best_streak}<small>연승</small></strong></div></div>
        </section>
        <section className="detail-panel" aria-labelledby="detail-position-title">
          <div className="detail-panel-head"><span className="detail-icon"><Icon name="court"/></span><div><h2 id="detail-position-title">포·백 위치별 승률</h2><p>포지션이 기록된 복식만 집계합니다. 승률 = 승리 ÷ 해당 경기 수</p></div></div>
          <div className="detail-positions">{(['fore', 'back'] as const).map(position => {
            const stats = data.positions[position]
            return <div className="detail-position" key={position}><div><strong>{positionLabel[position]}</strong><small>{stats.played}경기 · {stats.wins}승 {stats.draws}무 {stats.losses}패</small><b>{stats.played ? asPercent(stats.win_rate) : '기록 없음'}</b></div><div className="detail-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, Math.max(0, stats.win_rate))}%` }}/></div></div>
          })}</div>
        </section>
        <BreakdownTable rows={data.partners} kind="partners"/>
        <BreakdownTable rows={data.opponents} kind="opponents"/>
      </div>
      <MatchHistory key={player.id} matches={data.matches} player={player}/>
    </>}
  </div>
}

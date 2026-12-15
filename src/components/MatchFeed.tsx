import { useState } from 'react'
import DeleteMatchDialog from './DeleteMatchDialog'
import type { Match } from '../types'
import { Icon } from './Icons'
import { CourtArt } from './TennisArt'
import { officialResult, resultText } from '../lib/matchResult'
import EditMatchLink from './EditMatchLink'
import ClubRecords from './ClubRecords'
import type { Rank } from '../types'
export function TeamNames({team}:{team:Match['team_a']}) {
  return <>{team.map((p,i)=><span key={p.id}>{i>0&&<span className="name-separator"> · </span>}{p.name}
    {p.guest&&<small className="guest-tag">G</small>}</span>)}</>
}
function Fixture({match:m,onRemove}:{match:Match,onRemove:(match:Match)=>void}) {
  const sides=[{team:m.team_a,score:m.score_a},{team:m.team_b,score:m.score_b}]
  return <article className="fixture"><div className="fixture-meta">
    <span className={`game-type ${m.kind}`}>{m.kind==='doubles'?'복식':'단식'}</span>
    {m.result_override && <small className="feed-official">공식 {resultText[officialResult(m)]}</small>}
    <span className="fixture-actions"><time dateTime={m.date}>{m.date.slice(0,10).replace(/-/g,'.')}</time>
      <EditMatchLink match={m}/><button type="button" className="edit-match-link remove-trigger"
        aria-label={`${m.date} 경기 ${m.id}번 삭제`} aria-haspopup="dialog" onClick={()=>onRemove(m)}>
        <Icon name="trash" size={13}/>삭제</button></span></div>
    {sides.map(({team,score},i)=>{const win=officialResult(m)===(i===0?'a':'b')
      return <div key={i} className={`fixture-team ${win?'is-winner':''}`}><span><TeamNames team={team}/>
        {win&&<b className="win-badge">WIN</b>}</span><strong>{score}</strong></div>})}
  </article>
}
type FeedProps = {
  matches: Match[]
  awards: { most_wins: Rank[]; highest_rate: Rank[] }
  onAll: () => void
  onDeleted: (alreadyRemoved: boolean) => Promise<void>
  onRecommend: () => void
  onPlayer: (id: number) => void
}
export default function MatchFeed({matches,awards,onAll,onRecommend,onPlayer,onDeleted}:FeedProps) {
  const [pending,setPending]=useState<Match|null>(null)
  return <aside className="feed-column"><section className="panel match-feed">
    <div className="panel-heading"><div className="section-label">MATCH FEED</div><div className="heading-row">
      <h2 id="recent-games-title" tabIndex={-1}>최근 경기</h2><button className="text-action" onClick={onAll}>전체 보기 <Icon name="chevron" size={13}/></button>
    </div></div><div className="fixture-list">{matches.slice(0,3).map(m=><Fixture key={m.id} match={m} onRemove={setPending}/>)}
    {!matches.length&&<p className="empty-note">아직 등록된 경기가 없어요.</p>}</div>
  </section>
  <button className="matchmaking-card" onClick={onRecommend}><div className="section-label">SMART MATCHUP</div>
    <strong>밸런스 대진 추천 <Icon name="upRight" size={17}/></strong><span>기록을 바탕으로, 비슷한 실력의 두 팀을.</span><CourtArt/>
  </button>
  {awards&&<ClubRecords awards={awards} onPlayer={onPlayer}/>}
  {pending&&<DeleteMatchDialog match={pending} onCancel={()=>setPending(null)}
    onDeleted={async missing=>{await onDeleted(missing);setPending(null)}}/>}
  </aside>
}

import { useState } from 'react'
import type { DashboardData, Teams } from '../types'
import { Icon } from './Icons'
import { rateText } from './ClubRecords'
import { History, PlayerDirectory } from './Directories'
import Monthly from './Monthly'
import Recommendation from '../screens/Recommendation'
import { TeamNames } from './MatchFeed'
export const tabs=[['monthly','월별 랭킹'],['pairs','복식 조합'],['players','개인 전적'],['records','전체 경기'],['matchup','대진 추천']]
export default function Analytics({data,tab,setTab,onPlayer,onUse}:{data:DashboardData,tab:string,setTab:(s:string)=>void,
  onPlayer:(id:number)=>void,onUse:(teams:Teams)=>void}) {
  const pairs=data.pairs
  const [pairsShown,setPairsShown]=useState(6)
  return <section className="panel analytics" id="club-statistics" aria-label="클럽 통계">
    <div className="analytics-top"><div><div className="section-label">CLUB ANALYTICS</div><h2>클럽 분석</h2></div>
      <div className="analysis-tabs" role="tablist" aria-label="분석 항목">{tabs.map(([key,label])=>
        <button key={key} role="tab" aria-selected={tab===key} className={tab===key?'selected':''} onClick={()=>setTab(key)}>{label}</button>
      )}</div></div>
    <div className="tab-content" key={tab} role="tabpanel">
      {tab==='monthly'&&<Monthly data={data} onPlayer={onPlayer}/>}
      {tab==='players'&&<PlayerDirectory members={data.members} onPlayer={onPlayer}/>}
      {tab==='records'&&<History matches={data.matches}/>}
      {tab==='matchup'&&<Recommendation members={data.members} onUse={onUse}/>}
      {tab==='pairs'&&<><div className="list-toolbar"><h3>복식 조합 승률</h3>
        <span className="result-count">함께 뛴 복식 5경기 이상 · {pairs.length}조합</span>
        </div><div className="pairs-grid">{pairs.slice(0,pairsShown).map(p=><article className="pair" key={p.members.map(m=>m.id).join('-')}>
          <div><strong><TeamNames team={p.members}/></strong><b>{rateText(p.win_rate)}<small>%</small></b></div>
          <div className="rate-track"><i style={{width:`${p.win_rate}%`}}/></div><small>{p.played}경기 · {p.wins}승 {p.draws}무 {p.losses}패</small>
        </article>)}</div>{pairs.length>pairsShown&&<button className="expand-ranks" onClick={()=>setPairsShown(n=>n+6)}>조합 더 보기<Icon name="down" size={14}/></button>}
        {!pairs.length&&<p className="empty-note">아직 복식에서 5경기 이상 함께 뛴 조합이 없어요.</p>}</>}
    </div>
  </section>
}

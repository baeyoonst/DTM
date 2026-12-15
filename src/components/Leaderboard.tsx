import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { DashboardData } from '../types'
import { Icon } from './Icons'
import { LeaderCard, RankTable } from './RankParts'
export default function Leaderboard({data,onPlayer,changed}:{data:DashboardData,onPlayer:(id:number)=>void,changed:boolean}) {
  const [month,setMonth]=useState('')
  const [filtered,setFiltered]=useState<DashboardData|null>(null)
  const [error,setError]=useState('')
  const [expanded,setExpanded]=useState(false)
  useEffect(()=>{
    let valid=true
    setFiltered(null);setError('')
    if(month) { (async()=>{
      try { const r=await api(`dashboard?month=${month}`);if(!r.ok)throw new Error()
        const d=await r.json();if(valid)setFiltered(d)
      } catch {if(valid)setError('월별 랭킹을 불러오지 못했어요. 기간을 다시 선택해 주세요.')}
    })() }
    return ()=>{valid=false}
  },[month,data.updated_at])
  const ranking=month?filtered?.rankings:data.rankings
  const ranks=ranking||[]
  return <section className={`panel leaderboard${changed?' rank-flash':''}`} aria-labelledby="leader-title">
    <div className="panel-heading"><div className="section-label">LEADERBOARD</div>
      <div className="heading-row"><h2 id="leader-title">클럽 랭킹 <span className="live-pill"><i/>LIVE</span></h2>
        <label className="select-wrap"><Icon name="calendar" size={13}/><select aria-label="랭킹 집계 기간"
          value={month} onChange={e=>{setMonth(e.target.value);setExpanded(false)}}><option value="">전체 기간</option>
          {[...new Set([...data.months,month].filter(Boolean))].sort().reverse().map(m=>
            <option key={m} value={m}>{m.replace('-','년 ')}월</option>)}</select><Icon name="down" size={12}/></label>
      </div></div>
    {error?<p role="alert" className="empty-note">{error}</p>:!ranking?<p className="empty-note">월별 순위를 불러오는 중…</p>:
    ranks.length?<><div className="leader-grid">{ranks.slice(0,3).map((p,i)=><LeaderCard key={p.id} p={p} order={i+1}
      onOpen={()=>onPlayer(p.id)}/>)}</div>
      <RankTable ranks={ranks.slice(3,expanded?undefined:7)} onPlayer={onPlayer}/>
      {ranks.length>7&&<button className="expand-ranks" onClick={()=>setExpanded(!expanded)}>
        {expanded?'랭킹 접기':'전체 랭킹 보기'}<span>{expanded?'':`${ranks.length}명`}</span>
        <Icon name="down" size={13} className={expanded?'rotate':''}/></button>}
    </>:<p className="empty-note">아직 집계할 정회원 기록이 없어요.</p>}
    <div className="rank-legend"><Icon name="info" size={13}/>
      <span>승 3점 · 무 1점 · 패 0점</span><i/><span>승점 → 승률 → 게임 득실차</span><i/>게스트 제외
    </div>
  </section>
}

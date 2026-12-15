import { useEffect, useState } from 'react'
import type { DashboardData, Rank } from '../types'
import { api } from '../lib/api'
import { RankTable } from './RankParts'
import { Icon } from './Icons'
import { rateText } from './ClubRecords'
function Award({title,players,metric,foot}:{title:string,players:Rank[],metric:string,foot:string}) {
  return <div className="award">
    <span className="award-label"><Icon name="trophy" size={15}/>{title}</span>
    <strong>{players.length?players.map(p=>p.name).join(' · '):'해당 선수 없음'}</strong>
    <div className="award-meta">{players.length && metric ? <>{metric}<i/></> : null}{foot}</div>
  </div>
}
export default function Monthly({data,onPlayer}:{data:DashboardData,onPlayer:(id:number)=>void}) {
  const now=new Date()
  const current=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`
  const [month,setMonth]=useState(current)
  const [monthly,setMonthly]=useState<DashboardData|null>(null)
  const [error,setError]=useState('')
  const [more,setMore]=useState(false)
  useEffect(()=>{
    let ok=true
    setMonthly(null)
    setError('')
    setMore(false)
    ;(async()=>{
      try {
        const res=await api(`dashboard?month=${month}`)
        if(!res.ok)throw new Error()
        const d=await res.json()
        if(ok)setMonthly(d)
      }catch{if(ok)setError('월간 통계를 불러올 수 없어요. 다시 기간을 선택해 주세요.')}
    })()
    return ()=>{ok=false}
  },[month,data.updated_at])
  const ranks=(monthly?.rankings||[]).filter(p=>p.played>0)
  const awards=monthly?.awards||{mvp:[],most_wins:[],highest_rate:[]}
  return <div className="monthly">
    <div className="list-toolbar"><h3>월별 랭킹</h3>
      <label className="select-wrap"><Icon name="calendar" size={14}/>
        <select aria-label="월간 통계 기간" value={month} onChange={e=>setMonth(e.target.value)}>
          {[...new Set([current,month,...data.months])].sort().reverse().map(m=>
            <option key={m} value={m}>{m.replace('-','년 ')}월</option>)}
        </select><Icon name="down" size={12}/>
      </label>
    </div>
    {error?<p className="empty-note" role="alert">{error}</p>:
      !monthly?<p className="empty-note">월별 통계를 집계하는 중…</p>:
      <><div className="awards-grid">
        <Award title="월간 MVP" players={awards.mvp} metric={`승률 ${rateText(awards.mvp[0]?.win_rate||0)}%`}
          foot="월 5경기 이상 정회원 중 승률 1위"/>
        <Award title="월간 최다승" players={awards.most_wins} metric={`${awards.most_wins[0]?.wins||0}승`}
          foot="승리 수 기준"/>
        <Award title="월간 최고 승률" players={awards.highest_rate}
          metric={`${rateText(awards.highest_rate[0]?.win_rate||0)}%`} foot="월 5경기 이상 참가한 정회원 기준"/>
      </div>
      {ranks.length?<><RankTable ranks={ranks.slice(0,more?undefined:5)} onPlayer={onPlayer}/>
        {ranks.length>5&&<button className="expand-ranks" onClick={()=>setMore(!more)}>
          {more?'접기':'월별 랭킹 전체 보기'}<Icon name="down" size={14}/></button>}</>:
        <p className="empty-note">이 달에는 등록된 정회원 경기가 없어요.</p>}
      <p className="rate-definition"><Icon name="info" size={12}/>
        기존 클럽 기준을 유지해 승률은 (승리 + 무승부 × 0.5) ÷ 경기 수로 계산합니다. 동률은 공동 수상입니다.
      </p></>}
  </div>
}

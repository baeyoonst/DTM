import { useMemo, useState } from 'react'
import type { Match, Member } from '../types'
import { TeamNames } from './MatchFeed'
import { Icon } from './Icons'
import EditMatchLink from './EditMatchLink'
import { officialResult, resultText } from '../lib/matchResult'
export function PlayerDirectory({members,onPlayer}:{members:Member[],onPlayer:(id:number)=>void}) {
  const [query,setQuery]=useState('')
  const [group,setGroup]=useState('all')
  const list=members.filter(m=>m.name.includes(query.trim())&&(group==='all'||(group==='guest')===m.guest))
  return <div className="directory"><div className="list-toolbar"><label className="search-box"><Icon name="search" size={16}/>
    <input aria-label="선수 이름 검색" value={query} onChange={e=>setQuery(e.target.value)} placeholder="선수 이름 검색"/></label>
    <select aria-label="회원 구분" value={group} onChange={e=>setGroup(e.target.value)}>
      <option value="all">모든 선수</option><option value="member">정회원</option><option value="guest">게스트</option></select></div>
    <div className="directory-grid">{list.map((m,i)=><button key={m.id} onClick={()=>onPlayer(m.id)} className="directory-card">
      <span className={`player-avatar tone-${i%4}`}>{m.name.slice(-2,-1)||m.name[0]}</span>
      <span><b>{m.name}</b><small>{m.guest?'게스트 · 랭킹 제외':'클럽 정회원'}</small></span><Icon name="chevron" size={15}/>
    </button>)}</div>{!list.length&&<p className="empty-note">조건에 맞는 선수가 없어요.</p>}</div>
}
export function History({matches}:{matches:Match[]}) {
  const [query,setQuery]=useState('')
  const [kind,setKind]=useState('all')
  const [month,setMonth]=useState('')
  const [limit,setLimit]=useState(12)
  const months=useMemo(()=>Array.from(new Set(matches.map(m=>m.date.slice(0,7)))).sort().reverse(),[matches])
  const found=matches.filter(m=>(kind==='all'||m.kind===kind)&&m.date.startsWith(month)&&
    [...m.team_a,...m.team_b].some(p=>p.name.includes(query.trim())))
  return <div className="history"><div className="list-toolbar"><label className="search-box"><Icon name="search" size={16}/>
    <input aria-label="경기 참가자 검색" value={query} onChange={e=>setQuery(e.target.value)} placeholder="참가자 이름 검색"/></label>
    <select value={kind} aria-label="경기 유형 필터" onChange={e=>setKind(e.target.value)}>
      <option value="all">전체 유형</option><option value="singles">단식</option><option value="doubles">복식</option></select>
    <select value={month} aria-label="경기 월 필터" onChange={e=>setMonth(e.target.value)}>
      <option value="">전체 기간</option>{months.map(m=><option key={m}>{m}</option>)}</select>
    <span className="result-count">{found.length}경기</span></div>
    {found.slice(0,limit).map(m=><div className="history-row editable-history" key={m.id}><time>{m.date.slice(0,10).replace(/-/g,'.')}</time>
      <span className={`game-type ${m.kind}`}>{m.kind==='doubles'?'복식':'단식'}</span>
      <span className="history-team"><TeamNames team={m.team_a}/></span>
      <div className="history-result"><b className="history-score"><em className={officialResult(m)==='a'?'won':''}>{m.score_a}</em><i>:</i>
        <em className={officialResult(m)==='b'?'won':''}>{m.score_b}</em></b>
        <small>{resultText[officialResult(m)]}{m.result_override?' · 지정':''}</small></div>
      <span className="history-team"><TeamNames team={m.team_b}/></span><EditMatchLink match={m}/>
    </div>)}{!found.length&&<p className="empty-note">조건에 맞는 경기 기록이 없어요.</p>}
    {found.length>limit&&<button className="expand-ranks" onClick={()=>setLimit(n=>n+12)}>다음 경기 더 보기<Icon name="down" size={14}/></button>}
  </div>
}

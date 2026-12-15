import type { DashboardData } from '../types'
import { Icon } from './Icons'
import MiniTrend from './MiniTrend'
import { RacketArt } from './TennisArt'
export function Hero({onAdd}:{onAdd:()=>void}) {
  const now=new Date()
  const date=now.toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric',weekday:'long'})
  return <section className="hero">
    <div className="hero-copy"><div className="eyebrow"><i/>CLUB OVERVIEW</div>
      <h1>클럽 대시보드<span className="title-period">.</span></h1>
      <p>코트 위의 모든 기록, 한눈에 보는 우리 클럽의 성적표.</p>
    </div><RacketArt/>
    <div className="hero-action"><button className="primary-btn" onClick={onAdd}><Icon name="plus" size={19}/>경기 기록 추가</button>
      <span><Icon name="calendar" size={13}/>{date}</span></div>
  </section>
}
export function Kpis({data}:{data:DashboardData}) {
  const singles=data.matches.filter(m=>m.kind==='singles').length
  const guests=data.members.filter(m=>m.guest).length
  const stats=[
    {label:'누적 경기',value:data.total_matches,unit:'경기',icon:'rackets',color:'lime',foot:`단식 ${singles} · 복식 ${data.matches.length-singles}`},
    {label:'클럽 회원',value:data.members.filter(m=>!m.guest).length,unit:'명',icon:'users',color:'sky',foot:`게스트 ${guests}명 별도 집계`},
    {label:'이번 달 경기',value:data.month_matches,unit:'경기',icon:'calendar',color:'violet',foot:`${new Date().getMonth()+1}월 경기 기록`},
    {label:'클럽 최다 연승',value:data.best_streak,unit:'연승',icon:'flame',color:'orange',foot:'전체 기간 최고 기록'},
  ]
  return <section className="kpi-grid" aria-label="클럽 주요 지표">{stats.map(s=><article className="kpi" key={s.icon}>
    <div className="kpi-label">{s.label}</div><div className={`kpi-symbol ${s.color}`}><Icon name={s.icon} size={23}/></div>
    <div className="kpi-value">{s.value.toLocaleString()}<span>{s.unit}</span></div><div className="kpi-note">{s.foot}</div>
    {s.icon==='rackets'&&<MiniTrend matches={data.matches} color="var(--color-primary)" id="all"/>}
    {s.icon==='calendar'&&<MiniTrend matches={data.matches.filter(m=>m.date.startsWith(
      `${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,'0')}`
    ))} color="var(--color-violet)" id="month"/>}
  </article>)}</section>
}

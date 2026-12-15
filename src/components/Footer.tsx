import type { DashboardData } from '../types'
import { Icon, BallMark } from './Icons'

export default function Footer({source}:{source:DashboardData['source']}) {
  return <footer className="app-footer">
    <span><BallMark size={19}/><b>DTM</b><i/>DAS TENNIS MATCH</span>
    {source && <div className="source-credit">
      <a href={source.url} target="_blank" rel="noreferrer">기존 클럽 기록 <Icon name="upRight" size={11}/></a>
      <small>{source.imported_at.slice(0,10).replace(/-/g,'.')} 이전 · 회원 {source.members}명 · {source.matches}경기</small>
    </div>}
  </footer>
}

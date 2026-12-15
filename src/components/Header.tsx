import ShareLink from './ShareLink'
import { BallMark, Icon } from './Icons'
interface Props { active: string; navigate: (view: string) => void; online:boolean }
const links = [['dashboard', 'grid', '대시보드'], ['records', 'list', '경기 기록'], ['players', 'users', '선수 프로필']]
export default function Header({active,navigate,online}:Props) {
  return <header className="site-header"><div className="header-inner">
    <button className="brand" onClick={()=>navigate('dashboard')} aria-label="DTM 대시보드 홈">
      <BallMark size={43}/><span><strong>DTM</strong><small>DAS TENNIS MATCH</small></span>
    </button>
    <nav className="main-nav" aria-label="주요 메뉴">{links.map(([key,icon,label])=>
      <button key={key} onClick={()=>navigate(key)} className={active===key?'nav-active':''}
        aria-current={active===key?'page':undefined}><Icon name={icon} size={16}/>{label}</button>)}
    </nav>
    <div className="header-end"><span className="sync-state"><i className={online?'status-dot':'status-dot offline'}/>
      {online?'실시간 연동':'연결 확인 중'}</span><ShareLink/>
      <span className="club-avatar" title="DAS 테니스 클럽">DT</span></div>
  </div></header>
}

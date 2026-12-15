import { useEffect, useState } from 'react'
import Footer from './components/Footer'
import Header from './components/Header'
import { Hero, Kpis } from './components/Overview'
import Leaderboard from './components/Leaderboard'
import MatchFeed from './components/MatchFeed'
import Analytics from './components/Analytics'
import { Icon, BallMark } from './components/Icons'
import MatchEntry from './screens/MatchEntry'
import MatchEdit from './screens/MatchEdit'
import PlayerDetail from './screens/PlayerDetail'
import useClub from './lib/useClub'
import type { Teams } from './types'
import './index.css'
import './dashboard.css'
import './analytics.css'
const route=()=>window.location.hash.slice(1)||'dashboard'
const analysisRoutes=['monthly','pairs','players','records','matchup']
export default function App() {
  const {data,error,reload,setData}=useClub()
  const [view,setView]=useState(route)
  const [initialTeams,setInitialTeams]=useState<Teams>()
  const [notice,setNotice]=useState('')
  const [changed,setChanged]=useState(false)
  const [tab,setTab]=useState(analysisRoutes.includes(route())?route():'monthly')
  const editing=view.startsWith('edit/')
  const editRoute=/^edit\/(\d+)(?:\?player=(\d+))?$/.exec(view)
  const editMatch=editRoute ? data?.matches.find(m=>m.id===Number(editRoute[1])) : undefined
  const returnView=editRoute?.[2]?`player/${editRoute[2]}`:'records'
  const dashboard=view!=='new'&&!view.startsWith('player/')&&!editing
  const active=view.startsWith('player/')?'players':view==='new'||editing?'records':['records','players'].includes(view)?view:'dashboard'
  useEffect(()=>{
    document.title='DTM | DAS TENNIS MATCH'
    const onHash=()=>setView(route())
    window.addEventListener('hashchange',onHash)
    return()=>window.removeEventListener('hashchange',onHash)
  },[])
  useEffect(()=>{
    if(analysisRoutes.includes(view)){
      setTab(view)
      const id=window.setTimeout(()=>document.getElementById('club-statistics')?.scrollIntoView({behavior:'smooth',block:'start'}),70)
      return()=>window.clearTimeout(id)
    }else window.scrollTo({top:0,behavior:'instant'})
  },[view,!!data])
  useEffect(()=>{if(!notice)return;const t=window.setTimeout(()=>{setNotice('');setChanged(false)},5500);return()=>clearTimeout(t)},[notice])
  function navigate(to:string){
    if(to==='new')setInitialTeams(undefined)
    if(to===view&&analysisRoutes.includes(to))document.getElementById('club-statistics')?.scrollIntoView({behavior:'smooth'})
    else if(to===view)window.scrollTo({top:0,behavior:'smooth'})
    window.location.hash=to
  }
  async function refreshRecords(){
    const loaded=await reload()
    if(typeof BroadcastChannel!=='undefined'){const c=new BroadcastChannel('dtm-records');c.postMessage('saved');c.close()}
    setChanged(loaded)
    return loaded
  }
  async function onDeleted(alreadyRemoved:boolean){
    const loaded=await refreshRecords()
    const message=alreadyRemoved?'이미 삭제된 경기예요.':'경기를 삭제했어요.'
    setNotice(message+(loaded?' 남은 경기로 집계한 랭킹을 표시합니다.':' 다시 불러와 최신 기록을 확인하세요.'))
  }
  async function onSaved(edited=false){
    const loaded=await refreshRecords()
    setNotice(loaded?(edited?'경기 기록을 수정하고 랭킹을 갱신했어요.':'경기 기록이 저장되고 랭킹이 갱신되었어요.'):'경기는 저장되었어요. 다시 불러와 최신 순위를 확인하세요.')
    navigate('dashboard')
  }
  function selectTab(t:string){setTab(t);window.history.replaceState(null,'',`#${t}`);setView(t)}
  const onPlayer=(id:number)=>navigate(`player/${id}`)
  return <><Header active={active} navigate={navigate} online={!!data&&!error}/><main className="app-container">
    {error&&<div className="connection-error" role="alert"><Icon name="info" size={17}/>{error}<button onClick={reload}>다시 불러오기</button></div>}
    {!data&&!error&&<div className="loading-view" role="status"><BallMark size={44}/><p>클럽 기록을 불러오고 있어요.</p></div>}
    {data&&dashboard&&<div className="page-enter"><Hero onAdd={()=>navigate('new')}/><Kpis data={data}/>
      <div className="dashboard-grid"><Leaderboard data={data} onPlayer={onPlayer} changed={changed}/>
        <MatchFeed matches={data.matches} awards={data.awards} onPlayer={onPlayer} onDeleted={onDeleted}
          onAll={()=>navigate('records')} onRecommend={()=>navigate('matchup')}/></div>
      <Analytics data={data} tab={tab} setTab={selectTab} onPlayer={onPlayer}
        onUse={teams=>{setInitialTeams(teams);window.location.hash='new'}}/>
    </div>}
    {data&&view==='new'&&<div className="subpage page-enter"><MatchEntry members={data.members} initialTeams={initialTeams}
      onSaved={onSaved} onBack={()=>navigate('dashboard')} onMemberAdded={m=>setData(d=>d?{...d,members:[...d.members.filter(x=>x.id!==m.id),m]}:d)}/></div>}
    {data&&editing&&<div className="subpage page-enter">{editMatch ? <MatchEdit key={view} match={editMatch}
      backLabel={editRoute?.[2]?'개인 전적':'전체 경기'} onBack={()=>navigate(returnView)} onSaved={()=>onSaved(true)}/> :
      <div className="entry-screen"><p className="empty-note">경기 기록을 찾을 수 없어요.</p>
        <button className="entry-back" onClick={()=>navigate('records')}>전체 경기로 돌아가기</button></div>}</div>}
    {data&&view.startsWith('player/')&&<div className="subpage page-enter"><PlayerDetail key={view} revision={data.updated_at} id={Number(view.split('/')[1])}
      onBack={()=>navigate('dashboard')}/></div>}
    {data&&<Footer source={data.source}/>}
  </main>{notice&&<div className="toast" role="status"><Icon name="check" size={16}/>{notice}
    <button aria-label="알림 닫기" onClick={()=>setNotice('')}><Icon name="close" size={13}/></button></div>}</>
}

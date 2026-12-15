import type { Rank, Result } from '../types'
import { Icon } from './Icons'
import { rateText } from './ClubRecords'
const resultText = { W: '승', D: '무', L: '패' }
export function Form({results}:{results:Result[]}) {
  return <span className="recent-form" aria-label={`최근 경기: ${results.map(r=>resultText[r]).join(', ')}`}>
    {results.length?results.map((r,i)=><i key={i} className={`result result-${r}`}>{resultText[r]}</i>):'—'}
  </span>
}
function Medal({rank}:{rank:number}) {
  return <svg viewBox="0 0 32 37" width="28" height="31" fill="none" aria-hidden="true">
    <path d="m7 22-1 12 6-3 4 4 2-12m4-1 5 11-6-2-3 4-4-12" fill="currentColor" opacity=".65"/>
    <path d="m16 2 10 5 2 11-6.5 8H11l-7-8L6 7z" fill="currentColor"/>
    <path d="m16 6.5 7 3.6 1.1 7.3-4.3 5.3h-7.2l-4.6-5.3 1.5-7.3z" stroke="#fff" opacity=".5"/>
    <text x="16" y="18.5" textAnchor="middle" fill="#25313b" fontFamily="Arial" fontWeight="900" fontSize="11">{rank}</text>
  </svg>
}
export function LeaderCard({p,onOpen,order}:{p:Rank,onOpen:()=>void,order:number}) {
  return <button className={`leader-card medal-${order}`} onClick={onOpen} aria-label={`${p.rank}위 ${p.name} 개인 전적`}>
    <div className="card-lines"/><span className="rank-watermark">0{p.rank}</span>
    <div className="medal"><Medal rank={p.rank}/><span>RANK {String(p.rank).padStart(2,'0')}</span></div>
    <div className="leader-name">{p.name}<Icon name="upRight" size={14}/></div>
    <div className="leader-points">{p.points}<span>PT</span></div>
    <p className="leader-record">{p.wins}승 {p.draws}무 {p.losses}패 <i/> 승률 {rateText(p.win_rate)}%</p>
    <div className="leader-form"><Form results={p.recent}/>{p.streak>0?<span className="streak"><Icon name="flame" size={13}/>{p.streak}연승</span>:
      <span className="no-streak">최근 5경기</span>}</div>
  </button>
}
export function RankTable({ranks,onPlayer}:{ranks:Rank[],onPlayer:(id:number)=>void}) {
  return <div className="rank-scroll"><table className="rank-table"><thead><tr>
    <th>순위</th><th>선수명</th><th>경기</th><th>승률</th><th className="diff-column">득실차</th><th>최근 5경기</th><th>포인트</th>
  </tr></thead><tbody>{ranks.map(p=><tr key={p.id} onClick={()=>onPlayer(p.id)}>
    <td><b className="rank-number">{String(p.rank).padStart(2,'0')}</b>
      {p.change!==0&&<small className={`rank-move ${p.change>0?'rise':'fall'}`}
        aria-label={`이전 경기일 대비 ${Math.abs(p.change)}계단 ${p.change>0?'상승':'하락'}`}>
        {p.change>0?'▴':'▾'}{Math.abs(p.change)}
      </small>}
    </td>
    <td><button className="table-player" onClick={e=>{e.stopPropagation();onPlayer(p.id)}}>{p.name}</button></td>
    <td>{p.played}</td><td>{p.played?rateText(p.win_rate):'—'}{p.played>0&&<small>%</small>}</td>
    <td className="diff-column">{p.game_difference>0?'+':''}{p.game_difference??0}</td>
    <td><Form results={p.recent}/></td>
    <td className="table-points">{p.points}<small> PT</small></td></tr>)}</tbody></table></div>
}

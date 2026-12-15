import type { Rank } from '../types'
import { Icon } from './Icons'

export function rateText(rate: number) {
  return new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 }).format(rate)
}
export default function ClubRecords({awards,onPlayer}:{
  awards: { most_wins: Rank[]; highest_rate: Rank[] }
  onPlayer: (id: number) => void
}) {
  const records = [
    { label: '통산 최다승', icon: 'trophy', players: awards.most_wins, isWins: true },
    { label: '통산 최고 승률', icon: 'chart', players: awards.highest_rate, isWins: false },
  ]
  return <section className="club-records" aria-label="정회원 통산 기록">
    {records.map(({label,icon,players,isWins})=><div className="record-holder" key={label}>
      <div className="holder-label"><Icon name={icon} size={13}/>{label}</div>
      {players.length ? <>
        <div className="holder-names">{players.map(p=>
          <button onClick={()=>onPlayer(p.id)} key={p.id}>{p.name}</button>)}
        </div>
        <span>{isWins ? `${players[0].wins}승` : `${rateText(players[0].win_rate)}%`}
          <small> · 전체 기간</small></span>
      </> : <small>아직 기록이 없어요.</small>}
    </div>)}
  </section>
}

import type { Match } from '../types'

// A cumulative history by actual playing date; no interpolation of missing sessions.
export default function MiniTrend({matches,color,id}:{matches:Match[],color:string,id:string}) {
  const counts=new Map<string,number>()
  for (const match of matches) {
    const day=match.date.slice(0,10)
    counts.set(day,(counts.get(day)||0)+1)
  }
  if(counts.size<2)return null
  let sum=0
  const totals=[0,...Array.from(counts.keys()).sort().map(d=>{sum+=counts.get(d)!;return sum})]
  const points=totals.map((n,i)=>`${(i/(totals.length-1)*75).toFixed(2)},${(24-n/sum*21).toFixed(2)}`)
  const line=points.map((p,i)=>(i===0?'M':'L')+p).join(' ')
  return <svg className="kpi-trend" viewBox="0 0 76 28" role="img" aria-label={`경기일별 누적 경기 수: ${totals.slice(1).join(', ')}경기`}>
    <defs><linearGradient id={`trend-${id}`} x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stopColor={color} stopOpacity=".18"/>
      <stop offset="1" stopColor={color} stopOpacity="0"/>
    </linearGradient></defs>
    <path d={line+' L75,28 L0,28 Z'} fill={`url(#trend-${id})`}/>
    <path d={line} fill="none" stroke={color} strokeWidth="1.45" strokeLinejoin="round"/>
  </svg>
}

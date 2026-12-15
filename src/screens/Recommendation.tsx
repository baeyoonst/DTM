import { useEffect, useRef, useState } from 'react'
import type { Member } from '../types'
import { api } from '../lib/api'
import { Court, Icon, asPercent, errorMessage, readResponse } from './screenUtils'
import './screens.css'

type Teams = { team_a: number[]; team_b: number[] }
type Option = { team_a: Member[]; team_b: Member[]; rate_a: number; rate_b: number; gap: number }
type RecommendationData = { options: Option[]; limited: boolean }
type Props = { members: Member[]; onUse: (teams: Teams) => void }
const seats = [0, 1, 2, 3]
const gapLabel = (gap: number) => `${new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 }).format(gap)}%p`

export default function Recommendation({ members, onUse }: Props) {
  const [ids, setIds] = useState([0, 0, 0, 0])
  const [result, setResult] = useState<RecommendationData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const controllerRef = useRef<AbortController | null>(null)
  const roster = new Set(members.map(member => member.id))
  const count = ids.filter(id => roster.has(id)).length
  const complete = count === 4 && new Set(ids).size === 4
  const options = complete && result ? [...result.options].sort((a, b) => a.gap - b.gap) : []
  useEffect(() => () => controllerRef.current?.abort(), [])

  function select(index: number, id: number) {
    controllerRef.current?.abort()
    controllerRef.current = null
    setLoading(false)
    setIds(current => current.map((value, currentIndex) => currentIndex === index ? id : value))
    setResult(null)
    setError('')
  }

  async function getRecommendation() {
    if (!complete || controllerRef.current) return
    const controller = new AbortController()
    controllerRef.current = controller
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const data = await readResponse<RecommendationData>(await api(`recommend?ids=${ids.join(',')}`, { signal: controller.signal }), '대진을 계산하지 못했어요. 참가자를 확인해 주세요.')
      if (!controller.signal.aborted) setResult(data)
    } catch (error) {
      if (!controller.signal.aborted) setError(errorMessage(error, '대진을 계산하지 못했어요. 잠시 후 다시 시도해 주세요.'))
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null
        setLoading(false)
      }
    }
  }

  return <section className="rec-screen" aria-labelledby="rec-title">
    <header className="rec-header"><p className="rec-kicker">DOUBLES MATCHMAKER</p><h2 id="rec-title">균형 대진 추천</h2><p>참가자 4명을 고르면 실력이 비슷한 복식 대진을 계산해 드려요.</p></header>
    <div className="rec-layout">
      <section className="rec-panel rec-roster" aria-labelledby="rec-roster-title">
        <div className="rec-panel-head"><span className="rec-icon"><Icon name="users"/></span><div><h3 id="rec-roster-title">참가자 선택</h3><p>정회원과 게스트 모두 선택할 수 있어요.</p></div><b aria-label={`${count}명 선택됨`}>{count}/4</b></div>
        <div className="rec-seats">{seats.map(index => <label className="rec-seat" key={index}><span>선수 {index + 1}</span><select value={roster.has(ids[index]) ? ids[index] : ''} onChange={event => select(index, Number(event.target.value))}>
          <option value="">참가자 선택</option>{members.map(member => <option key={member.id} value={member.id} disabled={ids.some((id, i) => i !== index && id === member.id)}>{member.name}{member.guest ? ' · 게스트' : ''}</option>)}
        </select></label>)}</div>
        <button className="rec-primary" type="button" onClick={getRecommendation} disabled={!complete || loading}><Icon name="shuffle"/>{loading ? '대진 계산 중…' : '대진 추천 받기'}</button>
        {members.length < 4 && <p className="rec-note"><Icon name="info" size={16}/> 참가자가 4명 이상 필요합니다. 경기 기록 화면에서 참가자를 추가할 수 있어요.</p>}
      </section>
      <section className="rec-panel rec-results" aria-labelledby="rec-results-title" aria-busy={loading}>
        <div className="rec-panel-head"><span className="rec-icon"><Icon name="target"/></span><div><h3 id="rec-results-title">대진 비교</h3><p>두 팀의 보정 승률 평균 차이가 작을수록 균형이 좋아요.</p></div></div>
        {error && <p className="rec-error" role="alert">{error}</p>}
        {!options.length && <div className="rec-empty" role="status"><Court className="rec-court"/><strong>{loading ? '가능한 조합을 비교하고 있어요' : error ? '추천을 다시 시도해 주세요' : result && complete ? '비교할 대진이 없어요' : '아직 추천 대진이 없어요'}</strong><span>{loading ? '참가자의 보정 승률을 계산 중입니다.' : '참가자 4명을 고르고 대진 추천을 받아 보세요.'}</span></div>}
        {!!options.length && <>
          {result?.limited && <p className="rec-note" role="status"><Icon name="info" size={16}/> 일부 참가자의 경기 기록이 부족해 평균에 가깝게 보정했어요.</p>}
          {options.map((option, index) => <article className={`rec-option${index === 0 ? ' rec-option-best' : ''}`} key={`${option.team_a.map(member => member.id).join('-')}:${option.team_b.map(member => member.id).join('-')}`}>
            <div className="rec-option-head"><strong>{index === 0 ? <><Icon name="check" size={15}/> 추천 대진</> : `대안 ${index}`}</strong><span>승률 차이 <b>{gapLabel(option.gap)}</b></span></div>
            <div className="rec-option-teams">{([{ name: 'A팀', team: option.team_a, rate: option.rate_a }, { name: 'B팀', team: option.team_b, rate: option.rate_b }]).map(side => <div key={side.name}><span>{side.name} <b>{asPercent(side.rate)}</b></span><ul>{side.team.map(member => <li key={member.id}>{member.name}{member.guest && <small>게스트</small>}</li>)}</ul></div>)}</div>
            {index === 0 && <button className="rec-use" type="button" onClick={() => onUse({ team_a: option.team_a.map(member => member.id), team_b: option.team_b.map(member => member.id) })}>추천 대진으로 경기 기록 <Icon name="next" size={17}/></button>}
          </article>)}
        </>}
      </section>
    </div>
  </section>
}

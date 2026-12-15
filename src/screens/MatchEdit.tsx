import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { Match } from '../types'
import { api } from '../lib/api'
import { officialResult, resultText, scoreWinner, teamPoints } from '../lib/matchResult'
import type { Correction, Winner } from '../lib/matchResult'
import { Court, Icon, displayDate, errorMessage, readResponse } from './screenUtils'
import EditConfirm from './EditConfirm'
import './screens.css'
import './edit.css'

type Props = { match: Match; onBack: () => void; backLabel: string; onSaved: () => Promise<void> }
const sides = ['a', 'b'] as const
const isScore = (s: string) => /^\d+$/.test(s) && Number(s) <= 99
const modes = [null, 'a', 'draw', 'b'] as const

export default function MatchEdit({ match, onBack, backLabel, onSaved }: Props) {
  const [scores, setScores] = useState({ a: String(match.score_a), b: String(match.score_b) })
  const [override, setOverride] = useState<Winner | null>(match.result_override ?? null)
  const [errors, setErrors] = useState({ a: false, b: false })
  const [pending, setPending] = useState<Correction | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const lock = useRef(false)
  const ready = sides.every(s => isScore(scores[s]))
  const draft = { score_a: Number(scores.a), score_b: Number(scores.b), result_override: override }
  const winner = officialResult(draft)
  const auto = scoreWinner(draft.score_a, draft.score_b)
  const changed = !ready || draft.score_a !== match.score_a || draft.score_b !== match.score_b
    || override !== (match.result_override ?? null)

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !changed) return
    const invalid = { a: !isScore(scores.a), b: !isScore(scores.b) }
    setErrors(invalid)
    if (!ready) {
      event.currentTarget.querySelector<HTMLInputElement>(invalid.a ? '#correct-a' : '#correct-b')?.focus()
      return
    }
    setError('')
    setPending(draft)
  }
  async function save() {
    if (!pending || lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      const res = await api(`matches/${match.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pending),
      })
      if (!res.ok) await readResponse(res, '수정할 수 없어요. 점수와 결과를 확인해 주세요.')
    } catch (e) {
      setError(errorMessage(e, '저장하지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요.'))
      lock.current = false
      setBusy(false)
      return
    }
    await onSaved()
  }
  return <div className="entry-screen correct-screen">
    <header className="entry-header"><button type="button" className="entry-back" disabled={busy} onClick={onBack}>
      <Icon name="arrow" size={15}/>{backLabel}</button>
      <p className="entry-kicker">MATCH RECORD <span>/</span> EDIT</p>
      <h1>경기 기록 수정</h1>
      <p>점수와 공식 결과를 정정합니다. 경기일과 참가자는 바뀌지 않습니다.</p>
    </header>
    <form className="entry-layout" noValidate onSubmit={review}>
      <div className="entry-fields"><section className="entry-panel correct-board" aria-labelledby="score-title">
        <div className="entry-panel-head"><span className="entry-icon"><Icon name="court"/></span>
          <div><h2 id="score-title">스코어 수정</h2><p>{displayDate(match.date)} · 경기 #{match.id}</p></div>
          <span className={`game-type ${match.kind}`}>{match.kind === 'doubles' ? '복식' : '단식'}</span></div>
        <div className="correct-teams">{sides.map(s => <div key={s} className={`correct-team team-${s}`}>
          <div className="correct-team-tag">TEAM {s.toUpperCase()}</div>
          <strong>{match[`team_${s}`].map(p => p.name + (p.guest ? ' (게스트)' : '')).join(' · ')}</strong>
          <div className="entry-field"><label htmlFor={`correct-${s}`}>{s.toUpperCase()}팀 점수</label>
            <input id={`correct-${s}`} type="number" inputMode="numeric" min="0" max="99" step="1" required
              value={scores[s]} aria-invalid={errors[s]} aria-describedby={errors[s] ? `error-${s}` : undefined}
              onChange={e => {setScores({ ...scores, [s]: e.target.value }); setErrors({ ...errors, [s]: false })}}/>
            {errors[s] && <span id={`error-${s}`} className="entry-error">0~99의 정수를 입력해 주세요.</span>}
          </div></div>)}</div>
      </section>
      <section className="entry-panel" aria-labelledby="outcome-title"><div className="entry-panel-head">
        <span className="entry-icon"><Icon name="trophy"/></span><div><h2 id="outcome-title">공식 결과</h2>
          <p>점수로 판정하거나, 승패만 따로 지정할 수 있습니다.</p></div></div>
        <fieldset className="correct-modes" aria-label="공식 결과 선택">{modes.map(mode =>
          <label key={mode ?? 'auto'}><input type="radio" name="result-mode" checked={override === mode}
            onChange={() => setOverride(mode)}/><span>{mode ? resultText[mode] : '점수에 따라 자동'}</span></label>
        )}</fieldset>
        {ready && override && override !== auto && <p className="correct-warning" role="status">
          <Icon name="info" size={16}/>점수상 {resultText[auto]}이지만, 공식 결과는 {resultText[override]}로 반영됩니다.</p>}
      </section></div>
      <aside className="entry-summary"><section className="entry-panel entry-preview" aria-live="polite">
        <p className="entry-kicker">POINT PREVIEW</p><h2>예상 승점</h2>
        <Court className="entry-court" doubles={match.kind === 'doubles'}/>
        <div className="entry-preview-board">{sides.map(s => {
          const guests = match[`team_${s}`].every(p => p.guest)
          const label = winner === 'draw' ? '무승부' : s === winner ? '승리' : '패배'
          return <div className="entry-preview-team" key={s}><strong>{s.toUpperCase()}팀</strong>
            <span>{ready ? label : '점수 대기'}</span><b>{ready ? `+${guests ? 0 : teamPoints(winner, s)}` : '—'}
              <small> P</small></b></div>
        })}</div>
        <p className="entry-preview-rule"><Icon name="info" size={16}/><span>승리 3점 · 무승부 1점 · 패배 0점<br/>
          정회원 1인 기준이며, 득실차는 입력한 점수를 따릅니다.</span></p>
      </section><button className="entry-primary" type="submit" disabled={busy || !changed}>
        <Icon name="next" size={17}/>수정 내용 확인</button></aside>
    </form>
    {pending && <EditConfirm match={match} next={pending} error={error} busy={busy}
      cancel={() => { if (!lock.current) setPending(null) }} confirm={save}/>}
  </div>
}

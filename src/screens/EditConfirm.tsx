import { useEffect, useRef } from 'react'
import type { Match } from '../types'
import { officialResult, resultText, scoreWinner } from '../lib/matchResult'
import type { Correction } from '../lib/matchResult'
import { Icon, displayDate } from './screenUtils'

type Props = {
  match: Match
  next: Correction
  busy: boolean
  error: string
  cancel: () => void
  confirm: () => void
}

export default function EditConfirm({ match, next, busy, error, cancel, confirm }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    const previousFocus = document.activeElement
    dialog.showModal()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      dialog.close()
      document.body.style.overflow = overflow
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus()
    }
  }, [])
  const differs = officialResult(next) !== scoreWinner(next.score_a, next.score_b)
  return <dialog ref={ref} className="correct-dialog" aria-labelledby="confirm-title" aria-describedby="confirm-help"
    onCancel={e => { e.preventDefault(); if (!busy) cancel() }}>
    <p className="entry-kicker">RECORD REVIEW <span>/</span> #{match.id}</p>
    <h2 id="confirm-title">경기 기록을 수정할까요?</h2>
    <p id="confirm-help">아래 내용으로 기존 기록을 덮어씁니다. 경기 수는 그대로 유지됩니다.</p>
    <div className="correct-identity"><span>{displayDate(match.date)} · {match.kind === 'doubles' ? '복식' : '단식'}</span>
      {(['a', 'b'] as const).map(s => <div key={s}><b>{s.toUpperCase()}팀</b>
        {match[`team_${s}`].map(p => p.name + (p.guest ? ' (게스트)' : '')).join(' · ')}</div>)}
    </div>
    <table className="correct-compare"><thead><tr><th scope="col">항목</th><th scope="col">수정 전</th>
      <th scope="col">수정 후</th></tr></thead><tbody>
      <tr><th scope="row">점수 <small>A : B</small></th><td>{match.score_a} : {match.score_b}</td>
        <td>{next.score_a} : {next.score_b}</td></tr>
      <tr><th scope="row">공식 결과</th><td>{resultText[officialResult(match)]}</td>
        <td>{resultText[officialResult(next)]}</td></tr>
      <tr><th scope="row">판정 방식</th><td>{match.result_override ? '직접 지정' : '점수에 따라 자동'}</td>
        <td>{next.result_override ? '직접 지정' : '점수에 따라 자동'}</td></tr>
    </tbody></table>
    {differs && <p className="correct-warning"><Icon name="info" size={16}/>
      점수상 결과와 다릅니다. 승점은 직접 지정한 {resultText[officialResult(next)]} 기준으로 집계합니다.</p>}
    {error && <p role="alert" className="entry-server-error">{error}</p>}
    <div className="correct-dialog-actions"><button type="button" className="entry-secondary" disabled={busy}
      autoFocus onClick={cancel}>돌아가기</button>
      <button type="button" className="entry-primary" disabled={busy} onClick={confirm}>
        <Icon name="check" size={16}/>{busy ? '저장 중…' : '수정 확정'}</button></div>
  </dialog>
}

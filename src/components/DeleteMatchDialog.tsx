import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import type { Match } from '../types'
import { officialResult, resultText } from '../lib/matchResult'
import { Icon } from './Icons'
import './deleteMatch.css'

type Props = {
  match: Match
  onCancel: () => void
  onDeleted: (alreadyRemoved: boolean) => Promise<void>
}

export default function DeleteMatchDialog({ match, onCancel, onDeleted }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const lock = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const modal = dialog.current!
    const trigger = document.activeElement
    const overflow = document.body.style.overflow
    modal.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      modal.close()
      document.body.style.overflow = overflow
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true })
      else document.getElementById('recent-games-title')?.focus({ preventScroll: true })
    }
  }, [])
  async function remove() {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    let alreadyRemoved = false
    try {
      const response = await api(`matches/${match.id}`, { method: 'DELETE' })
      alreadyRemoved = response.status === 404
      if (!response.ok && !alreadyRemoved) throw new Error()
    } catch {
      setError('삭제 여부를 확인하지 못했어요. 연결을 확인하고 다시 시도해 주세요.')
      lock.current = false
      setBusy(false)
      return
    }
    await onDeleted(alreadyRemoved)
  }
  return <dialog ref={dialog} className="remove-dialog" aria-labelledby="remove-match-title"
    aria-describedby="remove-match-help" onCancel={e => { e.preventDefault(); if (!lock.current) onCancel() }}>
    <div className="remove-eyebrow"><Icon name="trash" size={15}/>경기 기록 관리</div>
    <h2 id="remove-match-title">이 경기를 삭제할까요?</h2>
    <div className="remove-game">
      <div className="remove-meta"><time dateTime={match.date}>{match.date.replace(/-/g, '.')}</time>
        <span>{match.kind === 'doubles' ? '복식' : '단식'} · #{match.id}</span></div>
      {(['a', 'b'] as const).map(side => <div className="remove-team" key={side}>
        <small>{side.toUpperCase()}팀</small><span>{match[`team_${side}`].map(m => m.name).join(' · ')}</span>
        <strong>{match[`score_${side}`]}</strong></div>)}
      {match.result_override && <small className="remove-result">공식 결과 · {resultText[officialResult(match)]}</small>}
    </div>
    <p id="remove-match-help">삭제한 경기는 복구할 수 없어요. 랭킹과 개인·월간 전적은 남은 경기로 다시 계산합니다.</p>
    {error && <p role="alert" className="remove-error">{error}</p>}
    <div className="remove-actions"><button type="button" autoFocus disabled={busy} onClick={onCancel}>취소</button>
      <button type="button" disabled={busy} className="remove-confirm" onClick={remove}>
        <Icon name="trash" size={15}/>{busy ? '삭제 중…' : '경기 삭제'}</button></div>
  </dialog>
}

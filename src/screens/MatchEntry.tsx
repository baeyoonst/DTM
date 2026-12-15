import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { Member } from '../types'
import { api } from '../lib/api'
import { Court, Icon, errorMessage, readResponse } from './screenUtils'
import './screens.css'
type Teams = { team_a: number[]; team_b: number[] }
type Props = { members: Member[]; initialTeams?: Teams; onSaved: () => void; onBack: () => void; onMemberAdded: (member: Member) => void }
type Kind = 'singles' | 'doubles'
type Side = 'a' | 'b'
type Position = 'fore' | 'back' | 'unknown'
type Errors = Partial<Record<'date' | 'teams' | 'score_a' | 'score_b', string>>
const MAX_SCORE = 99
const localDate = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}
const validScore = (value: string) => /^\d+$/.test(value) && Number(value) <= MAX_SCORE
const preview = (own: number, other: number) => own === other ? { label: '무승부', points: 1 } : own > other ? { label: '승리', points: 3 } : { label: '패배', points: 0 }
export default function MatchEntry({ members, initialTeams, onSaved, onBack, onMemberAdded }: Props) {
  const [kind, setKind] = useState<Kind>(() => initialTeams?.team_a.length === 1 && initialTeams.team_b.length === 1 ? 'singles' : 'doubles')
  const [date, setDate] = useState(localDate)
  const [slots, setSlots] = useState(() => [initialTeams?.team_a[0] ?? 0, initialTeams?.team_a[1] ?? 0, initialTeams?.team_b[0] ?? 0, initialTeams?.team_b[1] ?? 0])
  const [positions, setPositions] = useState<Record<number, Position>>({})
  const [scores, setScores] = useState<Record<Side, string>>({ a: '', b: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)
  const submitLock = useRef(false)
  const [added, setAdded] = useState<Member[]>([])
  const [memberForm, setMemberForm] = useState(false)
  const [memberName, setMemberName] = useState('')
  const [memberGuest, setMemberGuest] = useState(true)
  const [memberError, setMemberError] = useState('')
  const [adding, setAdding] = useState(false)
  const [memberNotice, setMemberNotice] = useState('')
  const addLock = useRef(false)
  const addToggle = useRef<HTMLButtonElement>(null)
  const newNameInput = useRef<HTMLInputElement>(null)
  const returnFocus = useRef(false)
  const formRef = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (memberForm && !adding && !memberError && !memberName) newNameInput.current?.focus()
    if (!memberForm && !adding && returnFocus.current) {
      returnFocus.current = false
      addToggle.current?.focus()
    }
  }, [memberForm, adding, memberError, memberName])
  const pool = [...new Map([...members, ...added].map(member => [member.id, member])).values()]
  const memberMap = new Map(pool.map(member => [member.id, member]))
  const active = kind === 'doubles' ? [0, 1, 2, 3] : [0, 2]
  const teamA = active.filter(index => index < 2).map(index => slots[index])
  const teamB = active.filter(index => index >= 2).map(index => slots[index])
  const scoreReady = validScore(scores.a) && validScore(scores.b)
  const scoreA = Number(scores.a)
  const scoreB = Number(scores.b)
  function selectSlot(index: number, value: number) {
    setSlots(current => current.map((id, i) => i === index ? value : id))
    setErrors(current => ({ ...current, teams: undefined }))
  }
  function chooseKind(value: Kind) {
    if (value === kind) return
    setKind(value)
    setErrors(current => ({ ...current, teams: undefined }))
    if (value === 'singles') setSlots(current => [current[0], 0, current[2], 0])
  }
  async function addMember() {
    if (addLock.current || submitLock.current) return
    const name = memberName.trim()
    if (!name || name.length > 40) {
      setMemberError('이름을 1~40자로 입력해 주세요.')
      newNameInput.current?.focus()
      return
    }
    addLock.current = true
    setAdding(true)
    setMemberError('')
    setMemberNotice('')
    try {
      const response = await api('members', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, guest: memberGuest }) })
      const member = await readResponse<Member>(response, '참가자를 추가할 수 없어요. 이름을 확인해 주세요.')
      setAdded(list => [...list, member])
      onMemberAdded(member)
      setMemberName('')
      returnFocus.current = true
      setMemberForm(false)
      setMemberNotice(`${member.name} 님을 참가자 목록에 추가했어요.`)
    } catch (error) {
      setMemberError(errorMessage(error, '참가자를 추가하지 못했어요. 잠시 후 다시 시도해 주세요.'))
    } finally {
      addLock.current = false
      setAdding(false)
    }
  }
  async function saveMatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitLock.current || addLock.current) return
    const nextErrors: Errors = {}
    const all = [...teamA, ...teamB]
    const dateInput = formRef.current?.querySelector<HTMLInputElement>('#entry-date')
    if (!date || dateInput?.validity.badInput || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date > localDate()) nextErrors.date = '오늘 또는 그 이전의 경기일을 선택해 주세요.'
    if (all.some(id => !memberMap.has(id))) nextErrors.teams = '두 팀의 참가자를 모두 선택해 주세요.'
    else if (new Set(all).size !== all.length) nextErrors.teams = '한 경기에 같은 참가자를 두 번 배정할 수 없어요.'
    if (!validScore(scores.a)) nextErrors.score_a = `A팀 점수를 0~${MAX_SCORE} 사이의 정수로 입력해 주세요.`
    if (!validScore(scores.b)) nextErrors.score_b = `B팀 점수를 0~${MAX_SCORE} 사이의 정수로 입력해 주세요.`
    setErrors(nextErrors)
    setSubmitError('')
    if (Object.keys(nextErrors).length) {
      const field = nextErrors.date ? '#entry-date' : nextErrors.teams ? `#entry-player-${active.find(index => !memberMap.has(slots[index])) ?? 0}` : nextErrors.score_a ? '#entry-score-a' : '#entry-score-b'
      formRef.current?.querySelector<HTMLElement>(field)?.focus()
      return
    }
    submitLock.current = true
    setSaving(true)
    try {
      const response = await api('matches', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, kind, team_a: teamA, team_b: teamB, score_a: scoreA, score_b: scoreB, positions: kind === 'doubles' ? Object.fromEntries(all.map(id => [id, positions[id] ?? 'unknown'])) : {} }),
      })
      if (!response.ok) await readResponse(response, '경기를 저장할 수 없어요. 입력 내용을 확인해 주세요.')
    } catch (error) {
      setSubmitError(errorMessage(error, '경기 저장에 실패했어요. 연결을 확인하고 다시 시도해 주세요.'))
      submitLock.current = false
      setSaving(false)
      return
    }
    onSaved()
  }
  return (
    <div className="entry-screen">
      <header className="entry-header">
        <button className="entry-back" type="button" onClick={onBack} disabled={saving || adding}><Icon name="arrow" size={16}/> 대시보드</button>
        <p className="entry-kicker">MATCH RECORD <span>/</span> 01</p>
        <h1>경기 기록 추가</h1>
        <p>경기일과 참가자, 스코어를 입력하면 랭킹과 개인 전적이 자동으로 갱신됩니다.</p>
      </header>
      <form ref={formRef} className="entry-layout" onSubmit={saveMatch} noValidate>
        <fieldset className="entry-fields" aria-label="경기 입력 항목" disabled={saving || adding}>
          <section className="entry-panel" aria-labelledby="entry-basics-title">
            <div className="entry-panel-head"><span className="entry-icon"><Icon name="calendar"/></span><div><h2 id="entry-basics-title">경기 정보</h2><p>경기 날짜와 경기 방식을 정해 주세요.</p></div></div>
            <div className="entry-basics">
              <div className="entry-field">
                <label htmlFor="entry-date">경기일</label>
                <input id="entry-date" type="date" value={date} max={localDate()} required aria-invalid={!!errors.date} aria-describedby={errors.date ? 'entry-date-error' : undefined} onChange={event => {setDate(event.target.value); setErrors(current => ({ ...current, date: undefined }))}} />
                {errors.date && <span id="entry-date-error" className="entry-error">{errors.date}</span>}
              </div>
              <fieldset className="entry-kind"><legend>경기 방식</legend><div className="entry-segment">
                {(['singles', 'doubles'] as const).map(value => <label key={value}><input name="entry-kind" type="radio" checked={kind === value} onChange={() => chooseKind(value)}/><span>{value === 'singles' ? '단식' : '복식'}</span></label>)}
              </div></fieldset>
            </div>
          </section>
          <section className="entry-panel" aria-labelledby="entry-teams-title">
            <div className="entry-panel-head entry-panel-action"><span className="entry-icon"><Icon name="users"/></span><div><h2 id="entry-teams-title">참가자 배정</h2><p>{kind === 'doubles' ? '팀별 두 명을 고르고 리턴 위치를 선택해 주세요.' : '팀별 한 명을 선택해 주세요.'}</p></div><button type="button" ref={addToggle} className="entry-secondary" aria-expanded={memberForm} aria-controls={memberForm ? 'entry-add-member' : undefined} onClick={() => {setMemberForm(open => !open); setMemberError('')}}><Icon name={memberForm ? 'close' : 'plus'} size={16}/> {memberForm ? '추가 닫기' : '참가자 추가'}</button></div>
            {memberForm && <div id="entry-add-member" className="entry-member-form">
              <div className="entry-field"><label htmlFor="entry-member-name">참가자 이름</label><input ref={newNameInput} id="entry-member-name" value={memberName} maxLength={40} placeholder="이름 입력" aria-invalid={!!memberError} aria-describedby={memberError ? 'entry-member-error' : undefined} onChange={event => {setMemberName(event.target.value); setMemberError('')}} onKeyDown={event => {if (event.key === 'Enter' && !event.nativeEvent.isComposing) {event.preventDefault(); void addMember()}}}/></div>
              <div className="entry-field"><label htmlFor="entry-member-kind">참가 구분</label><select id="entry-member-kind" value={memberGuest ? 'guest' : 'member'} onChange={event => setMemberGuest(event.target.value === 'guest')}><option value="guest">게스트</option><option value="member">정회원</option></select></div>
              <button type="button" className="entry-secondary" onClick={addMember}>{adding ? '추가 중…' : '목록에 추가'}</button>
              {memberError && <span id="entry-member-error" className="entry-error" role="alert">{memberError}</span>}
            </div>}
            {memberNotice && <p className="entry-notice" role="status"><Icon name="check" size={15}/>{memberNotice}</p>}
            <div className="entry-teams">
              {(['a', 'b'] as const).map((side, group) => <fieldset className={`entry-team entry-team-${side}`} key={side}>
                <legend><span>{side.toUpperCase()}</span> {side.toUpperCase()}팀</legend>
                {active.filter(index => Math.floor(index / 2) === group).map((index, seat) => {
                  const player = memberMap.get(slots[index])
                  return <div className="entry-seat" key={index}>
                    <div className="entry-field"><label htmlFor={`entry-player-${index}`}>{kind === 'doubles' ? `선수 ${seat + 1}` : '선수'} {player?.guest && <span className="entry-guest">게스트</span>}</label>
                      <select id={`entry-player-${index}`} required value={slots[index] || ''} aria-invalid={!!errors.teams} aria-describedby={errors.teams ? 'entry-teams-error' : undefined} onChange={event => selectSlot(index, Number(event.target.value))}>
                        <option value="">참가자 선택</option>
                        {pool.map(member => <option key={member.id} value={member.id} disabled={active.some(other => other !== index && slots[other] === member.id)}>{member.name}{member.guest ? ' · 게스트' : ''}</option>)}
                      </select>
                    </div>
                    {kind === 'doubles' && <div className="entry-field"><label htmlFor={`entry-position-${index}`}>리턴 위치</label><select id={`entry-position-${index}`} disabled={!player} value={player ? positions[player.id] ?? 'unknown' : 'unknown'} onChange={event => {if (player) setPositions(current => ({ ...current, [player.id]: event.target.value as Position }))}}><option value="unknown">미기록</option><option value="fore">포</option><option value="back">백</option></select></div>}
                  </div>
                })}
              </fieldset>)}
            </div>
            {errors.teams && <p id="entry-teams-error" className="entry-error">{errors.teams}</p>}
          </section>
          <section className="entry-panel" aria-labelledby="entry-score-title">
            <div className="entry-panel-head"><span className="entry-icon"><Icon name="target"/></span><div><h2 id="entry-score-title">스코어 입력</h2><p>양 팀의 최종 스코어를 입력해 주세요.</p></div></div>
            <div className="entry-score-grid">
              {(['a', 'b'] as const).map(side => <div className="entry-field" key={side}>
                <label htmlFor={`entry-score-${side}`}>{side.toUpperCase()}팀 스코어</label>
                <input id={`entry-score-${side}`} type="number" inputMode="numeric" min="0" max={MAX_SCORE} step="1" placeholder="0" required value={scores[side]} aria-invalid={!!errors[`score_${side}`]} aria-describedby={errors[`score_${side}`] ? `entry-score-${side}-error` : undefined} onChange={event => {setScores(current => ({ ...current, [side]: event.target.value })); setErrors(current => ({ ...current, [`score_${side}`]: undefined }))}}/>
                {errors[`score_${side}`] && <span id={`entry-score-${side}-error`} className="entry-error">{errors[`score_${side}`]}</span>}
              </div>)}
            </div>
          </section>
        </fieldset>
        <aside className="entry-summary" aria-label="경기 저장과 포인트 미리보기">
          <section className="entry-panel entry-preview" aria-labelledby="entry-preview-title">
            <p className="entry-kicker">POINT PREVIEW</p>
            <h2 id="entry-preview-title">포인트 미리보기</h2>
            <Court className="entry-court" doubles={kind === 'doubles'}/>
            <div className="entry-preview-board" aria-live="polite">
              {(['a', 'b'] as const).map(side => {
                const outcome = scoreReady ? (side === 'a' ? preview(scoreA, scoreB) : preview(scoreB, scoreA)) : null
                const ids = side === 'a' ? teamA : teamB
                const roster = ids.flatMap(id => memberMap.has(id) ? [memberMap.get(id)!] : [])
                const guestOnly = roster.length === ids.length && roster.every(member => member.guest)
                return <div className="entry-preview-team" key={side}>
                  <strong>{side.toUpperCase()}팀</strong>
                  <span>{outcome ? guestOnly ? `${outcome.label} · 게스트만 참가` : outcome.label : '점수 대기'}</span>
                  <b>{outcome && !guestOnly ? `+${outcome.points}` : '—'}<small>{outcome && !guestOnly ? ' P' : ''}</small></b>
                </div>
              })}
            </div>
            <p className="entry-preview-rule"><Icon name="info" size={17}/> <span>승리 3점 · 무승부 1점 · 패배 0점<br/>포인트는 정회원에게만 반영됩니다.</span></p>
          </section>
          <button className="entry-primary" type="submit" disabled={saving || adding}><Icon name="save"/> {saving ? '경기 저장 중…' : '경기 저장하기'}</button>
          {submitError && <p className="entry-server-error" role="alert">{submitError}</p>}
        </aside>
      </form>
    </div>
  )
}

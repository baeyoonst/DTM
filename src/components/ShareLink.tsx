import { useEffect, useRef, useState } from 'react'
import { shareTarget } from '../lib/shareTarget'
import { BallMark, Icon } from './Icons'
import './share.css'
type Target = ReturnType<typeof shareTarget>
function ShareDialog({ target, onClose }: { target: Target; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const [feedback, setFeedback] = useState<'ready' | 'copied' | 'manual'>('ready')
  useEffect(() => {
    const el = dialog.current!
    const previous = document.activeElement
    el.showModal()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = overflow
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [])
  async function copy() {
    try {
      await navigator.clipboard.writeText(target.url)
      setFeedback('copied')
    } catch {
      field.current?.focus()
      field.current?.select()
      let copied = false
      try { copied = document.execCommand('copy') } catch { /* Manual copy remains available. */ }
      setFeedback(copied ? 'copied' : 'manual')
    }
  }
  return <dialog className="share-dialog" ref={dialog} aria-labelledby="share-title" aria-describedby="share-access"
    onCancel={e => { e.preventDefault(); onClose() }}>
    <div className="share-heading"><span className="share-kicker"><BallMark size={21}/>DTM <i/> CLUB LINK</span>
      <button className="share-close" type="button" aria-label="공유 창 닫기" onClick={onClose}>
        <Icon name="close" size={17}/></button></div>
    <h2 id="share-title">링크 공유</h2>
    <p className="share-intro">지금 보고 있는 화면을 클럽 멤버에게 보내세요.</p>
    <div className="share-destination"><svg aria-hidden="true" width="56" height="42" viewBox="0 0 56 42">
      <g stroke="currentColor" strokeWidth="1.3" fill="none"><rect x="3" y="5" width="50" height="32" rx="1"/>
        <path d="M3 10h50M3 32h50M14 10v22M42 10v22M14 21h28M28 3v36"/></g></svg>
      <div><span>공유할 화면</span><strong>{target.label}</strong></div></div>
    <div className="share-access" id="share-access"><Icon name="users" size={17}/>
      <p>링크를 받은 누구나 로그인 없이 랭킹을 조회하고 경기 기록을 추가·수정하거나 최근 경기를 삭제할 수 있어요.</p></div>
    <label className="share-url-label" htmlFor="club-share-url">화면 링크</label>
    <input ref={field} id="club-share-url" className="share-url" readOnly value={target.url}
      dir="ltr" spellCheck={false} onFocus={e => e.target.select()}/>
    {target.note && <p className="share-note">{target.note}</p>}
    <button className="primary-btn share-copy" type="button" onClick={copy} autoFocus>
      <Icon name={feedback === 'copied' ? 'check' : 'copy'} size={16}/>
      {feedback === 'copied' ? '복사 완료' : '링크 복사'}</button>
    <div role="status" className="share-feedback">{feedback === 'manual'
      ? '자동 복사가 제한되어 있어요. 선택된 주소를 직접 복사해 주세요.'
      : feedback === 'copied' ? '링크를 복사했어요. 대화방에 붙여넣어 주세요.' : ''}</div>
  </dialog>
}
export default function ShareLink() {
  const [target, setTarget] = useState<Target | null>(null)
  return <><button className="header-share" type="button" aria-haspopup="dialog" onClick={() =>
    setTarget(shareTarget(window.location.href, import.meta.env.VITE_PUBLIC_APP_URL))}>
    <Icon name="link" size={15}/>링크 공유</button>
    {target && <ShareDialog target={target} onClose={() => setTarget(null)}/>}</>
}

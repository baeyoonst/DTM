import type { Match } from '../types'
import { Icon } from './Icons'

export default function EditMatchLink({match, player}: {match: Match; player?: number}) {
  return <a className="edit-match-link" href={`#edit/${match.id}${player ? `?player=${player}` : ''}`}
    aria-label={`${match.date} 경기 ${match.id}번 수정`}>
    <Icon name="edit" size={13}/>수정
  </a>
}

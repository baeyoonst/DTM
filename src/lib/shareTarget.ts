const pages: Record<string, string> = {
  dashboard: '클럽 대시보드',
  monthly: '월별 랭킹',
  pairs: '복식 조합 승률',
  players: '선수 프로필',
  records: '전체 경기 기록',
  matchup: '대진 추천',
  new: '경기 기록 추가',
}

export function shareTarget(href: string, publicBase?: string) {
  const current = new URL(href)
  let base = new URL(current.origin + current.pathname)
  if (publicBase) {
    try {
      const configured = new URL(publicBase)
      if (/^https?:$/.test(configured.protocol) && !configured.username && !configured.password) {
        base = new URL(configured.origin + configured.pathname)
      }
    } catch { /* An unset or invalid deployment address must not break the current app. */ }
  }
  const route = current.hash.slice(1)
  const edit = /^edit\/(\d+)(?:\?player=\d+)?$/.exec(route)
  const player = /^player\/\d+$/.test(route)
  let label = '클럽 대시보드'
  if (Object.prototype.hasOwnProperty.call(pages, route)) label = pages[route]
  else if (edit) label = `경기 기록 수정 · #${edit[1]}`
  else if (player) label = '개인 전적 상세'
  base.hash = edit || player || Object.prototype.hasOwnProperty.call(pages, route) ? route : 'dashboard'

  const host = base.hostname
  const local = /^(localhost|.*\.localhost|\[::1\]|0\.0\.0\.0|127\..*|10\..*|192\.168\..*|172\.(1[6-9]|2\d|3[01])\..*)$/.test(host)
  const note = local ? '로컬 주소입니다. 외부에 보내려면 배포된 앱에서 링크를 복사해 주세요.'
    : base.pathname.startsWith('/v2/preview/') ? '미리보기 주소입니다. 외부 접근 여부는 호스팅의 공개 설정을 따릅니다.' : ''
  return { url: base.href, label, note }
}

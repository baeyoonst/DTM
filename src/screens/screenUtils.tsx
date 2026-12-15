import type { ReactNode } from 'react'

const icons = {
  arrow: <><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></>,
  next: <><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  close: <path d="m6 6 12 12M6 18 18 6"/>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
  court: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M3 8h18M3 16h18M7 8v8m10-8v8M7 12h10"/></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/><circle cx="9" cy="7" r="4"/></>,
  chart: <path d="M3 3v18h18M8 16v-3m5 3V9m5 7V5"/>,
  target: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
  trend: <path d="m3 17 6-6 4 4 7-8m-6 0h6v6"/>,
  trophy: <><path d="M8 21h8m-4-5v5M7 4h10v6a5 5 0 0 1-10 0V4ZM7 6H4v2a4 4 0 0 0 4 4m9-6h3v2a4 4 0 0 1-4 4"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>,
  shuffle: <><path d="m16 3 4 4-4 4m0 2 4 4-4 4M4 7h2c3 0 4 2 6 5s3 5 6 5h2M4 17h2c1.7 0 2.8-.6 3.8-1.9M14 8.8C15 7.6 16 7 18 7h2"/></>,
  save: <><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12l4 4v12a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8M7 3v5h10V3"/></>,
} satisfies Record<string, ReactNode>

export function Icon({ name, size = 18 }: { name: keyof typeof icons; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>
}

export function Court({ className, doubles = true }: { className?: string; doubles?: boolean }) {
  const points = doubles ? [[34, 30], [34, 70], [146, 30], [146, 70]] : [[34, 50], [146, 50]]
  return (
    <svg className={className} aria-hidden="true" viewBox="0 0 180 100" fill="none" preserveAspectRatio="xMidYMid meet">
      <rect x="5" y="7" width="170" height="86" rx="7" fill="currentColor" fillOpacity=".045" stroke="currentColor" strokeOpacity=".33" />
      <path d="M17 17h146v66H17zM17 25h146m-146 50h146M90 13v74M49 25v50m82-50v50M49 50h82" stroke="currentColor" strokeOpacity=".39" />
      <path d="M17 50h5m136 0h5" stroke="currentColor" strokeOpacity=".39" />
      {points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.5" fill="currentColor" fillOpacity={x < 90 ? '.95' : '.45'} />)}
    </svg>
  )
}

export async function readResponse<T>(response: Response, fallback: string): Promise<T> {
  if (response.ok) return response.json() as Promise<T>
  const body = await response.json().catch(() => null)
  const detail = body?.detail
  throw new Error(typeof detail === 'string' && detail.trim() ? detail : fallback)
}

export function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && !(error instanceof TypeError) && !(error instanceof SyntaxError) && error.message ? error.message : fallback
}

export function asPercent(value: number) {
  return `${new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 }).format(value)}%`
}

export function displayDate(value: string) {
  const date = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  return date ? `${date[1]}.${date[2]}.${date[3]}` : value
}

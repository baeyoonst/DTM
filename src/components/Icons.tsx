import type { ReactNode } from 'react'
const drawings: Record<string, ReactNode> = {
  trash: <><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></>,
  link: <><path d="m10 13 4-4m-5.5 6.8-1.1 1.1a3.5 3.5 0 1 1-5-5l4-4a3.5 3.5 0 0 1 5 0" transform="translate(1 1)"/><path d="m14.5 7.2 1.1-1.1a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0"/></>,
  copy: <><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></>,
  edit: <><path d="m14.5 5.5 4 4M4 20l4.5-1 12-12a1.6 1.6 0 0 0 0-2.3l-1.3-1.3a1.6 1.6 0 0 0-2.3 0l-12 12L4 20Z"/></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/></>,
  list: <><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></>,
  users: <><circle cx="9" cy="8" r="3.3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5.3a3.3 3.3 0 0 1 0 6.4M18 14a5 5 0 0 1 3 4.5V20"/></>,
  user: <><circle cx="12" cy="8" r="3.4"/><path d="M4.5 21v-2a7.5 7.5 0 0 1 15 0v2"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7.5 3v4M16.5 3v4M3 10h18M7 14h3M13 14h3M7 17h3"/></>,
  flame: <path d="M13.4 2c1.1 5-2.6 6.2-1.5 10 1-1.5 2.4-2.3 2.7-4.8 4.1 3.6 6.4 9.6 2.4 13.1-3.3 2.9-9.6 2.1-12-2.4C2.5 13.1 6.8 8.6 8.2 7.5c-.4 3 .7 3.9 1.3 4.4.5-4.4 2.7-5.9 3.9-9.9Z"/>,
  trophy: <><path d="M7 3h10v5c0 4-2.3 6.5-5 6.5S7 12 7 8V3ZM12 15v4M8 21h8M7 5H3v2c0 3 2.3 5 5 5M17 5h4v2c0 3-2.3 5-5 5"/></>,
  rackets: <><ellipse cx="8.3" cy="8" rx="4.1" ry="6" transform="rotate(-38 8.3 8)"/><path d="m11.6 12.4 7.7 8.2M12 10.6l.7 3.4-3-1.4M15 14.1 8.8 21"/><path d="M15.6 3.7c2.3-1.7 4.1-1.2 5 .7 1.1 2.5-.9 6.8-3.8 8.1-1.1.5-2.2.6-3 .1"/></>,
  flag: <><path d="M5 21V4c5-4 9 4 15 0v10c-6 3.8-10-4-15 0"/></>,
  activity: <path d="M2 12h4l3-7 4.5 14 2.8-7H22"/>,
  bolt: <path d="m14 2-10 12h7l-1 8 10-13h-7z"/>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></>,
  chart: <><path d="M4 3v17h17M8 15v-4M13 15V6M18 15V9"/></>,
  chevron: <path d="m9 5 7 7-7 7"/>, down: <path d="m6 9 6 6 6-6"/>,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6"/>, upRight: <path d="M6 18 18 6M6 6h12v12"/>,
  plus: <path d="M12 5v14M5 12h14"/>, search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v1"/></>,
  check: <path d="m4 12 5 5L20 6"/>, close: <path d="m6 6 12 12M6 18 18 6"/>,
  sync: <><path d="M4 9a8 8 0 0 1 14-4l2 2M20 3v5h-5M20 15a8 8 0 0 1-14 4l-2-2M4 21v-5h5"/></>,
  shuffle: <><path d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c2 0 4-3 5-5m2-4c2-2 3-3 5-3h3m-4-4 4 4-4 4"/></>,
}
export function Icon({name,size=18,className=''}:{name:string,size?:number,className?:string}) {
  return <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
    {drawings[name]}
  </svg>
}
export function BallMark({size=40}:{size?:number}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 40 40">
    <g transform="rotate(29 20 20)"><circle cx="20" cy="20" r="17" fill="var(--color-accent)"/>
    <path d="M6.8 9.4a14.3 14.3 0 0 1 0 21.2m26.4-21.2a14.3 14.3 0 0 0 0 21.2"
      fill="none" stroke="var(--color-bg)" strokeWidth="3.8"/></g>
  </svg>
}

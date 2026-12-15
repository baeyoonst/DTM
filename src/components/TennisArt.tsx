export function RacketArt() {
  return <svg className="racket-art" aria-hidden="true" viewBox="0 0 460 165" fill="none">
    <defs>
      <linearGradient id="racket-edge" x1="0" y1="1" x2=".9" y2="0" gradientUnits="objectBoundingBox">
        <stop stopColor="#4e6445"/><stop offset=".52" stopColor="#7f965f"/><stop offset="1" stopColor="#b3c487"/>
      </linearGradient>
      <linearGradient id="racket-fill" x1="0" x2="1" y2="1"><stop stopColor="#303c2e"/><stop offset="1" stopColor="#171e1c"/></linearGradient>
      <radialGradient id="hero-ball" cx=".27" cy=".2" r=".85"><stop stopColor="#d0e99e"/><stop offset=".28" stopColor="#b3c976"/><stop offset=".65" stopColor="#91a95e"/><stop offset="1" stopColor="#536342"/></radialGradient>
      <pattern id="racket-string" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6V0H6" stroke="#9fab87" strokeWidth=".8"/></pattern>
      <pattern id="felt" width="3" height="3" patternUnits="userSpaceOnUse"><path d="m.2 .6.7-.4m.8 1.9.2-.5" stroke="#deebc1" opacity=".42" strokeWidth=".5"/></pattern>
      <clipPath id="ball-clip"><circle cx="135" cy="56" r="21"/></clipPath>
    </defs>
    <g opacity=".24" stroke="#616f56" strokeWidth="1"><path d="m28 127 170-43M5 141l179-45M38 149l104-28M265 37l151-32M266 45l165-36"/></g>
    <g transform="translate(265,60) rotate(53) scale(.85 1)">
      <path d="M-37 30c4 32 19 47 29 77h16c10-30 25-45 29-77l-6 3c-8 24-19 45-31 53-12-8-23-29-31-53z" fill="url(#racket-fill)" stroke="url(#racket-edge)" strokeWidth="2.2"/>
      <ellipse rx="45" ry="62" cy="-5" fill="#232b25" stroke="#42523c" strokeWidth="5"/>
      <ellipse rx="45" ry="62" cy="-8" fill="url(#racket-string)" stroke="url(#racket-edge)" strokeWidth="5"/>
      <ellipse rx="42.8" ry="60" cy="-8" stroke="#38482e" strokeWidth="2.2"/>
      <path d="M-8 104h16v58H-8z" fill="#32392f" stroke="#737c64" strokeWidth="1.8"/>
      {Array.from({length:10},(_,i)=><path key={i} d={`m-8 ${106+i*5.5} 16 4`} stroke="#919a86" opacity=".65" strokeWidth="1.4"/>)}
      <rect x="-10" y="162" width="20" height="5" rx="1" fill="#7d886d"/>
    </g>
    <g transform="rotate(-28 135 56)"><circle cx="135" cy="56" r="21" fill="url(#hero-ball)"/>
    <g clipPath="url(#ball-clip)"><path d="M117 35c24 12 1 26 13 46M150 31c-15 20 11 26 7 45" stroke="#dfe6c9" strokeWidth="2.7"/>
    <circle cx="135" cy="56" r="21" fill="url(#felt)"/></g></g>
  </svg>
}
export function CourtArt() {
  return <svg className="court-art" aria-hidden="true" viewBox="0 0 175 110" fill="none">
    <g transform="matrix(.91,-.31,.54,.52,3,65)" stroke="currentColor" strokeWidth="1.75">
      <path d="M0 0h138v77H0z" fill="currentColor" fillOpacity=".045"/>
      <path d="M0 10h138M0 67h138M25 10v57M113 10v57M25 38.5h88M69 0v77"/>
      <path d="M68-10v92m-2-90 4-1m-4 92 4-1" strokeWidth="3"/>
      <path d="M65-7v83"/></g>
  </svg>
}

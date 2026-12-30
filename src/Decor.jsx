import React from 'react'
export function Flower({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 80 80" fill="currentColor" aria-hidden="true">
      {[0, 60, 120, 180, 240, 300].map((n) => (
        <ellipse key={n} transform={'rotate(' + n + ' 40 40)'} cx="40" cy="21" rx="14" ry="19" />
      ))}
      <circle cx="40" cy="40" r="14" fill="#ffb433" />
      <circle cx="36" cy="36" r="6" fill="#ffda65" />
    </svg>
  )
}
function Leaf({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 54 44" aria-hidden="true">
      <path d="M3 39Q5 3 51 3Q49 41 3 39" fill="#64c991" />
      <path d="M3 39Q18 26 51 3Q18 8 3 39" fill="#9ae091" />
      <path
        d="M1 42Q18 26 40 13"
        fill="none"
        stroke="#47b578"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  )
}
export function Plane({ className = '' }) {
  return (
    <svg viewBox="0 0 180 115" className={className} aria-hidden="true">
      <path
        d="M1 102C52 116 100 61 73 55C38 47 55 117 119 49"
        stroke="#7770df"
        strokeWidth="2.5"
        fill="none"
        strokeDasharray="5 7"
        strokeLinecap="round"
        opacity=".67"
      />
      <g className="paper">
        <path d="M95 24L176 3L143 64L128 43Z" fill="#fff" />
        <path d="M128 43L176 3L132 50L119 62L119 38Z" fill="#9da7fa" />
        <path d="M119 38L176 3L128 43L119 62Z" fill="#cbd5ff" />
        <path
          d="M95 24L176 3L143 64L128 43L119 62V38Z"
          fill="none"
          stroke="#aaaaf2"
          strokeLinejoin="round"
          strokeWidth="1"
        />
      </g>
    </svg>
  )
}
export function Decor({ reader = false, level = 0 }) {
  return (
    <div aria-hidden="true" className={'decor ' + (reader ? 'reading' : '')}>
      <Flower className="flower f1" />
      <Flower className="flower f2" />
      <Leaf className="leaf l1" />
      <Leaf className="leaf l2" />
      <div className="shine s1" />
      <div className="shine s2" />
      <div className="shine s3" />
      <Plane className="plane" />
      {reader && <img className="toy" alt="" src={'/art/level-' + level + '.webp'} />}
    </div>
  )
}
export function Sky() {
  return (
    <div className="sky" aria-hidden="true">
      <div className="cloud a" />
      <div className="cloud b" />
      <div className="cloud c" />
      <svg className="waves" viewBox="0 0 1600 340" preserveAspectRatio="none">
        <defs>
          <linearGradient id="wave" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".9" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M-60 80Q25 5 92 90Q170 70 208 133Q315 128 373 200H1200Q1300 110 1390 135Q1460 35 1520 73Q1590 3 1650 55V360H-60Z"
          fill="url(#wave)"
        />
        <path
          d="M-50 170Q27 80 120 135T304 188Q380 201 460 268H1060Q1150 189 1280 200Q1370 110 1450 152Q1570 73 1640 110V400H-50Z"
          fill="url(#wave)"
        />
      </svg>
    </div>
  )
}

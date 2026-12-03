import { useId } from 'react'
import type { Sky } from '../../lib/weather'

/* A small set of filled, two-tone weather icons. They replace the thin outline icons so the weather matches the
   full-colour fish pictures. Every icon draws in a 64 x 64 box and gets its own gradient ids, so many can share a page. */
export type WxIconProps = { size?: number; className?: string }
export type WxIcon = (p: WxIconProps) => React.JSX.Element

const CLOUD = 'M18 48A11 11 0 0 1 18 26A15 15 0 0 1 46 22A13 13 0 0 1 46 48Z'

function Svg({ size = 32, className, children }: WxIconProps & { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true" focusable="false">
      {children}
    </svg>
  )
}

function SunBody({ id, cx = 32, cy = 32, r = 12.5, ray = 1 }: { id: string; cx?: number; cy?: number; r?: number; ray?: number }) {
  return (
    <>
      <circle cx={cx} cy={cy} r={r * 2.4} fill={`url(#${id}-glow)`} />
      <g stroke="#ffc53d" strokeWidth={3.4 * ray} strokeLinecap="round">
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4
          const r1 = r * 1.5
          const r2 = r * 2
          return <line key={i} x1={cx + Math.cos(a) * r1} y1={cy + Math.sin(a) * r1} x2={cx + Math.cos(a) * r2} y2={cy + Math.sin(a) * r2} />
        })}
      </g>
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}-sun)`} />
    </>
  )
}

function Defs({ id, rain = false }: { id: string; rain?: boolean }) {
  return (
    <defs>
      <radialGradient id={`${id}-sun`} cx="0.38" cy="0.32" r="0.85">
        <stop offset="0" stopColor="#fff4b8" />
        <stop offset="0.55" stopColor="#ffcb45" />
        <stop offset="1" stopColor="#f59a1c" />
      </radialGradient>
      <radialGradient id={`${id}-glow`}>
        <stop offset="0" stopColor="#ffd76a" stopOpacity="0.5" />
        <stop offset="1" stopColor="#ffd76a" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-cloud`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={rain ? '#e4edf3' : '#fbfdff'} />
        <stop offset="1" stopColor={rain ? '#8ea6b8' : '#b4d0e2'} />
      </linearGradient>
    </defs>
  )
}

const cloudStroke = { stroke: '#7ea3b9', strokeOpacity: 0.55, strokeWidth: 1.2, strokeLinejoin: 'round' as const }

export const SunIcon: WxIcon = ({ size, className }) => {
  const id = useId().replace(/:/g, '')
  return (
    <Svg size={size} className={className}>
      <Defs id={id} />
      <SunBody id={id} />
    </Svg>
  )
}

export const PartlyIcon: WxIcon = ({ size, className }) => {
  const id = useId().replace(/:/g, '')
  return (
    <Svg size={size} className={className}>
      <Defs id={id} />
      <SunBody id={id} cx={24} cy={24} r={9.5} ray={0.85} />
      <g transform="translate(10 12) scale(0.8)">
        <path d={CLOUD} fill={`url(#${id}-cloud)`} {...cloudStroke} />
      </g>
    </Svg>
  )
}

export const CloudIcon: WxIcon = ({ size, className }) => {
  const id = useId().replace(/:/g, '')
  return (
    <Svg size={size} className={className}>
      <Defs id={id} />
      <g transform="translate(0 5)">
        <path d={CLOUD} fill={`url(#${id}-cloud)`} {...cloudStroke} />
      </g>
    </Svg>
  )
}

export const RainIcon: WxIcon = ({ size, className }) => {
  const id = useId().replace(/:/g, '')
  return (
    <Svg size={size} className={className}>
      <Defs id={id} rain />
      <g transform="translate(0 -3)">
        <path d={CLOUD} fill={`url(#${id}-cloud)`} {...cloudStroke} />
      </g>
      <g stroke="#3fa0e6" strokeWidth="3.4" strokeLinecap="round">
        <line x1="22" y1="48" x2="19" y2="56" />
        <line x1="32" y1="48" x2="29" y2="58" />
        <line x1="42" y1="48" x2="39" y2="56" />
      </g>
    </Svg>
  )
}

export const SKY_ART: Record<Sky, WxIcon> = { sun: SunIcon, partly: PartlyIcon, cloud: CloudIcon, rain: RainIcon }

/* the three numbers in the hero */
export const WindIcon: WxIcon = ({ size, className }) => {
  const id = useId().replace(/:/g, '')
  return (
    <Svg size={size} className={className}>
      <defs>
        <linearGradient id={`${id}-w`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9fe6f2" />
          <stop offset="1" stopColor="#3fb4cf" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={`url(#${id}-w)`} strokeWidth="4.2" strokeLinecap="round">
        <path d="M8 24H38a7 7 0 1 0-7-7" />
        <path d="M8 34H50a7.5 7.5 0 1 1-7.5 7.5" />
        <path d="M8 44H28" />
      </g>
    </Svg>
  )
}

export const WavesIcon: WxIcon = ({ size, className }) => {
  const id = useId().replace(/:/g, '')
  return (
    <Svg size={size} className={className}>
      <defs>
        <linearGradient id={`${id}-v`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7fd0e6" />
          <stop offset="1" stopColor="#2d93c4" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={`url(#${id}-v)`} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 22q6.5-8 13 0t13 0t13 0t13 0" />
        <path d="M6 34q6.5-8 13 0t13 0t13 0t13 0" opacity="0.8" />
        <path d="M6 46q6.5-8 13 0t13 0t13 0t13 0" opacity="0.6" />
      </g>
    </Svg>
  )
}

export const DropIcon: WxIcon = ({ size, className }) => {
  const id = useId().replace(/:/g, '')
  return (
    <Svg size={size} className={className}>
      <defs>
        <linearGradient id={`${id}-d`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#a6ecf7" />
          <stop offset="1" stopColor="#2b9ccd" />
        </linearGradient>
      </defs>
      <path d="M32 8C32 8 15 28 15 40a17 17 0 0 0 34 0C49 28 32 8 32 8Z" fill={`url(#${id}-d)`} />
      <path d="M24 38a9 9 0 0 0 6 9" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="3" strokeLinecap="round" />
    </Svg>
  )
}
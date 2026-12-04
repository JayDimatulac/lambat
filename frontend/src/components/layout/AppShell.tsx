import { useEffect, useRef, useState, type ComponentType } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Check, ChevronDown, CloudSun, LogOut, MapPin, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Send, Sparkles, Wifi, WifiLow, WifiOff } from 'lucide-react'
import { FishIcon, KnotPlusIcon, PierIcon, TideIcon } from '../icons'
import { useT, type Key } from '../../lib/i18n'
import { useSettings, type Connection } from '../../lib/settings'
import { useUser } from '../../lib/auth'
import LangToggle from './LangToggle'
import MenuSheet from './MenuSheet'
import NotificationsMenu from './NotificationsMenu'
import LogoutSheet from '../auth/LogoutSheet'
import Logo from '../Logo'
import emblem from '../../assets/lambat-emblem.png'


type Icon = ComponentType<{ size?: number; strokeWidth?: number; className?: string }>
type Item = { to: string; label: Key; icon: Icon; end?: boolean }

const home: Item = { to: '/home', label: 'nav.home', icon: TideIcon, end: true }
const catches: Item = { to: '/catches', label: 'nav.catches', icon: FishIcon }
const weather: Item = { to: '/weather', label: 'nav.weather', icon: CloudSun }
const buyers: Item = { to: '/buyers', label: 'nav.buyers', icon: PierIcon }
const value: Item = { to: '/value-added', label: 'nav.value', icon: Sparkles }
const railItems: Item[] = [home, catches, weather, buyers, value]
/* pages that live under "Iba pa" on phones */
const morePaths = ['/weather', '/value-added', '/profile', '/settings']

/* What the top bar calls the current page */
const pageTitles: { to: string; label: Key }[] = [
  ...railItems.map((i) => ({ to: i.to, label: i.label })),
  { to: '/notifications', label: 'nav.alerts' },
  { to: '/profile', label: 'nav.profile' },
  { to: '/settings', label: 'nav.settings' },
]

const isActive = (item: Item, path: string) => (item.end ? path === item.to : path.startsWith(item.to))

/* The float: a round buoy with a rope ring. Logging a catch is the one primary action.
   FloatArt is the drawing; the phone bar and the desktop dock both use it so the button looks the same everywhere. */
const floatDim = { sm: 'size-14', lg: 'size-16', rail: 'size-12' } as const
const floatIcon = { sm: 26, lg: 30, rail: 24 } as const

function FloatArt({ size }: { size: keyof typeof floatDim }) {
  return (
    <span className={`relative grid ${floatDim[size]} shrink-0 place-items-center rounded-full bg-coral text-deep shadow-raised`}>
      <svg viewBox="0 0 72 72" className="pointer-events-none absolute -inset-1 size-[calc(100%+8px)]" aria-hidden="true">
        <circle cx="36" cy="36" r="33" fill="none" stroke="var(--color-cream)" strokeWidth="4" strokeDasharray="7 4.4" strokeLinecap="round" />
        <circle cx="36" cy="36" r="33" fill="none" stroke="var(--color-coral)" strokeOpacity="0.5" strokeWidth="1.2" />
      </svg>
      <KnotPlusIcon size={floatIcon[size]} />
    </span>
  )
}

function FloatButton({ size }: { size: 'sm' | 'lg' }) {
  const t = useT()
  return (
    <Link to="/catches/new" aria-label={t('page.log')} className="block rounded-full transition active:scale-95">
      <FloatArt size={size} />
    </Link>
  )
}

/* The harbor dock: a solid floating panel that follows day and night. It is either a slim icon strip or open
   with labels. A button in the top bar toggles it, and the page content moves over to make room (nothing is covered). */
const rowBase = 'relative flex min-h-12 w-full items-center rounded-2xl text-left text-[15px] font-semibold leading-tight transition'
const rowIdle = 'text-navy/75 hover:bg-seafoam/70 hover:text-navy'
const rowOn = 'bg-seafoam text-teal'

/* a small coral tab on the edge marks the page you are on, like a lighthouse light */
function ActiveMark() {
  return <span aria-hidden="true" className="absolute left-1 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-coral" />
}

function Rail({ open }: { open: boolean }) {
  const t = useT()
  const user = useUser()
  const { pathname } = useLocation()
  const [askLogout, setAskLogout] = useState(false)
  const onProfile = pathname.startsWith('/profile')
  const rowPad = open ? 'gap-3 py-2 pl-4 pr-3' : 'justify-center'
  return (
    <div className={`hidden shrink-0 transition-[width] duration-300 ease-out lg:block ${open ? 'w-[264px]' : 'w-28'}`}>
      <aside
        id="app-rail"
        className={`fixed bottom-3 left-3 top-3 z-40 flex flex-col overflow-y-auto overflow-x-hidden rounded-[28px] border border-line bg-gradient-to-b from-card to-ice px-3 py-4 shadow-raised transition-[width] duration-300 ease-out [scrollbar-width:none] ${open ? 'w-60' : 'w-[88px]'}`}
      >
        {/* Brand: the full logo when open, just the emblem when slim */}
        <Link to="/home" className={`mb-4 flex shrink-0 items-center ${open ? 'px-1' : 'justify-center'}`}>
          <Logo size={48} emblemOnly={!open} />
        </Link>

        {/* The one primary action: the same rope-ringed float as the phone bar, with its label beside it when the dock is open */}
        <Link
          to="/catches/new"
          aria-label={t('page.log')}
          title={open ? undefined : t('page.log')}
          className={`group flex shrink-0 items-center rounded-full transition active:scale-95 ${open ? 'w-full gap-3 py-1 pl-1.5 pr-2 hover:bg-seafoam/70' : 'mx-auto justify-center py-1'}`}
        >
          <FloatArt size="rail" />
          {open && <span className="min-w-0 whitespace-nowrap font-bold text-navy">{t('page.log')}</span>}
        </Link>

        <div aria-hidden="true" className="my-4 h-px shrink-0 bg-line" />

        <nav className="flex flex-col gap-1.5" aria-label={t('nav.main')}>
          {railItems.map((item) => {
            const active = isActive(item, pathname)
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                aria-label={t(item.label)}
                title={open ? undefined : t(item.label)}
                className={`${rowBase} ${rowPad} ${active ? rowOn : rowIdle}`}
              >
                {active && <ActiveMark />}
                <item.icon size={24} strokeWidth={1.8} className="shrink-0" />
                {open && <span className="min-w-0">{t(item.label)}</span>}
              </NavLink>
            )
          })}
        </nav>

        {/* You: profile and sign out, kept at the bottom of the dock */}
        <div className="mt-auto flex shrink-0 flex-col gap-1.5 pt-4">
          <div aria-hidden="true" className="mb-2 h-px bg-line" />
          <NavLink
            to="/profile"
            aria-label={t('nav.profile')}
            title={open ? undefined : t('nav.profile')}
            className={`relative flex items-center rounded-2xl transition ${open ? 'gap-3 p-2' : 'flex-col gap-1 px-1 py-2'} ${onProfile ? rowOn : 'text-navy hover:bg-seafoam/70'}`}
          >
            {onProfile && <ActiveMark />}
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-teal text-sm font-bold text-on-accent">{user.initials}</span>
            {open ? (
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-sm font-semibold">{user.shortName}</span>
                <span className="block truncate text-xs font-medium text-ink-soft">{t('nav.profile')}</span>
              </span>
            ) : (
              <span className="flex max-w-full items-center gap-0.5 text-[11px] font-semibold leading-none">
                <span className="truncate">{user.shortName}</span>
                <ChevronDown size={12} strokeWidth={2} aria-hidden="true" className="shrink-0" />
              </span>
            )}
          </NavLink>
          <button
            type="button"
            onClick={() => setAskLogout(true)}
            aria-label={t('auth.logout')}
            className={`flex w-full items-center rounded-2xl font-semibold text-navy/75 transition hover:bg-risk-critical-bg hover:text-risk-critical ${open ? 'h-11 gap-3 pl-4 pr-3 text-[15px]' : 'flex-col justify-center gap-0.5 py-1.5 text-[10px] leading-tight'}`}
          >
            <LogOut size={open ? 22 : 18} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
            <span className="max-w-full truncate">{t('auth.logout')}</span>
          </button>
        </div>
      </aside>
      <LogoutSheet open={askLogout} onClose={() => setAskLogout(false)} />
    </div>
  )
}

const cell = 'relative flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 text-[12px] font-semibold min-[390px]:text-[13px]'

function TabLook({ active, icon: Icon, label }: { active: boolean; icon: Icon; label: string }) {
  return (
    <>
      {/* knot on the net line; the active one is pulled up taut */}
      <span aria-hidden="true" className={`absolute left-1/2 -translate-x-1/2 rounded-full ${active ? '-top-1 size-2.5 bg-teal' : '-top-0.5 size-1.5 bg-line'}`} />
      {active && <span aria-hidden="true" className="absolute left-1/2 top-0 h-2 w-0.5 -translate-x-1/2 bg-teal" />}
      <span className={`grid h-8 w-14 place-items-center rounded-full transition ${active ? 'bg-seafoam text-teal' : 'text-navy'}`}>
        <Icon size={24} strokeWidth={1.8} />
      </span>
      <span className={`max-w-full truncate px-0.5 ${active ? 'text-teal' : 'text-navy'}`}>{label}</span>
    </>
  )
}

function BottomBar({ moreOpen, onMore }: { moreOpen: boolean; onMore: () => void }) {
  const t = useT()
  const { pathname } = useLocation()
  const link = (item: Item) => (
    <NavLink key={item.to} to={item.to} end={item.end} className={cell}>
      <TabLook active={isActive(item, pathname)} icon={item.icon} label={t(item.label)} />
    </NavLink>
  )
  const moreActive = moreOpen || morePaths.some((p) => pathname.startsWith(p))
  return (
    <nav aria-label={t('nav.main')} className="net-mesh fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
      {link(home)}
      {link(catches)}
      {/* the float: a small round button, the label is for screen readers only */}
      <div className="relative flex min-h-14 items-start justify-center">
        <div className="-mt-5"><FloatButton size="sm" /></div>
      </div>
      {link(buyers)}
      <button type="button" onClick={onMore} aria-haspopup="dialog" aria-expanded={moreOpen} className={cell}>
        <TabLook active={moreActive} icon={MoreHorizontal} label={t('menu.more')} />
      </button>
    </nav>
  )
}

/* Demo connection state, as a dropdown in the top bar */
function ConnectionMenu() {
  const t = useT()
  const { connection, setConnection } = useSettings()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const options: { value: Connection; icon: typeof Wifi; text: string; cls: string }[] = [
    { value: 'online', icon: Wifi, text: t('conn.online'), cls: 'text-risk-low' },
    { value: 'weak', icon: WifiLow, text: t('conn.weak'), cls: 'text-risk-moderate' },
    { value: 'offline', icon: WifiOff, text: t('conn.offline'), cls: 'text-risk-high' },
  ]
  const cur = options.find((o) => o.value === connection) ?? options[0]

  return (
    <div ref={box} className="relative hidden sm:block">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('conn.demo')}
        onClick={() => setOpen(!open)}
        className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line px-3 text-sm font-semibold transition hover:bg-seafoam/60 ${cur.cls}`}
      >
        <cur.icon size={18} strokeWidth={1.8} aria-hidden />
        <span className="hidden xl:inline">{cur.text}</span>
        <ChevronDown size={14} strokeWidth={2} aria-hidden className={`transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="listbox" aria-label={t('conn.demo')} className="absolute right-0 top-full z-30 mt-2 w-56 rounded-2xl border border-line bg-card p-1.5 shadow-raised">
          <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-ink-soft">{t('conn.demo')}</p>
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="option"
              aria-selected={o.value === connection}
              onClick={() => { setConnection(o.value); setOpen(false) }}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold transition hover:bg-seafoam"
            >
              <o.icon size={18} strokeWidth={1.8} aria-hidden className={o.cls} />
              {o.text}
              {o.value === connection && <Check size={16} strokeWidth={2.2} aria-hidden className="ml-auto text-teal" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* The parola: one tap switches between day and night at sea. Its lamp is lit at night. */
function ParolaToggle() {
  const t = useT()
  const { theme, setTheme } = useSettings()
  const night = theme === 'night'
  return (
    <button
      type="button"
      aria-pressed={night}
      aria-label={t('menu.night')}
      title={t('menu.night')}
      onClick={() => setTheme(night ? 'day' : 'night')}
      className="grid size-11 place-items-center rounded-full border border-line transition hover:bg-seafoam/60"
    >
      <svg viewBox="0 0 28 28" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M11 25 L12.2 12 H15.8 L17 25 Z" />
        <path d="M11.7 18.5 H16.3" />
        <rect x="12" y="8" width="4" height="4" rx="0.8" fill={night ? 'var(--color-coral)' : 'none'} stroke={night ? 'var(--color-coral)' : 'currentColor'} />
        <path d="M11.5 8 L14 5 L16.5 8 Z" />
        <path d="M7.5 25 H20.5" />
        <g stroke="var(--color-coral)" className={night ? 'anim-glow' : ''} opacity={night ? 1 : 0.35}>
          <path d="M10 10 H4.5" />
          <path d="M10.5 7.2 L5.5 5" />
          <path d="M18 10 H23.5" />
          <path d="M17.5 7.2 L22.5 5" />
        </g>
      </svg>
    </button>
  )
}

/* Shows only when the signal is weak or gone. The SMS button is a UI demo: nothing is sent yet.
   It sits inside the same margins as the top bar and the page. */
function ConnectionBar() {
  const t = useT()
  const { connection } = useSettings()
  const [queued, setQueued] = useState(false)
  if (connection === 'online') return null
  const weak = connection === 'weak'
  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-3 lg:px-8">
      <div role="status" className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${weak ? 'border-risk-moderate-line bg-risk-moderate-bg text-risk-moderate' : 'border-risk-high-line bg-risk-high-bg text-risk-high'}`}>
        <p className="flex items-center gap-2 font-semibold">
          {weak ? <WifiLow size={20} strokeWidth={1.8} aria-hidden /> : <WifiOff size={20} strokeWidth={1.8} aria-hidden />}
          {weak ? t('conn.weak.msg') : t('conn.offline.msg')}
        </p>
        <button
          type="button"
          disabled={queued}
          onClick={() => setQueued(true)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-current bg-card px-4 text-sm font-semibold"
        >
          {queued ? <Check size={18} strokeWidth={1.8} aria-hidden /> : <Send size={18} strokeWidth={1.8} aria-hidden />}
          {queued ? t('conn.sms.done') : t('conn.sms')}
        </button>
      </div>
    </div>
  )
}

export default function AppShell() {
  const t = useT()
  const user = useUser()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  // close the menu whenever the page changes (Back button, links, etc.)
  useEffect(() => { setMenuOpen(false) }, [pathname])
  // the sidebar is slim by default; the person's choice is remembered
  const [railOpen, setRailOpen] = useState(() => {
    try { return localStorage.getItem('lambat.rail') === 'open' } catch { return false }
  })
  const toggleRail = () =>
    setRailOpen((open) => {
      const next = !open
      try { localStorage.setItem('lambat.rail', next ? 'open' : 'closed') } catch { /* storage can be blocked */ }
      return next
    })
  const current = pageTitles.find((p) => pathname.startsWith(p.to))
  const PageIcon = railItems.find((i) => isActive(i, pathname))?.icon
  const place = user.fisher?.landing || user.barangay
  return (
    <div className="app-backdrop min-h-dvh overflow-x-clip lg:flex">
      <Rail open={railOpen} />
      <div className="min-w-0 flex-1">
        {/* Top bar: a floating glass bar that lines up with the page content */}
        <header className="sticky top-0 z-30 pt-2 lg:pt-3">
          <div className="mx-auto max-w-[1440px] px-4 lg:px-8">
            <div className="relative flex h-14 items-center justify-between gap-2 rounded-3xl border border-line bg-card/80 pl-3 pr-2 shadow-rest backdrop-blur-md sm:gap-3 sm:pl-4 lg:h-16">
              {/* Phones and tablets: the logo. Desktop: where you are. */}
              <Link to="/home" aria-label="LAMBAT" className="flex shrink-0 items-center gap-2 lg:hidden">
                <img src={emblem} alt="" width={40} height={40} draggable={false} className="size-10 shrink-0 rounded-full" />
                <span className="hidden font-display text-xl font-bold tracking-wide sm:inline">LAMBAT</span>
              </Link>
              {/* phones: the name sits in the middle of the bar */}
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 text-center font-display text-lg font-bold tracking-wide sm:hidden">
                LAMBAT
              </span>
              <div className="hidden items-center gap-3 lg:flex">
                <button
                  type="button"
                  onClick={toggleRail}
                  aria-expanded={railOpen}
                  aria-controls="app-rail"
                  aria-label={t(railOpen ? 'nav.collapse' : 'nav.expand')}
                  title={t(railOpen ? 'nav.collapse' : 'nav.expand')}
                  className="grid size-10 shrink-0 place-items-center rounded-xl border border-line text-navy transition hover:bg-seafoam/60"
                >
                  {railOpen ? <PanelLeftClose size={20} strokeWidth={1.8} aria-hidden="true" /> : <PanelLeftOpen size={20} strokeWidth={1.8} aria-hidden="true" />}
                </button>
                <span aria-hidden="true" className="h-9 w-1 rounded-full bg-coral" />
                {PageIcon && <PageIcon size={26} strokeWidth={1.8} className="shrink-0 text-teal" />}
                <div className="leading-tight">
                  <p className="font-display text-xl font-bold">{current ? t(current.label) : 'LAMBAT'}</p>
                  {place && (
                    <p className="flex items-center gap-1 text-sm font-medium text-ink-soft">
                      <MapPin size={13} strokeWidth={2} aria-hidden="true" />
                      {place}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <ConnectionMenu />
                <ParolaToggle />
                <div className="hidden sm:block"><LangToggle /></div>
                <span aria-hidden="true" className="mx-1 hidden h-8 w-px bg-line sm:block" />
                <NotificationsMenu />
                <button
                  type="button"
                  onClick={() => setMenuOpen(true)}
                  aria-label={t('hdr.menu')}
                  className="hidden items-center gap-2 rounded-full bg-seafoam p-1 transition hover:brightness-95 lg:flex lg:pr-3"
                >
                  <span className="grid size-10 place-items-center rounded-full bg-teal text-sm font-bold text-on-accent">{user.initials}</span>
                  <span className="hidden text-sm font-semibold lg:block">{user.shortName}</span>
                  <ChevronDown size={16} strokeWidth={2} aria-hidden className="hidden lg:block" />
                </button>
              </div>
            </div>
          </div>
        </header>
        <ConnectionBar />
        <main className="mx-auto max-w-[1440px] px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-5 lg:px-8 lg:pb-10">
          <Outlet />
        </main>
      </div>
      <BottomBar moreOpen={menuOpen} onMore={() => setMenuOpen(true)} />
      <MenuSheet open={menuOpen} onClose={() => setMenuOpen(false)} />
    </div>
  )
}
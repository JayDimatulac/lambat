import { useEffect, useState } from 'react'
import { AlertCircle, CalendarDays, CheckCircle2, Info, Search, Users, XCircle } from 'lucide-react'
import { api } from '../../lib/api'
import { useUser } from '../../lib/auth'
import { useSettings } from '../../lib/settings'
import { localeOf } from '../../lib/time'
import { Avatar, Badge, Empty, Pager, Panel, Pick, Seg, inputCls } from './AdminBits'
import { ROLE_KEY, useA, type AKey } from './adminText'
import { DAY } from './adminStats'

type Action = 'APPROVE' | 'REQUEST_CORRECTION' | 'REJECT'
type Row = {
  id: string
  action: string
  note: string | null
  createdAt: string
  user: { id: string; name: string; role: string; businessName: string | null; barangay: string }
  reviewer: { id: string; name: string }
}

const PAGE = 10
const META: Record<Action, { key: AKey; tone: 'green' | 'amber' | 'red'; icon: typeof CheckCircle2 }> = {
  APPROVE: { key: 'rh.act.APPROVE', tone: 'green', icon: CheckCircle2 },
  REQUEST_CORRECTION: { key: 'rh.act.REQUEST_CORRECTION', tone: 'amber', icon: AlertCircle },
  REJECT: { key: 'rh.act.REJECT', tone: 'red', icon: XCircle },
}
const TONE_BG = { green: 'bg-risk-low-bg text-risk-low', amber: 'bg-risk-moderate-bg text-risk-moderate', red: 'bg-risk-critical-bg text-risk-critical' } as const
const known = (a: string): a is Action => a in META

// Every approval, correction request and rejection an admin has made, newest first.
export default function ReviewHistory() {
  const A = useA()
  const me = useUser()
  const { lang } = useSettings()
  const loc = localeOf(lang)
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [action, setAction] = useState<'all' | Action>('all')
  const [who, setWho] = useState('all')
  const [range, setRange] = useState('all')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    let on = true
    api.get<Row[]>('/admin/reviews?limit=300')
      .then((r) => { if (on && Array.isArray(r)) setRows(r.filter((x) => known(x.action))) })
      .catch(() => { if (on) setFailed(true) })
      .finally(() => { if (on) setLoading(false) })
    return () => { on = false }
  }, [])

  const needle = q.trim().toLowerCase()
  const cutoff = range === 'all' ? 0 : Date.now() - Number(range) * DAY
  const name = (r: Row) => r.user.businessName || r.user.name
  // everything except the decision type, so the tab counts match what each tab would show
  const base = rows.filter(
    (r) =>
      (who === 'all' || r.reviewer.id === me.id) &&
      new Date(r.createdAt).getTime() >= cutoff &&
      (!needle || `${name(r)} ${r.user.name} ${r.note ?? ''}`.toLowerCase().includes(needle)),
  )
  const count = (a: Action) => base.filter((r) => r.action === a).length
  const shown = action === 'all' ? base : base.filter((r) => r.action === action)

  const pages = Math.max(1, Math.ceil(shown.length / PAGE))
  const cur = Math.min(page, pages)
  const list = shown.slice((cur - 1) * PAGE, cur * PAGE)
  const from = shown.length === 0 ? 0 : (cur - 1) * PAGE + 1

  const when = (iso: string) => {
    const d = new Date(iso)
    return `${d.toLocaleDateString(loc, { month: 'short', day: 'numeric' })} · ${d.toLocaleTimeString(loc, { hour: 'numeric', minute: '2-digit' })}`
  }
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1) }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Seg<'all' | Action>
          value={action}
          onChange={reset(setAction)}
          items={[
            { k: 'all', label: A('rh.all'), n: base.length },
            { k: 'APPROVE', label: A('rh.act.APPROVE'), n: count('APPROVE') },
            { k: 'REQUEST_CORRECTION', label: A('rh.act.REQUEST_CORRECTION'), n: count('REQUEST_CORRECTION') },
            { k: 'REJECT', label: A('rh.act.REJECT'), n: count('REJECT') },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Pick icon={Users} value={who} onChange={reset(setWho)} label={A('rh.who.all')}>
          <option value="all">{A('rh.who.all')}</option>
          <option value="mine">{A('rh.who.mine')}</option>
        </Pick>
        <Pick icon={CalendarDays} value={range} onChange={reset(setRange)} label={A('c.r.all')}>
          <option value="all">{A('c.r.all')}</option>
          <option value="7">{A('c.r.7')}</option>
          <option value="30">{A('c.r.30')}</option>
          <option value="90">{A('c.r.90')}</option>
        </Pick>
        <label className="relative min-w-52 flex-1">
          <Search size={18} strokeWidth={1.8} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
          <input type="search" value={q} onChange={(e) => reset(setQ)(e.target.value)} placeholder={A('c.search')} aria-label={A('c.search')} className={`${inputCls} !min-h-12 pl-10`} />
        </label>
      </div>

      <Panel flush>
        {list.length === 0 ? (
          loading ? <p className="p-6 text-ink-soft">{A('c.loading')}</p> : <Empty icon={Info} text={failed ? A('rh.error') : A('rh.empty')} />
        ) : (
          <ul className="divide-y divide-line">
            {list.map((r) => {
              const m = META[r.action as Action]
              const I = m.icon
              return (
                <li key={r.id} className="flex items-start gap-3 px-5 py-4">
                  <Avatar name={name(r)} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <b className="truncate text-[15px] leading-tight">{name(r)}</b>
                      <Badge tone={m.tone}>
                        <I size={14} strokeWidth={2} aria-hidden className="mr-1" />
                        {A(m.key)}
                      </Badge>
                    </div>
                    <p className="truncate text-sm text-ink-soft">
                      {A(ROLE_KEY[r.user.role] ?? 'role.fisherfolk')}
                      {r.user.barangay ? ` · ${r.user.barangay}` : ''} · {A('rh.by', { name: r.reviewer.name })}
                    </p>
                    {r.note && <p className={`mt-2 rounded-lg px-3 py-2 text-sm ${TONE_BG[m.tone]}`}>{r.note}</p>}
                  </div>
                  <time dateTime={r.createdAt} className="shrink-0 text-xs text-ink-soft">{when(r.createdAt)}</time>
                </li>
              )
            })}
          </ul>
        )}
        <Pager page={cur} pages={pages} onPage={setPage} prev={A('c.prev')} next={A('c.next')}
          info={A('c.showing', { from, to: from === 0 ? 0 : from + list.length - 1, total: shown.length })} />
      </Panel>

      <p className="flex items-center gap-2 px-1 text-xs text-ink-soft"><Info size={14} aria-hidden className="shrink-0" />{A('rh.note')}</p>
    </div>
  )
}
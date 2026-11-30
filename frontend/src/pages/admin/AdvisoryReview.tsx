import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { CheckCircle2, Info, Megaphone, Send, ShieldAlert, Sparkles, TriangleAlert, Undo2 } from 'lucide-react'
import { Badge, Empty, Modal, Panel, Seg, btnDanger, btnPrimary, inputCls, type LIcon } from './AdminBits'
import { api } from '../../lib/api'
import { useSettings } from '../../lib/settings'
import { localeOf } from '../../lib/time'
import { useA, type AKey } from './adminText'
import type { Ctx } from './data'

type Adv = {
  id: string
  title: string
  body: string
  titleFil: string | null
  bodyFil: string | null
  severity: 'INFO' | 'WARNING' | 'DANGER'
  audience: string | null
  active: boolean
  status: 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'REJECTED'
  source: 'MANUAL' | 'AI'
  reasoning: string | null
  facts: Record<string, number | string> | null
  expiresAt: string | null
  createdAt: string
  createdBy?: { id: string; name: string }
}
type Tab = 'awaiting' | 'published' | 'ended'

const SEV: Record<Adv['severity'], { icon: LIcon; tone: 'teal' | 'amber' | 'red' }> = {
  INFO: { icon: Info, tone: 'teal' },
  WARNING: { icon: TriangleAlert, tone: 'amber' },
  DANGER: { icon: ShieldAlert, tone: 'red' },
}
const ICON_TINT = {
  teal: 'bg-seafoam text-teal',
  amber: 'bg-risk-moderate-bg text-risk-moderate',
  red: 'bg-risk-critical-bg text-risk-critical',
} as const
const FACT_KEY: Record<string, AKey> = {
  atRisk: 'ar.fact.atRisk', active: 'ar.fact.active', kg: 'ar.fact.kg', needs: 'ar.fact.needs',
  kilos: 'ar.fact.kilos', catches: 'ar.fact.catches', species: 'ar.fact.species',
}
const COLS = 'lg:grid-cols-[minmax(0,2fr)_140px_120px_120px_70px]'
const audKey = (v: string | null): AKey =>
  v === 'FISHERFOLK' ? 'ar.aud.fisher' : v === 'BUYER' ? 'ar.aud.buyer' : v === 'ORGANIZATION' ? 'ar.aud.org' : 'ar.aud.all'

export default function AdvisoryReview() {
  const A = useA()
  const { lang } = useSettings()
  const { toast } = useOutletContext<Ctx>()
  const [rows, setRows] = useState<Adv[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [tab, setTab] = useState<Tab>('awaiting')
  const [open, setOpen] = useState<Adv | null>(null)
  const [busy, setBusy] = useState(false)
  const [lf, setLf] = useState<'en' | 'fil'>('en')
  const [note, setNote] = useState('')

  const loc = localeOf(lang)
  const day = (iso: string) => new Date(iso).toLocaleDateString(loc, { month: 'short', day: 'numeric', year: 'numeric' })

  useEffect(() => {
    let on = true
    api.get<Adv[]>('/advisories/all').then((r) => { if (on) setRows(r) }).catch(() => { if (on) setFailed(true) })
    return () => { on = false }
  }, [])

  const { awaiting, live, ended } = useMemo(() => {
    const now = Date.now()
    const isLive = (r: Adv) => r.active && (!r.expiresAt || new Date(r.expiresAt).getTime() > now)
    const all = rows ?? []
    const published = all.filter((r) => r.status === 'PUBLISHED')
    return {
      awaiting: all.filter((r) => r.status === 'PENDING_REVIEW'),
      live: published.filter(isLive),
      ended: published.filter((r) => !isLive(r)),
    }
  }, [rows])

  const list = tab === 'awaiting' ? awaiting : tab === 'published' ? live : ended
  const openIsLive = open ? live.some((r) => r.id === open.id) : false
  const openIsPending = open?.status === 'PENDING_REVIEW'

  const show = (r: Adv) => { setLf('en'); setNote(''); setOpen(r) }
  const replace = (r: Adv) => setRows((p) => (p ? p.map((x) => (x.id === r.id ? { ...x, ...r } : x)) : p))
  const fail = (e: unknown) => toast(e instanceof Error ? e.message : A('c.error'))

  const end = async (r: Adv) => {
    setBusy(true)
    try {
      await api.patch(`/advisories/${r.id}/deactivate`, {})
      setRows((p) => (p ? p.map((x) => (x.id === r.id ? { ...x, active: false } : x)) : p))
      toast(A('ar.ended.done'))
      setOpen(null)
    } catch {
      toast(A('c.error'))
    } finally {
      setBusy(false)
    }
  }

  const publish = async (r: Adv) => {
    setBusy(true)
    try {
      const res = await api.post<Adv & { notified: number }>(`/advisories/${r.id}/review`, { action: 'PUBLISH' })
      replace(res)
      toast(A('ar.published.done', { n: res.notified }))
      setOpen(null)
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  const sendBack = async (r: Adv) => {
    if (!note.trim()) { toast(A('ar.note.need')); return }
    setBusy(true)
    try {
      const res = await api.post<Adv>(`/advisories/${r.id}/review`, { action: 'REJECT', note: note.trim() })
      replace(res)
      toast(A('ar.sentback.done'))
      setOpen(null)
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  const facts = open?.facts ? Object.entries(open.facts).filter(([k]) => k in FACT_KEY) : []
  const hasFil = !!(open?.titleFil || open?.bodyFil)
  const title = open ? (lf === 'fil' && open.titleFil ? open.titleFil : open.title) : ''
  const body = open ? (lf === 'fil' && open.bodyFil ? open.bodyFil : open.body) : ''

  return (
    <div className="space-y-5">
      <Seg<Tab>
        value={tab}
        onChange={setTab}
        items={[
          { k: 'awaiting', label: A('ar.awaiting'), n: awaiting.length },
          { k: 'published', label: A('ar.published'), n: live.length },
          { k: 'ended', label: A('ar.ended'), n: ended.length },
        ]}
      />

      <Panel flush>
        {failed ? (
          <p className="p-6 text-risk-high">{A('c.error')}</p>
        ) : rows === null ? (
          <p className="p-6 text-ink-soft">{A('c.loading')}</p>
        ) : list.length === 0 ? (
          <Empty icon={tab === 'awaiting' ? CheckCircle2 : Megaphone} text={A(`ar.empty.${tab}` as AKey)} />
        ) : (
          <>
            <div role="row" className={`hidden items-center gap-4 border-b border-line bg-mint px-5 py-3 text-xs font-bold uppercase tracking-wide text-ink-soft lg:grid ${COLS}`}>
              <span>{A('ar.col.advisory')}</span><span>{A('ar.col.audience')}</span><span>{A('ar.col.posted')}</span><span>{A('ar.col.expires')}</span><span />
            </div>
            <ul className="divide-y divide-line">
              {list.map((r) => {
                const s = SEV[r.severity] ?? SEV.INFO
                return (
                  <li key={r.id}>
                    <button type="button" onClick={() => show(r)} className={`grid w-full items-center gap-x-4 gap-y-2 px-5 py-4 text-left transition hover:bg-seafoam/30 ${COLS}`}>
                      <span className="flex min-w-0 items-center gap-3">
                        <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${ICON_TINT[s.tone]}`}><s.icon size={22} strokeWidth={1.8} /></span>
                        <span className="min-w-0">
                          <b className="block truncate text-[15px] leading-tight">{r.title}</b>
                          <span className="block truncate text-sm text-ink-soft">{r.body}</span>
                          {r.source === 'AI' && (
                            <span className="mt-1.5 inline-flex"><Badge tone="teal"><Sparkles size={12} className="mr-1" />{A('ar.ai')}</Badge></span>
                          )}
                        </span>
                      </span>
                      <span className="hidden lg:block"><Badge tone="slate">{A(audKey(r.audience))}</Badge></span>
                      <span className="hidden text-sm lg:block">{day(r.createdAt)}</span>
                      <span className="hidden text-sm text-ink-soft lg:block">{r.expiresAt ? day(r.expiresAt) : A('ar.noexp')}</span>
                      <span className="hidden text-sm font-bold text-teal lg:block">{A('ar.view')}</span>
                      <span className="flex flex-wrap items-center gap-2 text-xs text-ink-soft lg:hidden">
                        <Badge tone="slate">{A(audKey(r.audience))}</Badge>
                        <span>{day(r.createdAt)}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </Panel>

      <Modal open={!!open} onClose={() => setOpen(null)} title={title} wide={openIsPending}>
        {open && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={SEV[open.severity]?.tone ?? 'teal'}>{A(`ar.sev.${open.severity}` as AKey)}</Badge>
              <Badge tone="slate">{A(audKey(open.audience))}</Badge>
              {open.source === 'AI' && <Badge tone="teal"><Sparkles size={12} className="mr-1" />{A('ar.ai')}</Badge>}
            </div>

            {hasFil && (
              <Seg<'en' | 'fil'> value={lf} onChange={setLf} items={[{ k: 'en', label: A('ar.lang.en') }, { k: 'fil', label: A('ar.lang.fil') }]} />
            )}
            <p className="whitespace-pre-line leading-relaxed">{body}</p>

            {open.source === 'AI' && openIsPending && (
              <div className="space-y-3 rounded-xl border border-line bg-mint/60 p-4">
                <p className="type-label flex items-center gap-2 text-teal"><Sparkles size={16} />{A('ar.why')}</p>
                {open.reasoning && <p className="text-sm">{open.reasoning}</p>}
                {facts.length > 0 && (
                  <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {facts.map(([k, v]) => (
                      <div key={k} className="rounded-lg border border-line bg-card px-3 py-2">
                        <dd className="type-number truncate">{v}</dd>
                        <dt className="type-caption text-ink-soft">{A(FACT_KEY[k])}</dt>
                      </div>
                    ))}
                  </dl>
                )}
                <p className="type-caption text-ink-soft">{A('ar.aicheck')}</p>
              </div>
            )}

            <dl className="divide-y divide-line overflow-hidden rounded-lg border border-line text-sm">
              {open.createdBy && (
                <div className="flex justify-between gap-4 px-4 py-3"><dt className="text-ink-soft">{A('ar.by')}</dt><dd className="font-semibold">{open.createdBy.name}</dd></div>
              )}
              <div className="flex justify-between gap-4 px-4 py-3"><dt className="text-ink-soft">{A('ar.col.posted')}</dt><dd className="font-semibold">{day(open.createdAt)}</dd></div>
              <div className="flex justify-between gap-4 px-4 py-3"><dt className="text-ink-soft">{A('ar.col.expires')}</dt><dd className="font-semibold">{open.expiresAt ? day(open.expiresAt) : A('ar.noexp')}</dd></div>
            </dl>

            {openIsPending && (
              <>
                <label className="block">
                  <span className="type-label mb-1.5 block text-ink-soft">{A('ar.note')}</span>
                  <textarea className={`${inputCls} min-h-24 py-3`} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder={A('ar.note.ph')} />
                </label>
                <div className="grid gap-2 sm:grid-cols-2">
                  <button type="button" disabled={busy} onClick={() => sendBack(open)} className={btnDanger}><Undo2 size={17} />{A('ar.sendback')}</button>
                  <button type="button" disabled={busy} onClick={() => publish(open)} className={btnPrimary}><Send size={17} />{A('ar.publish')}</button>
                </div>
              </>
            )}
            {openIsLive && (
              <button type="button" disabled={busy} onClick={() => end(open)} className={`${btnDanger} w-full`}>{A('ar.end')}</button>
            )}
          </>
        )}
      </Modal>
    </div>
  )
}
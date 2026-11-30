import { useEffect, useMemo, useState } from 'react'
import { useLocation, useOutletContext } from 'react-router-dom'
import {
  CheckCircle2, Clock, CloudSun, FilePen, Fish, Info, Megaphone, Minus, PenLine, Send, ShieldAlert,
  Snowflake, Sparkles, Timer, Trash2, TriangleAlert, Wand2,
} from 'lucide-react'
import { Badge, Empty, Modal, Panel, Seg, Stat, btnGhost, btnPrimary, inputCls, type LIcon } from './AdminBits'
import { api } from '../../lib/api'
import { useSettings } from '../../lib/settings'
import { localeOf } from '../../lib/time'
import type { Ctx } from './data'

type Status = 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'REJECTED'
type Sev = 'INFO' | 'WARNING' | 'DANGER'
type Aud = 'FISHERFOLK' | 'BUYER' | 'ALL'
type Adv = {
  id: string
  title: string
  body: string
  titleFil: string | null
  bodyFil: string | null
  severity: Sev
  audience: string | null
  status: Status
  source: 'MANUAL' | 'AI'
  reasoning: string | null
  reviewNote: string | null
  expiresAt: string | null
  createdAt: string
}
type Topic = { id: string; label: string; hint: string }
type Finding = { topic: string; label: string; found: boolean; created: boolean; message: string }
type Tab = 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'REJECTED'
type Form = {
  id: string | null
  ai: boolean
  reasoning: string | null
  reviewNote: string | null
  title: string
  body: string
  titleFil: string
  bodyFil: string
  severity: Sev
  audience: Aud
  expiry: 'keep' | 'none' | '1' | '3' | '7'
  keepIso: string | null
}

const TOPIC_ICON: Record<string, LIcon> = {
  STORAGE_REMINDER: Snowflake,
  SELLING_REMINDER: Timer,
  WEATHER_AWARENESS: CloudSun,
  PROCESSING_IDEAS: Fish,
  GENERAL_REMINDER: Megaphone,
}
const SEV: Record<Sev, { icon: LIcon; label: string; tint: string }> = {
  INFO: { icon: Info, label: 'Info', tint: 'bg-seafoam text-teal' },
  WARNING: { icon: TriangleAlert, label: 'Warning', tint: 'bg-risk-moderate-bg text-risk-moderate' },
  DANGER: { icon: ShieldAlert, label: 'Danger', tint: 'bg-risk-critical-bg text-risk-critical' },
}
const AUD: { k: Aud; label: string }[] = [
  { k: 'FISHERFOLK', label: 'Fisherfolk' },
  { k: 'BUYER', label: 'Buyers' },
  { k: 'ALL', label: 'Everyone' },
]
const audLabel = (v: string | null) => (v === 'FISHERFOLK' ? 'Fisherfolk' : v === 'BUYER' ? 'Buyers' : v === 'ORGANIZATION' ? 'Organizations' : 'Everyone')
const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong')
const small = 'type-label inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-3 transition active:scale-[0.98] disabled:opacity-50'

const blank = (): Form => ({
  id: null, ai: false, reasoning: null, reviewNote: null, title: '', body: '', titleFil: '', bodyFil: '',
  severity: 'INFO', audience: 'FISHERFOLK', expiry: 'none', keepIso: null,
})
const fromAdv = (a: Adv): Form => ({
  id: a.id, ai: a.source === 'AI', reasoning: a.reasoning, reviewNote: a.status === 'REJECTED' ? a.reviewNote : null,
  title: a.title, body: a.body, titleFil: a.titleFil ?? '', bodyFil: a.bodyFil ?? '',
  severity: a.severity, audience: (a.audience === 'FISHERFOLK' || a.audience === 'BUYER' ? a.audience : 'ALL') as Aud,
  expiry: a.expiresAt ? 'keep' : 'none', keepIso: a.expiresAt,
})

export default function Advisories() {
  const { toast } = useOutletContext<Ctx>()
  const { lang } = useSettings()
  const { state } = useLocation()  
  const [rows, setRows] = useState<Adv[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [topics, setTopics] = useState<Topic[]>([])
  const [tab, setTab] = useState<Tab>('DRAFT')

  const [mode, setMode] = useState<'ai' | 'write'>('ai')
  const [topic, setTopic] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [drafting, setDrafting] = useState(false)

  const [checking, setChecking] = useState(false)
  const [findings, setFindings] = useState<Finding[] | null>(null)

  const [form, setForm] = useState<Form | null>(null)
  const [fl, setFl] = useState<'en' | 'fil'>('en')
  const [saving, setSaving] = useState(false)

  const loc = localeOf(lang)
  const day = (iso: string) => new Date(iso).toLocaleDateString(loc, { month: 'short', day: 'numeric' })

  useEffect(() => {
    let on = true
    api.get<Adv[]>('/advisories/all').then((r) => { if (on) setRows(r) }).catch(() => { if (on) setFailed(true) })
    api.get<Topic[]>('/advisories/ai/topics').then((r) => { if (on) setTopics(r) }).catch(() => {})
    return () => { on = false }
  }, [])

  // the Catches page can send a ready-made message (spoilage alert): open the editor with it filled in
  useEffect(() => {
    const d = (state as { draft?: { text: string; type: string; place: string; sev: string } } | null)?.draft
    if (!d) return
    setFl('en')
    setForm({ ...blank(), title: `${d.type} · ${d.place}`.slice(0, 120), body: d.text, severity: d.sev === 'warning' ? 'WARNING' : 'INFO' })
    window.history.replaceState({}, '') // so a refresh does not open it again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const by = useMemo(() => {
    const all = rows ?? []
    const pick = (s: Status) => all.filter((r) => r.status === s)
    return { DRAFT: pick('DRAFT'), PENDING_REVIEW: pick('PENDING_REVIEW'), PUBLISHED: pick('PUBLISHED'), REJECTED: pick('REJECTED') }
  }, [rows])
  const list = by[tab]

  const upsert = (a: Adv) => setRows((p) => (p ? (p.some((x) => x.id === a.id) ? p.map((x) => (x.id === a.id ? a : x)) : [a, ...p]) : [a]))

  const openEditor = (f: Form) => { setFl('en'); setForm(f) }

  const draftWithAi = async () => {
    if (!topic) return
    setDrafting(true)
    try {
      const a = await api.post<Adv>('/advisories/ai/draft', { topic, note: note.trim() || undefined })
      upsert(a)
      setNote('')
      toast('Draft ready. Check it before you send it.')
      openEditor(fromAdv(a))
    } catch (e) {
      toast(errMsg(e))
    } finally {
      setDrafting(false)
    }
  }

  const check = async () => {
    setChecking(true)
    try {
      const r = await api.post<{ created: Adv[]; findings: Finding[] }>('/advisories/ai/suggestions', {})
      r.created.forEach(upsert)
      setFindings(r.findings)
      toast(r.created.length ? `${r.created.length} new draft${r.created.length > 1 ? 's' : ''} to review` : 'Nothing new to suggest right now')
      if (r.created.length) setTab('DRAFT')
    } catch (e) {
      toast(errMsg(e))
    } finally {
      setChecking(false)
    }
  }

  const save = async (send: boolean) => {
    if (!form) return
    if (!form.title.trim() || !form.body.trim()) {
      setFl('en')
      toast('Write the English title and message first.')
      return
    }
    const expiresAt =
      form.expiry === 'none' ? null : form.expiry === 'keep' ? form.keepIso : new Date(Date.now() + Number(form.expiry) * 86_400_000).toISOString()
    const payload = {
      title: form.title, body: form.body, titleFil: form.titleFil || null, bodyFil: form.bodyFil || null,
      severity: form.severity, audience: form.audience === 'ALL' ? null : form.audience, expiresAt,
    }
    setSaving(true)
    try {
      let a = form.id
        ? await api.patch<Adv>(`/advisories/${form.id}`, payload)
        : await api.post<Adv>('/advisories', { ...payload, draft: true })
      if (send) a = await api.post<Adv>(`/advisories/${a.id}/submit`, {})
      upsert(a)
      toast(send ? 'Sent to the Super Admin for review' : 'Draft saved')
      setTab(send ? 'PENDING_REVIEW' : 'DRAFT')
      setForm(null)
    } catch (e) {
      toast(errMsg(e))
    } finally {
      setSaving(false)
    }
  }

  const submit = async (a: Adv) => {
    try {
      upsert(await api.post<Adv>(`/advisories/${a.id}/submit`, {}))
      toast('Sent to the Super Admin for review')
    } catch (e) {
      toast(errMsg(e))
    }
  }
  const discard = async (a: Adv) => {
    try {
      await api.post(`/advisories/${a.id}/discard`, {})
      setRows((p) => (p ? p.filter((x) => x.id !== a.id) : p))
      toast('Draft discarded')
    } catch (e) {
      toast(errMsg(e))
    }
  }

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f))
  const needNote = mode === 'ai' && topic === 'GENERAL_REMINDER' && !note.trim()

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat icon={FilePen} label="Drafts" value={by.DRAFT.length} note="Yours to finish" />
        <Stat icon={Clock} tone="amber" label="Waiting for review" value={by.PENDING_REVIEW.length} note="With the Super Admin" />
        <Stat icon={Megaphone} tone="green" label="Live" value={by.PUBLISHED.length} note="Published by you" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel icon={PenLine} title="New advisory" sub="Nothing is sent until the Super Admin approves it">
          <div className="space-y-4">
            <Seg<'ai' | 'write'>
              value={mode}
              onChange={setMode}
              items={[{ k: 'ai', label: 'Draft with AI' }, { k: 'write', label: 'Write it myself' }]}
            />

            {mode === 'ai' ? (
              <>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {topics.map((t) => {
                    const Icon = TOPIC_ICON[t.id] ?? Megaphone
                    const on = topic === t.id
                    return (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setTopic(t.id)}
                        className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${on ? 'border-teal bg-seafoam/50 ring-2 ring-teal/20' : 'border-line bg-card hover:bg-seafoam/30'}`}
                      >
                        <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${on ? 'bg-teal text-on-accent' : 'bg-seafoam text-teal'}`}><Icon size={18} strokeWidth={1.8} /></span>
                        <span className="min-w-0">
                          <b className="type-label block">{t.label}</b>
                          <span className="type-caption block text-ink-soft">{t.hint}</span>
                        </span>
                      </button>
                    )
                  })}
                </div>
                <label className="block">
                  <span className="type-label mb-1.5 block text-ink-soft">
                    Note for the AI {topic === 'GENERAL_REMINDER' ? '(required)' : '(optional)'}
                  </span>
                  <input
                    className={inputCls}
                    maxLength={200}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="For example: the fish port is closed on Sunday"
                  />
                </label>
                <button type="button" className={`${btnPrimary} w-full sm:w-auto`} disabled={!topic || needNote || drafting} onClick={draftWithAi}>
                  <Wand2 size={18} />{drafting ? 'Drafting…' : 'Draft with AI'}
                </button>
              </>
            ) : (
              <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-line bg-mint/60 p-5">
                <p className="type-body-medium text-ink-soft">Write your own title and message in English and, if you like, Filipino.</p>
                <button type="button" className={btnPrimary} onClick={() => openEditor(blank())}><PenLine size={18} />Start a blank advisory</button>
              </div>
            )}
          </div>
        </Panel>

        <Panel icon={Sparkles} title="Suggestions from your data" sub="LAMBAT's rules find it, the AI words it">
          <div className="space-y-4">
            <p className="type-caption text-ink-soft">
              Checks catches at risk, unmet buyer requests and available fish. A small count is never reported, so no one's catch can be identified.
            </p>
            <button type="button" className={`${btnGhost} w-full`} disabled={checking} onClick={check}>
              <Sparkles size={18} className="text-teal" />{checking ? 'Checking…' : 'Check now'}
            </button>
            {findings && (
              <ul className="space-y-2">
                {findings.map((f) => (
                  <li key={f.topic} className="flex items-start gap-3 rounded-lg border border-line p-3">
                    <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-full ${f.created ? 'bg-risk-low-bg text-risk-low' : 'bg-mint text-ink-soft'}`}>
                      {f.created ? <CheckCircle2 size={16} /> : <Minus size={16} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="type-label">{f.label}</p>
                      <p className="type-caption text-ink-soft">{f.message}</p>
                    </div>
                    {f.created && <Badge tone="green">Draft</Badge>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Panel>
      </div>

      <Seg<Tab>
        value={tab}
        onChange={setTab}
        items={[
          { k: 'DRAFT', label: 'Drafts', n: by.DRAFT.length },
          { k: 'PENDING_REVIEW', label: 'In review', n: by.PENDING_REVIEW.length },
          { k: 'PUBLISHED', label: 'Live', n: by.PUBLISHED.length },
          { k: 'REJECTED', label: 'Sent back', n: by.REJECTED.length },
        ]}
      />

      <Panel flush>
        {failed ? (
          <p className="p-6 text-risk-high">Something went wrong. Try again.</p>
        ) : rows === null ? (
          <p className="p-6 text-ink-soft">Loading…</p>
        ) : list.length === 0 ? (
          <Empty icon={Megaphone} text={tab === 'DRAFT' ? 'No drafts yet. Draft one with AI or write your own.' : tab === 'PENDING_REVIEW' ? 'Nothing is waiting for review.' : tab === 'PUBLISHED' ? 'None of your advisories are live.' : 'Nothing was sent back.'} />
        ) : (
          <ul className="divide-y divide-line">
            {list.map((r) => {
              const s = SEV[r.severity] ?? SEV.INFO
              const editable = r.status === 'DRAFT' || r.status === 'REJECTED'
              return (
                <li key={r.id} className="space-y-3 px-5 py-4">
                  <div className="flex items-start gap-3">
                    <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${s.tint}`}><s.icon size={22} strokeWidth={1.8} /></span>
                    <div className="min-w-0 flex-1">
                      <b className="block truncate text-[15px] leading-tight">{r.title}</b>
                      <span className="block truncate text-sm text-ink-soft">{r.body}</span>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {r.source === 'AI' && <Badge tone="teal"><Sparkles size={12} className="mr-1" />AI-drafted</Badge>}
                        <Badge tone="slate">{audLabel(r.audience)}</Badge>
                        <span className="type-caption text-ink-soft">{day(r.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                  {r.status === 'REJECTED' && r.reviewNote && (
                    <p className="rounded-lg bg-risk-moderate-bg px-3 py-2 text-sm text-risk-moderate"><b>Sent back:</b> {r.reviewNote}</p>
                  )}
                  {editable && (
                    <div className="flex flex-wrap gap-2 pl-14">
                      <button type="button" className={`${small} border border-line bg-card hover:bg-seafoam/60`} onClick={() => openEditor(fromAdv(r))}><PenLine size={15} />Edit</button>
                      <button type="button" className={`${small} bg-teal text-on-accent hover:brightness-110`} onClick={() => submit(r)}><Send size={15} />Send for review</button>
                      <button type="button" className={`${small} text-risk-critical hover:bg-risk-critical-bg`} onClick={() => discard(r)}><Trash2 size={15} />Discard</button>
                    </div>
                  )}
                  {r.status === 'PENDING_REVIEW' && <p className="pl-14 text-sm text-ink-soft">Waiting for the Super Admin to publish or send it back.</p>}
                </li>
              )
            })}
          </ul>
        )}
      </Panel>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit advisory' : 'New advisory'} wide>
        {form && (
          <>
            {form.ai && (
              <div className="flex items-start gap-3 rounded-xl bg-seafoam/60 p-3.5">
                <Sparkles size={18} className="mt-0.5 shrink-0 text-teal" />
                <div className="min-w-0 text-sm">
                  <b className="block">AI draft. Check every detail before you send it.</b>
                  {form.reasoning && <span className="text-ink-soft">{form.reasoning}</span>}
                </div>
              </div>
            )}
            {form.reviewNote && (
              <p className="rounded-lg bg-risk-moderate-bg px-3.5 py-2.5 text-sm text-risk-moderate"><b>Sent back:</b> {form.reviewNote}</p>
            )}

            <Seg<'en' | 'fil'> value={fl} onChange={setFl} items={[{ k: 'en', label: 'English' }, { k: 'fil', label: 'Filipino' }]} />
            <label className="block">
              <span className="type-label mb-1.5 block text-ink-soft">Title{fl === 'fil' ? ' (optional)' : ''}</span>
              <input
                className={inputCls}
                maxLength={120}
                value={fl === 'en' ? form.title : form.titleFil}
                onChange={(e) => set(fl === 'en' ? 'title' : 'titleFil', e.target.value)}
              />
            </label>
            <label className="block">
              <span className="type-label mb-1.5 flex justify-between text-ink-soft">
                <span>Message{fl === 'fil' ? ' (optional)' : ''}</span>
                <span className="tabular-nums">{(fl === 'en' ? form.body : form.bodyFil).length}/1000</span>
              </span>
              <textarea
                className={`${inputCls} min-h-32 py-3`}
                maxLength={1000}
                value={fl === 'en' ? form.body : form.bodyFil}
                onChange={(e) => set(fl === 'en' ? 'body' : 'bodyFil', e.target.value)}
              />
            </label>

            <div>
              <span className="type-label mb-1.5 block text-ink-soft">How serious is it?</span>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(SEV) as Sev[]).map((k) => {
                  const s = SEV[k]
                  const on = form.severity === k
                  return (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={on}
                      onClick={() => set('severity', k)}
                      className={`flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3 type-label transition ${on ? `${s.tint} border-transparent ring-2 ring-teal/30` : 'border-line bg-card hover:bg-seafoam/30'}`}
                    >
                      <s.icon size={16} />{s.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className="type-label mb-1.5 block text-ink-soft">Who gets it?</span>
                <Seg<Aud> value={form.audience} onChange={(v) => set('audience', v)} items={AUD} />
              </div>
              <label className="block">
                <span className="type-label mb-1.5 block text-ink-soft">Ends</span>
                <select className={inputCls} value={form.expiry} onChange={(e) => set('expiry', e.target.value as Form['expiry'])}>
                  {form.keepIso && <option value="keep">Keep {day(form.keepIso)}</option>}
                  <option value="none">No end date</option>
                  <option value="1">In 1 day</option>
                  <option value="3">In 3 days</option>
                  <option value="7">In 7 days</option>
                </select>
              </label>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button type="button" className={btnGhost} disabled={saving} onClick={() => save(false)}>Save draft</button>
              <button type="button" className={btnPrimary} disabled={saving} onClick={() => save(true)}><Send size={17} />Send for review</button>
            </div>
          </>
        )}
      </Modal>
    </div>
  )
}
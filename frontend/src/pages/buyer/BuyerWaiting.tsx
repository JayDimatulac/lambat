import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import AuthLayout from '../../components/auth/AuthLayout'
import LogoutSheet from '../../components/auth/LogoutSheet'
import { ChoiceTile, TextField } from '../../components/auth/Fields'
import AnchorScene from '../../components/buyer/AnchorScene'
import { useAuth, useUser } from '../../lib/auth'
import type { BuyerReq, BuyerType } from '../../lib/accounts'
import { kindOf, missingCount, requirementRows } from '../../lib/buyerKinds'
import RequirementsForm from '../../components/buyer/RequirementsForm'
import { useT, type Key } from '../../lib/i18n'
import { useBT } from '../../lib/buyerText'
import { useSettings } from '../../lib/settings'

const TYPES: BuyerType[] = ['market', 'trader', 'restaurant', 'smokehouse']

// The only page a buyer sees until an admin approves them. When the admin approves, this page opens the pier by itself.
export default function BuyerWaiting() {
  const t = useT()
  const b = useBT()
  const { lang } = useSettings()  
  const user = useUser()
  const { resubmit, saveRequirements } = useAuth()
  const [askLogout, setAskLogout] = useState(false)
  const prof = user.buyer
  const [biz, setBiz] = useState(prof?.businessName ?? '')
  const [type, setType] = useState<BuyerType>(prof?.buyerType ?? 'market')
  const [address, setAddress] = useState(prof?.address ?? '')
  const [err, setErr] = useState(false)
  const [req, setReq] = useState<BuyerReq>(prof?.requirements ?? {})
  const [saving, setSaving] = useState(false)

  if (user.status === 'ACTIVE') return <Navigate to="/buyer" replace />
   const correction = user.verification === 'NEEDS_CORRECTION' // an admin asked them to fix something
  const rejected = user.status === 'REJECTED' || correction
  const fixTitle = lang === 'fil' ? 'Paki-ayos ang iyong mga detalye' : 'Please fix your details'
  const fixWhy = lang === 'fil' ? 'Ano ang aayusin' : 'What to fix'
  const L = lang === 'fil' ? 'fil' : 'en'
  const kind = kindOf(prof?.kind ?? prof?.buyerType)
  const draftMissing = missingCount(requirementRows(kind, req, L)) // the form on screen
  const needDocs = !!prof && missingCount(requirementRows(kind, prof.requirements, L)) > 0 // nothing complete has been sent yet
  const sendDocs = lang === 'fil' ? 'Ipadala ang mga dokumento' : 'Send my documents'
  const docsSent = lang === 'fil' ? 'Naipadala na ang iyong mga dokumento. Sinusuri na ito ng admin.' : 'Your documents were sent. An admin is checking them.'
  const stepAt = 1 // sent is done, being checked is now

  return (
    <AuthLayout>
      <div className="space-y-5">
        <AnchorScene tone={rejected ? 'no' : 'wait'} />
        <div>
          <h1 className="font-numeral text-[26px] font-semibold leading-tight">{correction ? fixTitle : rejected ? b('wait.no.title') : b('wait.title')}</h1>
          {!rejected && <p className="mt-2 text-lg">{b('wait.text')}</p>}
        </div>

        {rejected ? (
          <>
            <div className="rounded-lg border-2 border-risk-critical-line bg-risk-critical-bg p-4">
              <p className="text-sm font-bold text-risk-critical">{correction ? fixWhy : b('wait.no.why')}</p>
              <p className="mt-1 text-base font-semibold text-risk-critical">{user.note || '—'}</p>
            </div>
            <p className="text-base">{b('wait.no.fix')}</p>
            <TextField label={t('reg.biz')} value={biz} onChange={(e) => setBiz(e.target.value)} />
            <div className="space-y-2" role="radiogroup" aria-label={t('reg.biztype')}>
              {TYPES.map((x) => <ChoiceTile key={x} selected={type === x} onClick={() => setType(x)} title={t(`party.${x}` as Key)} />)}
            </div>
            <TextField label="Address" value={address} onChange={(e) => setAddress(e.target.value)} error={err ? b('wait.no.fill') : null} />
                          <RequirementsForm kind={kind} value={req} onChange={setReq} showErrors={err} lang={L} />
            <button type="button" onClick={() => { if (!biz.trim() || !address.trim() || draftMissing > 0) return setErr(true); resubmit({ businessName: biz.trim(), buyerType: type, address: address.trim(), kind: prof?.kind, requirements: req }) }}
              className="flex min-h-14 w-full items-center justify-center rounded-full bg-coral text-lg font-semibold text-deep shadow-raised transition active:scale-[0.98]">
              {b('wait.no.send')}
            </button>
          </>
        ) : (
          <>
            {/* the tide line: sent, being checked, approved */}
            <ol className="flex items-start justify-between">
              {(['wait.s1', 'wait.s2', 'wait.s3'] as const).map((k, i) => (
                <li key={k} className="relative flex flex-1 flex-col items-center gap-1 text-center">
                  {i > 0 && <span aria-hidden="true" className={`absolute right-1/2 top-[15px] h-0.5 w-full ${i <= stepAt ? 'bg-teal' : 'bg-line'}`} />}
                  <span className={`relative z-10 grid size-8 place-items-center rounded-full border-2 ${i <= stepAt ? 'border-teal bg-teal text-on-accent' : 'border-line bg-card'} ${i === stepAt ? 'anim-pop ring-4 ring-seafoam' : ''}`}>
                    {i < stepAt ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.6L10 17.4L19 7" /></svg> : i === stepAt ? <i className="anim-glow size-2.5 rounded-full bg-on-accent" /> : null}
                  </span>
                  <span className={`text-xs font-semibold ${i <= stepAt ? 'text-navy' : 'text-ink-soft'}`}>{b(k)}</span>
                </li>
              ))}
            </ol>
            <dl className="space-y-2 rounded-lg border border-line bg-mint p-4 text-base">
              <div className="flex justify-between gap-3"><dt className="text-ink-soft">{t('reg.name')}</dt><dd className="font-semibold">{user.name}</dd></div>
              {prof && <div className="flex justify-between gap-3"><dt className="text-ink-soft">{t('reg.biz')}</dt><dd className="text-right font-semibold">{prof.businessName}</dd></div>}
              {prof && <div className="flex justify-between gap-3"><dt className="text-ink-soft">{t('reg.biztype')}</dt><dd className="text-right font-semibold">{t(`party.${prof.buyerType}` as Key)}</dd></div>}
              <div className="flex justify-between gap-3"><dt className="text-ink-soft">{t('buyer.status')}</dt><dd className="font-bold">{t('status.PENDING')}</dd></div>
            </dl>
                      {needDocs ? (
              <div className="space-y-4 rounded-lg border-2 border-teal bg-seafoam/40 p-4">
                <RequirementsForm kind={kind} value={req} onChange={setReq} showErrors={err} lang={L} />
                <button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    if (draftMissing > 0) return setErr(true)
                    setSaving(true)
                    await saveRequirements(req)
                    setSaving(false)
                  }}
                  className="flex min-h-14 w-full items-center justify-center rounded-full bg-coral text-lg font-semibold text-deep shadow-raised transition active:scale-[0.98] disabled:opacity-60"
                >
                  {sendDocs}
                </button>
              </div>
            ) : prof?.requirements ? (
              <p className="text-center text-sm text-ink-soft">{docsSent}</p>
            ) : null}  
          </>
        )}

        <button type="button" onClick={() => setAskLogout(true)} className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full border-2 border-teal text-lg font-semibold text-teal">
          <LogOut size={22} strokeWidth={1.8} aria-hidden />
          {t('auth.logout')}
        </button>
      </div>
      <LogoutSheet open={askLogout} onClose={() => setAskLogout(false)} />
    </AuthLayout>
  )
}
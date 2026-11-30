import { useState } from 'react'
import { Clock, ShieldAlert, ShieldCheck } from 'lucide-react'
import { Modal, btnPrimary, inputCls } from '../pages/admin/AdminBits'
import { useAuth, useUser } from '../lib/auth'
import { useSettings } from '../lib/settings'

type ProofType = 'FISHR_REGISTRATION' | 'LGU_CONFIRMATION' | 'OTHER'

const TXT = {
  en: {
    NOT_SUBMITTED: { title: 'Get approved to connect with buyers', text: 'You can log catches now. Send one proof so an admin can approve you before you send offers.', cta: 'Send my proof' },
    PENDING: { title: 'Waiting for admin approval', text: 'An admin is checking your proof. You can keep logging catches in the meantime.', cta: '' },
    NEEDS_CORRECTION: { title: 'Please fix your proof and send it again', text: '', cta: 'Update my proof' },
    REJECTED: { title: 'Your application was not approved', text: '', cta: 'Apply again' },
    form: { title: 'Send your proof', kind: 'What kind of proof?', send: 'Send for approval', cancel: 'Cancel', need: 'Please fill this in.', note: 'Admin note' },
    proof: {
      FISHR_REGISTRATION: { label: 'FishR registration number', ph: 'Registration number', hint: 'The number on your fisherfolk registration.' },
      LGU_CONFIRMATION: { label: 'Confirmed by the municipal agriculture or fisheries office', ph: 'Office and name of the person', hint: 'Write the office and the name of someone there who can confirm you.' },
      OTHER: { label: "Barangay captain or fishers' association", ph: 'Name and role', hint: 'Write their name and role.' },
    },
  },
  fil: {
    NOT_SUBMITTED: { title: 'Magpa-apruba para makipag-ugnayan sa mga mamimili', text: 'Puwede ka nang magtala ng huli. Magpadala ng isang patunay para maaprubahan ka ng admin bago ka magpadala ng alok.', cta: 'Ipadala ang patunay' },
    PENDING: { title: 'Naghihintay ng pag-apruba ng admin', text: 'Sinusuri ng admin ang iyong patunay. Puwede ka pa ring magtala ng huli habang naghihintay.', cta: '' },
    NEEDS_CORRECTION: { title: 'Paki-ayos ang patunay at ipadala ulit', text: '', cta: 'Baguhin ang patunay' },
    REJECTED: { title: 'Hindi naaprubahan ang iyong aplikasyon', text: '', cta: 'Mag-apply ulit' },
    form: { title: 'Ipadala ang iyong patunay', kind: 'Anong uri ng patunay?', send: 'Ipadala para sa pag-apruba', cancel: 'Kanselahin', need: 'Pakisagutan ito.', note: 'Tala ng admin' },
    proof: {
      FISHR_REGISTRATION: { label: 'FishR registration number', ph: 'Registration number', hint: 'Ang numero sa iyong rehistro bilang mangingisda.' },
      LGU_CONFIRMATION: { label: 'Kinumpirma ng tanggapan ng agrikultura o pangisdaan ng bayan', ph: 'Tanggapan at pangalan ng tao', hint: 'Isulat ang tanggapan at ang pangalan ng taong makakakumpirma sa iyo.' },
      OTHER: { label: 'Kapitan ng barangay o samahan ng mangingisda', ph: 'Pangalan at tungkulin', hint: 'Isulat ang kanilang pangalan at tungkulin.' },
    },
  },
} as const

const LOOK = {
  NOT_SUBMITTED: { box: 'border-line bg-seafoam/50', dot: 'bg-seafoam text-teal', Icon: ShieldCheck },
  PENDING: { box: 'border-risk-moderate-line bg-risk-moderate-bg', dot: 'bg-card text-risk-moderate', Icon: Clock },
  NEEDS_CORRECTION: { box: 'border-risk-moderate-line bg-risk-moderate-bg', dot: 'bg-card text-risk-moderate', Icon: ShieldAlert },
  REJECTED: { box: 'border-risk-critical-line bg-risk-critical-bg', dot: 'bg-card text-risk-critical', Icon: ShieldAlert },
} as const

// Tells a fisherfolk where their approval stands. Approved people see nothing.
export default function VerificationBanner({ className = '' }: { className?: string }) {
  const user = useUser()
  const { sendVerification } = useAuth()
  const { lang } = useSettings()
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<ProofType>('FISHR_REGISTRATION')
  const [ref, setRef] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const v = user.verification
  if (user.role !== 'fisherfolk' || !v || v === 'APPROVED') return null

  const T = TXT[lang === 'fil' ? 'fil' : 'en']
  const copy = T[v]
  const look = LOOK[v]
  const P = T.proof[type]

  const submit = async () => {
    if (!ref.trim()) { setErr(T.form.need); return }
    setBusy(true)
    setErr('')
    const res = await sendVerification({ proofType: type, proofRef: ref.trim() })
    setBusy(false)
    if (res.ok) { setOpen(false); setRef('') } else setErr(res.message)
  }

  return (
    <>
      <section role="status" className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${look.box} ${className}`}>
        <span className={`grid size-11 shrink-0 place-items-center rounded-full ${look.dot}`}><look.Icon size={22} strokeWidth={1.8} /></span>
        <div className="min-w-0 flex-1">
          <p className="font-bold leading-tight">{copy.title}</p>
          {copy.text && <p className="mt-0.5 text-sm text-ink-soft">{copy.text}</p>}
          {(v === 'NEEDS_CORRECTION' || v === 'REJECTED') && user.note && (
            <p className="mt-1.5 text-sm"><b>{T.form.note}:</b> {user.note}</p>
          )}
        </div>
        {copy.cta && (
          <button type="button" onClick={() => { setErr(''); setOpen(true) }} className={`${btnPrimary} shrink-0`}>{copy.cta}</button>
        )}
      </section>

      <Modal open={open} onClose={() => setOpen(false)} title={T.form.title}>
        <div>
          <span className="type-label mb-1.5 block text-ink-soft">{T.form.kind}</span>
          <div className="grid gap-2">
            {(Object.keys(T.proof) as ProofType[]).map((k) => {
              const on = type === k
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setType(k)}
                  className={`min-h-11 rounded-lg border px-3.5 py-2.5 text-left text-sm font-semibold transition ${on ? 'border-teal bg-seafoam/50 ring-2 ring-teal/20' : 'border-line bg-card hover:bg-seafoam/30'}`}
                >
                  {T.proof[k].label}
                </button>
              )
            })}
          </div>
        </div>
        <label className="block">
          <span className="type-label mb-1.5 block text-ink-soft">{P.hint}</span>
          <input className={inputCls} maxLength={80} value={ref} onChange={(e) => setRef(e.target.value)} placeholder={P.ph} />
        </label>
        {err && <p role="alert" className="text-sm font-semibold text-risk-critical">{err}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={() => setOpen(false)} className="type-label min-h-11 rounded-lg border border-line px-4 transition hover:bg-seafoam/60">{T.form.cancel}</button>
          <button type="button" disabled={busy} onClick={submit} className={btnPrimary}>{T.form.send}</button>
        </div>
      </Modal>
    </>
  )
}
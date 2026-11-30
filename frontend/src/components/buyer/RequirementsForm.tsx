import { ChoiceTile, TextField } from '../auth/Fields'
import { TIER_NOTE, pick, type BuyerKind, type BuyerReq } from '../../lib/buyerKinds'

const TXT = {
  en: { title: 'Your documents', doc: 'Which document are you sending?', number: 'Document no.', issuer: 'Issued by', until: 'Valid until (optional)', reg: 'DTI / SEC / CDA no.', fill: 'Please fill in the required details.', free: 'Document (for example, barangay clearance)' },
  fil: { title: 'Ang iyong mga dokumento', doc: 'Anong dokumento ang ipapadala mo?', number: 'Numero ng dokumento', issuer: 'Inilabas ng', until: 'May bisa hanggang (opsyonal)', reg: 'DTI / SEC / CDA no.', fill: 'Punan ang mga kailangang detalye.', free: 'Dokumento (halimbawa, barangay clearance)' },
} as const

// The documents a buyer sends so an admin can verify them. Which documents are accepted depends on the buyer's category.
// The parent keeps the values and decides when they are complete (see missingCount in lib/buyerKinds).
export default function RequirementsForm({ kind, value, onChange, showErrors, lang }: {
  kind: BuyerKind | undefined
  value: BuyerReq
  onChange: (v: BuyerReq) => void
  showErrors: boolean
  lang: 'en' | 'fil'
}) {
  const T = TXT[lang]
  const set = (patch: Partial<BuyerReq>) => onChange({ ...value, ...patch })
  const need = (v?: string) => (showErrors && !v?.trim() ? T.fill : null)

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-numeral text-xl font-semibold">{T.title}</h2>
        {kind && <p className="mt-1 text-sm text-ink-soft">{pick(TIER_NOTE[kind.tier], lang)}</p>}
      </div>

      {kind && kind.proofs.length > 0 ? (
        <div className="space-y-2" role="radiogroup" aria-label={T.doc}>
          <p className="text-base font-semibold">{T.doc}</p>
          {kind.proofs.map((p) => (
            <ChoiceTile key={p.key} selected={value.proof === p.key} onClick={() => set({ proof: p.key })} title={pick(p, lang)} />
          ))}
          {showErrors && !value.proof && <p role="alert" className="text-sm font-semibold text-risk-critical">{T.fill}</p>}
        </div>
      ) : (
        <TextField label={T.free} value={value.proof ?? ''} onChange={(e) => set({ proof: e.target.value })} error={need(value.proof)} />
      )}

      <TextField label={T.number} value={value.number ?? ''} maxLength={60} onChange={(e) => set({ number: e.target.value })} error={need(value.number)} />
      <TextField label={T.issuer} value={value.issuer ?? ''} maxLength={80} onChange={(e) => set({ issuer: e.target.value })} error={need(value.issuer)} />
      <TextField label={T.until} type="date" value={value.validUntil ?? ''} onChange={(e) => set({ validUntil: e.target.value })} />
      {kind?.tier === 'business' && (
        <TextField label={T.reg} value={value.regNo ?? ''} maxLength={60} onChange={(e) => set({ regNo: e.target.value })} error={need(value.regNo)} />
      )}
    </div>
  )
}
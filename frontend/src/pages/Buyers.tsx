import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { ComponentType, ReactNode } from 'react'
import { ArrowRight, Check, FlaskConical, Info, Radar as RadarIcon, RotateCw, Share2, Users, Zap } from 'lucide-react'
import NeedRadar, { type Blip } from '../components/buyer/NeedRadar'
import OrdersToFinish from '../components/buyer/OrdersToFinish'
import VerificationBanner from '../components/VerificationBanner'
import Radar from '../components/buyer/Radar'
import PartyCard from '../components/buyer/PartyCard'
import Button from '../components/ui/Button'
import Chip from '../components/ui/Chip'
import Disclaimer from '../components/ui/Disclaimer'
import Segmented from '../components/ui/Segmented'
import { StallIcon } from '../components/buyer/BuyerIcons'
import FishArt from '../components/FishArt'
import { FishIcon, PierIcon, RowsIcon } from '../components/icons'
import { byUrgency, isActive, type Catch } from '../data/mock'
import { useCatches } from '../data/store'
import { useUser } from '../lib/auth'
import { between, locate, townOf } from '../lib/geo'
import { useMarket, usualPrice } from '../lib/market'
import { ApiError } from '../lib/api'
import { buyerName, sendOffer, useMyOffers, useMyOrders, useNeedMatches, whenFrom, type ApiOffer, type MatchedNeed, type When } from '../lib/marketApi'
import { matchesFor, type Kind } from '../lib/buyers'
import { countdownText, sellByText } from '../lib/time'
import { useT } from '../lib/i18n'
import { useSettings } from '../lib/settings'
import radarDay from '../assets/radar/radar-day.webp'
import radarNight from '../assets/radar/radar-night.webp'

type View = 'radar' | 'list'
type Live = { need: MatchedNeed; km: number; bearing: number; mins: number; reach: boolean }

const WHEN: Record<When, string> = { today: 'Today', tomorrow: 'Tomorrow', week: 'This week' }
const RANGES = [5, 10, 20, 40]
const SPEED_KMH = 20 // a tricycle or motorbike on a coastal road
const field = 'min-h-12 w-full rounded-md border border-line bg-mint px-3 text-base font-semibold'

/* A titled card used on the right-hand side of the page */
function Panel({ icon: Icon, title, badge, grow, children }: { icon: ComponentType<{ size?: number; className?: string }>; title: string; badge?: ReactNode; grow?: boolean; children: ReactNode }) {
  return (
    <section className={`rounded-lg border border-line bg-card p-4 shadow-rest sm:p-5 ${grow ? 'flex flex-1 flex-col' : ''}`}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-sans text-base font-bold">
          <Icon size={20} className="shrink-0 text-teal" />
          {title}
        </h3>
        {badge}
      </div>
      <div className={grow ? 'flex flex-1 flex-col justify-center' : ''}>{children}</div>
    </section>
  )
}

/* The radar's scenery: your sea scene (day or night) with a veil so the labels stay readable. Decoration only. */
function RadarBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <img src={radarDay} alt="" loading="lazy" className="scene-day absolute inset-0 size-full object-cover object-right-bottom" />
      <img src={radarNight} alt="" loading="lazy" className="scene-night absolute inset-0 size-full object-cover object-right-bottom" />
      <div className="radar-veil absolute inset-0" />
    </div>
  )
}

/* One real buyer need, with the offer form for the catch you picked. */
function NeedRow({ live, c, offers, onSent, selected }: { live: Live; c: Catch; offers: ApiOffer[]; onSent: () => void; selected?: boolean }) {
  const need = live.need
  const sent = offers.find((o) => o.needId === need.id && o.catchId === c.id) // the list is newest first
  const active = sent && (sent.status === 'PENDING' || sent.status === 'ACCEPTED')
  const [kg, setKg] = useState(String(Math.min(need.kilos, c.kg)))
  const [price, setPrice] = useState(String(need.pricePerKg ?? usualPrice(c.species)))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const send = async () => {
    const k = Math.min(c.kg, Math.max(1, parseInt(kg, 10) || 1))
    const p = Math.max(1, parseInt(price, 10) || 1)
    setBusy(true)
    setErr('')
    try {
      await sendOffer({ catchId: c.id, buyerId: need.buyerId, needId: need.id, kilos: k, pricePerKg: p })
      onSent()
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Could not send the offer')
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className={`space-y-3 rounded-lg border bg-card p-4 shadow-rest ${selected ? 'border-coral' : 'border-line'}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-numeral text-lg font-bold">{buyerName(need)} needs {need.kilos} kg</h3>
          <p className="text-sm text-ink-soft">{WHEN[whenFrom(need.neededBy)]}{need.pricePerKg ? ` · up to ₱${need.pricePerKg}/kg` : ' · no price limit'}</p>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${live.reach ? 'bg-seafoam text-teal' : 'bg-mint text-ink-soft'}`}>
          {live.km.toFixed(1)} km
        </span>
      </div>
      <p className="text-sm font-semibold text-ink-soft">
        About {Math.max(1, Math.round(live.mins))} min away · {live.reach ? 'you can arrive in time' : 'your fish may be too old by then'}
      </p>
      {need.buyer.mobileMasked && <p className="text-sm font-semibold text-ink-soft">Mobile {need.buyer.mobileMasked} · full number after they accept</p>}
      {need.note && <p className="text-sm text-ink-soft">“{need.note}”</p>}

      {active ? (
        <p className="rounded-md bg-seafoam p-3 text-sm font-semibold text-teal">
          {sent.status === 'ACCEPTED' ? 'Accepted' : 'Offer sent, waiting for the buyer'} · {sent.kilos} kg at ₱{sent.pricePerKg}/kg
        </p>
      ) : (
        <div className="space-y-3">
          {sent?.status === 'DECLINED' && <p className="text-sm font-semibold text-risk-critical">Your last offer was declined. You can send a new one.</p>}
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1 text-sm font-semibold">
              Kilos
              <input inputMode="numeric" value={kg} onChange={(e) => setKg(e.target.value.replace(/\D/g, ''))} className={field} />
            </label>
            <label className="block space-y-1 text-sm font-semibold">
              Your price (₱/kg)
              <input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))} className={field} />
            </label>
          </div>
          {err && <p role="alert" className="text-sm font-semibold text-risk-critical">{err}</p>}
          <Button className="min-h-12 w-full" disabled={busy} onClick={send}>{busy ? 'Sending…' : 'Send offer'}</Button>
        </div>
      )}
    </article>
  )
}

export default function Buyers() {
  const t = useT()
  const { lang } = useSettings()
  const { catches, resetDemo: reloadCatches } = useCatches() // resetDemo only reloads from the server
  const user = useUser()
  const { postListing } = useMarket()
  const [params, setParams] = useSearchParams()
  const [kind, setKind] = useState<Kind>('buyer')
  const [view, setView] = useState<View>('radar')
  const [picked, setPicked] = useState<string | null>(null)
  const [pickedNeed, setPickedNeed] = useState<string | null>(null)
  const [range, setRange] = useState(20)
  const [offered, setOffered] = useState<Set<string>>(new Set())

  // a catch with a confirmed order cannot take another offer: it is finished in "Orders to finish", not scanned
  const { orders, reload: reloadOrders } = useMyOrders()
  const selling = new Set(orders.filter((o) => o.status === 'CONFIRMED').map((o) => o.catchId))
  const finish = <OrdersToFinish orders={orders} onChanged={() => { reloadOrders(); reloadCatches() }} />
  const active = catches.filter(isActive).filter((x) => !selling.has(x.id)).sort(byUrgency)
  const c = active.find((x) => x.id === params.get('catch')) ?? active[0]
  const matches = useMemo(() => (c ? matchesFor(c, kind) : []), [c, kind])

  // The real buyers asking for this fish: how far, which way, and can the fish arrive in time
  const here = locate(user.fisher?.landing ?? user.barangay)
  // a fisherfolk who is not approved yet cannot see or answer buyers: the banner explains, and we stop asking the server
  const blocked = user.role === 'fisherfolk' && !!user.verification && user.verification !== 'APPROVED'
  const { needs: found, loading, error, scannedAt, scan } = useNeedMatches(blocked ? undefined : c?.id)
  const { offers: myOffers, reload: reloadOffers } = useMyOffers()
  const lives = useMemo<Live[]>(() => {
    if (!c) return []
    return found
      .map((n) => {
        const { km, bearing } = between(here, locate(n.barangay || n.buyer.barangay), n.id)
        const mins = (km / SPEED_KMH) * 60
        return { need: n, km, bearing, mins, reach: mins <= c.minsMin }
      })
      .sort((a, b) => a.km - b.km)
  }, [found, c, here])

  if (!c) {
    return (
      <div className="space-y-3">
        <h2 className="text-[26px]">{t('nav.buyers')}</h2>
        {finish}
        <p className="rounded-md border border-dashed border-line bg-card p-8 text-center text-ink-soft">{t('buyers.empty')}</p>
      </div>
    )
  }

  const inRange = lives.filter((l) => l.km <= range)
  const selectedLive = inRange.find((l) => l.need.id === pickedNeed) ?? inRange.find((l) => l.reach) ?? inRange[0]
  const blips: Blip[] = lives.map((l) => ({ id: l.need.id, label: buyerName(l.need), place: townOf(l.need.barangay) || l.need.barangay, kg: l.need.kilos, km: l.km, bearing: l.bearing, reach: l.reach }))
  const reachableLive = inRange.filter((l) => l.reach).length

  // The sample side (barangay programs), kept for the Share tab
  const selectedId = matches.some((m) => m.party.id === picked) ? picked : (matches[0]?.party.id ?? null)
  const selected = matches.find((m) => m.party.id === selectedId)
  const reachable = matches.filter((m) => m.reachable).length
  const accent = '#e8735a'
  const offer = (id: string) => {
    setOffered((s) => new Set(s).add(`${c.id}:${id}`))
    if (kind === 'buyer') postListing(c, user.shortName, user.id)
  }
  const isOffered = (id: string) => offered.has(`${c.id}:${id}`)

  const liveRadar = (
    <section className="relative flex h-full flex-col overflow-hidden rounded-lg shadow-raised" style={{ background: 'linear-gradient(180deg, var(--tide-sky-0), var(--tide-sea-2))' }}>
      <RadarBackdrop />
      <div className="relative z-10 flex items-start justify-between gap-2 px-4 pt-4 text-white">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 font-numeral text-lg font-bold text-white">
            <RadarIcon size={22} strokeWidth={1.8} aria-hidden="true" className="shrink-0" />
            {t('buyers.radar')}
          </h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-white/85">
            {!error && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-coral anim-glow" />}
            {error ? error : scannedAt ? t('buyers.livescan', { time: new Date(scannedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }) : t('buyers.scanning')}
          </p>
        </div>
        <button type="button" onClick={scan} disabled={loading} aria-label={t('buyers.scan')} className="inline-flex size-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-coral text-sm font-bold text-deep shadow-rest transition hover:brightness-105 disabled:opacity-60 sm:w-auto sm:px-4">
          <RotateCw size={18} strokeWidth={2.2} aria-hidden="true" className={loading ? 'animate-spin' : ''} />
          <span className="hidden sm:inline">{loading ? t('buyers.scanning') : t('buyers.scan')}</span>
        </button>
      </div>
      <div className="relative z-10 grid grid-cols-4 gap-2 px-4 pt-3 sm:flex sm:flex-wrap">
        {RANGES.map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={range === r}
            onClick={() => setRange(r)}
            className={`min-h-11 rounded-full border px-0 text-sm font-semibold transition sm:px-4 ${range === r ? 'border-white bg-white text-deep' : 'border-white/35 bg-white/10 text-white hover:bg-white/20'}`}
          >
            {r} km
          </button>
        ))}
      </div>
      <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-2 sm:py-3">
        <div className="w-full max-w-[250px] sm:max-w-[340px]">
          <NeedRadar blips={blips} selectedId={selectedLive?.need.id ?? null} onSelect={setPickedNeed} range={range} />
        </div>
      </div>
      <div className="relative z-10 mx-4 mb-4 mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full bg-deep/60 px-3 py-2 text-xs font-semibold text-white">
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full border-2 border-cream bg-coral" />{t('radar.l.reach')}</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full border-2 border-dashed border-white/70" />{t('radar.l.late')}</span>
        <span>{t('radar.l.kg')}</span>
      </div>
    </section>
  )

  const sampleRadar = (
    <section className="relative flex h-full flex-col overflow-hidden rounded-lg shadow-raised" style={{ background: 'linear-gradient(180deg, var(--tide-sky-0), var(--tide-sea-2))' }}>
      <RadarBackdrop />
      <div className="relative z-10 flex items-center justify-between px-4 pt-4 text-white">
        <h2 className="flex items-center gap-2 font-numeral text-lg font-bold text-white">
          <RadarIcon size={22} strokeWidth={1.8} aria-hidden="true" className="shrink-0" />
          {t('buyers.radar')}
        </h2>
        <span className="rounded-full bg-deep/50 px-2.5 py-0.5 text-xs font-semibold text-white">{t('ui.sample')}</span>
      </div>
      <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-2 sm:py-3">
        <div className="w-full max-w-[250px] sm:max-w-[340px]">
          <Radar
            matches={matches}
            selectedId={selectedId}
            onSelect={setPicked}
            accent={accent}
            label={(m) => `${m.party.name}, ${m.party.km} km, ${m.reachable ? t('radar.reach') : t('radar.noreach')}`}
          />
        </div>
      </div>
      <div className="relative z-10 mx-4 mb-4 mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-full bg-deep/60 px-4 py-2 text-xs font-semibold text-white">
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full border-2 border-cream" style={{ background: accent }} />{t('radar.reach')}</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full border-2 border-dashed border-white/70" />{t('radar.noreach')}</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full border-2 border-coral" />{t('buyers.best')}</span>
      </div>
    </section>
  )

  const isLive = kind === 'buyer'

  // LIVE side: the buyers who are really asking for this fish
  const callout = isLive && !blocked && inRange.length === 0 && (
    <div role="status" className="flex items-start gap-3 rounded-lg border border-line bg-gradient-to-r from-seafoam to-ice p-4">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-teal text-on-accent"><Info size={20} aria-hidden="true" /></span>
      <div className="min-w-0">
        <p className="font-bold">{lives.length === 0 ? t('buyers.nobody', { species: c.species }) : t('buyers.wider', { km: range })}</p>
        {lives.length === 0 && <p className="mt-0.5 hidden text-sm text-ink-soft sm:block">{t('buyers.keepopen')}</p>}
      </div>
    </div>
  )

  const liveBody = blocked ? (
    <p className="px-2 py-6 text-center text-sm text-ink-soft">Buyers who are asking for your fish will show here once an admin approves you.</p>
  ) : inRange.length === 0 ? (
    <div className="flex flex-col items-center gap-2 px-2 py-4 text-center">
      <StallIcon size={72} strokeWidth={1.4} className="text-teal/70" />
      <p className="font-bold">{t('buyers.none.title')}</p>
      <p className="max-w-sm text-sm text-ink-soft">{t('buyers.none.hint')}</p>
    </div>
  ) : view === 'radar' && selectedLive ? (
    <div className="space-y-4">
      <NeedRow key={`${selectedLive.need.id}:${c.id}`} live={selectedLive} c={c} offers={myOffers} onSent={reloadOffers} selected />
      {inRange.length > 1 && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-ink-soft">Other buyers</p>
          <div className="flex flex-wrap gap-2">
            {inRange.filter((l) => l.need.id !== selectedLive.need.id).map((l) => (
              <Chip key={l.need.id} compact active={false} onClick={() => setPickedNeed(l.need.id)}>{buyerName(l.need)} · {l.km.toFixed(1)} km</Chip>
            ))}
          </div>
        </div>
      )}
    </div>
  ) : (
    <div className="grid gap-4 md:grid-cols-2 md:items-start">
      {inRange.map((l) => <NeedRow key={`${l.need.id}:${c.id}`} live={l} c={c} offers={myOffers} onSent={reloadOffers} />)}
    </div>
  )

  const quickActions = (
    <Panel icon={Zap} title={t('buyers.actions')}>
      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => { setKind('share'); setPicked(null) }}
          className="flex min-h-16 items-center gap-3 rounded-md bg-teal p-3 text-left text-on-accent shadow-rest transition hover:brightness-110 active:scale-[0.98]"
        >
          <Share2 size={26} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block font-bold leading-tight">{t('buyers.share.t')}</span>
            <span className="block text-xs">{t('buyers.share.s')}</span>
          </span>
        </button>
        <Link
          to={`/value-added?catch=${c.id}`}
          className="flex min-h-16 items-center gap-3 rounded-md border border-line bg-seafoam p-3 transition hover:bg-ice active:scale-[0.98]"
        >
          <FlaskConical size={26} strokeWidth={1.8} className="shrink-0 text-teal" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block font-bold leading-tight">{t('buyers.value.t')}</span>
            <span className="block text-xs text-ink-soft">{t('buyers.value.s')}</span>
          </span>
        </Link>
      </div>
    </Panel>
  )

  const liveRight = (
    <>
      {callout}
      {/* with nobody in range the callout above already says so: no second, empty "Nearby buyers" card */}
      {inRange.length > 0 && (
        <Panel icon={Users} grow title={t('buyers.nearby')} badge={<span className="rounded-full bg-seafoam px-3 py-1 text-xs font-bold">{t('buyers.found', { n: inRange.length })}</span>}>
          {liveBody}
        </Panel>
      )}
      {quickActions}
    </>
  )

  // SHARE side (sample barangay programs): unchanged
  const shareResults = view === 'radar' && selected ? (
    <PartyCard m={selected} kg={c.kg} best={selected.party.id === matches.find((m) => m.reachable)?.party.id} selected offered={isOffered(selected.party.id)} onOffer={() => offer(selected.party.id)} />
  ) : (
    matches.map((m, i) => (
      <PartyCard key={m.party.id} m={m} kg={c.kg} best={i === 0 && m.reachable} offered={isOffered(m.party.id)} onOffer={() => offer(m.party.id)} />
    ))
  )

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5">
      <VerificationBanner />
      {finish}

      {/* 1. Pick the catch, and see its status, in one card */}
      <section className="space-y-4 rounded-lg border border-line bg-card p-4 shadow-rest sm:p-5">
        <div className="space-y-3">
          <p className="flex items-center gap-2 text-base font-bold">
            <FishIcon size={20} className="shrink-0 text-teal" />
            {t('va.pick')}
          </p>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
            {active.map((x) => (
              <Chip key={x.id} compact active={x.id === c.id} onClick={() => { setParams({ catch: x.id }); setPickedNeed(null) }} className="inline-flex shrink-0 items-center gap-1.5">
                {x.id === c.id && <Check size={16} strokeWidth={2.4} aria-hidden="true" />}
                {x.species} · {x.kg} kg
              </Chip>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 overflow-hidden rounded-md bg-gradient-to-r from-seafoam via-ice to-seafoam p-3 sm:p-4">
          <FishArt shape={c.shape} species={c.species} speciesId={c.speciesId} size="sm" className="h-16 w-28 shrink-0" />
          <span aria-hidden="true" className="hidden h-10 w-px bg-line sm:block" />
          <div className="min-w-[8rem] flex-1">
            <p className="text-sm">{c.minsMin > 0 ? `${t('detail.timeleft')}: ${countdownText(c.minsMin)} · ${sellByText(c.hoursMin, lang, t)}` : t('detail.timesup')}</p>
          </div>
          <Link to={`/catches/${c.id}`} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border-2 border-teal bg-card px-4 text-sm font-semibold text-teal transition hover:bg-mint">
            {t('va.see')}
            <ArrowRight size={18} strokeWidth={1.8} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* 2. How to look: who to sell to, and radar or list */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex flex-wrap items-center gap-1.5 min-[360px]:gap-2">
          <Segmented<Kind>
            size="sm"
            label={t('nav.buyers')}
            value={kind}
            onChange={(k) => { setKind(k); setPicked(null) }}
            options={[
              { value: 'buyer', label: <><span className="hidden sm:inline-flex"><PierIcon size={20} /></span>{t('nav.buyers')}</> },
              { value: 'share', label: t('strand.share') },
            ]}
          />
          <Segmented<View>
            size="sm"
            label={t('buyers.radar')}
            value={view}
            onChange={setView}
            options={[
              { value: 'radar', label: t('view.radar') },
              { value: 'list', label: <><span className="hidden sm:inline-flex"><RowsIcon size={20} /></span>{t('view.list')}</> },
            ]}
          />
        </div>
        <p className="flex items-center gap-1.5 text-sm font-semibold text-ink-soft">
          {isLive ? (inRange.length > 0 ? `${reachableLive} of ${inRange.length} buyers can be reached in time` : '') : t('buyers.summary', { n: reachable })}
          {(!isLive || inRange.length > 0) && <Info size={16} strokeWidth={1.8} aria-hidden="true" />}
        </p>
      </div>

      {/* 3. The radar beside the answer. In list view the answers take the full width. */}
      {isLive ? (
        view === 'radar' ? (
          <div className="space-y-5 lg:grid lg:grid-cols-[1.05fr_1fr] lg:items-stretch lg:gap-6 lg:space-y-0">
            {liveRadar}
            <div className="flex flex-col gap-4">{liveRight}</div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">{liveRight}</div>
        )
      ) : view === 'radar' ? (
        <div className="space-y-5 lg:grid lg:grid-cols-[1.05fr_1fr] lg:items-stretch lg:gap-6 lg:space-y-0">
          {sampleRadar}
          <div className="flex flex-col gap-4">{shareResults}</div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 md:items-start">{shareResults}</div>
      )}

      {!isLive && <Disclaimer>{t('buyers.note')}</Disclaimer>}
    </div>
  )
}
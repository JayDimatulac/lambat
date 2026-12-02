import { api, ApiError, getToken, setToken } from './api'
import { initialsOf, shortName, type Account, type BuyerProfile, type BuyerReq, type BuyerType, type FisherProfile, type Role, type SessionUser, type Status, type Verification } from './accounts'
type ApiUser = {
  id: string
  role: 'FISHERFOLK' | 'BUYER' | 'ADMIN' | 'SUPER_ADMIN' | 'ORGANIZATION'
  status: Status
  name: string
  mobile: string
  email: string | null
  barangay: string
  businessName: string | null
  buyerType: string | null
  statusNote: string | null
  verificationStatus?: Verification
  smsOptIn?: boolean
  profile: { fisher?: FisherProfile; buyer?: { address?: string; kind?: string; requirements?: BuyerReq }; verification?: { proofType: string; proofRef: string } } | null
  createdAt: string
}

const ROLE_FROM_API: Record<ApiUser['role'], Role> = {
  FISHERFOLK: 'fisherfolk',
  BUYER: 'buyer',
  ADMIN: 'admin',
SUPER_ADMIN: 'super_admin',
  ORGANIZATION: 'organization',
}

export function fromApiUser(u: ApiUser): SessionUser {
  const role = ROLE_FROM_API[u.role]
  return {
    id: u.id,
    role,
    status: u.status,
    name: u.name,
    mobile: u.mobile,
    email: u.email ?? undefined,
    barangay: u.barangay,
    createdAt: Date.parse(u.createdAt),
    fisher: role === 'fisherfolk' ? u.profile?.fisher : undefined,
    buyer:
      role === 'buyer'
        ? { businessName: u.businessName ?? '', buyerType: (u.buyerType as BuyerType) ?? 'market', address: u.profile?.buyer?.address ?? '', kind: u.profile?.buyer?.kind, requirements: u.profile?.buyer?.requirements }
        : undefined,
    note: u.statusNote ?? undefined,
    verification: role === 'fisherfolk' || role === 'buyer' ? u.verificationStatus : undefined,
    proof: role === 'fisherfolk' && u.profile?.verification ? { type: u.profile.verification.proofType, ref: u.profile.verification.proofRef } : undefined,
    smsOptIn: u.smsOptIn ?? false,
    initials: initialsOf(u.name).toUpperCase(),
    shortName: shortName(u.name),
  }
}

export type ApiLoginResult =
  | { ok: true; user: SessionUser }
  | { ok: false; error: 'creds' | 'suspended' | 'busy' | 'network' }

export async function apiLogin(identifier: string, password: string): Promise<ApiLoginResult> {
  try {
    const r = await api.post<{ token: string; user: ApiUser }>('/auth/login', { mobile: identifier, password })
    setToken(r.token)
    return { ok: true, user: fromApiUser(r.user) }
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.status === 0) return { ok: false, error: 'network' }
      if (e.status === 403) return { ok: false, error: 'suspended' }
      if (e.status === 429) return { ok: false, error: 'busy' }
    }
    return { ok: false, error: 'creds' }
  }
}

export type ApiRegisterInput = {
  role: 'fisherfolk' | 'buyer'
  name: string
  mobile: string
  barangay: string
  password: string
  email?: string
  smsOptIn?: boolean
  fisher?: FisherProfile
  buyer?: BuyerProfile
}
export type ApiRegisterResult =
  | { ok: true; user: SessionUser }
  | { ok: false; error: 'mobile_taken' | 'invalid' | 'busy' | 'network'; message: string }

export async function apiRegister(input: ApiRegisterInput): Promise<ApiRegisterResult> {
  const common = { name: input.name, mobile: input.mobile, barangay: input.barangay, password: input.password, email: input.email, smsOptIn: input.smsOptIn === true }
  const body =
    input.role === 'fisherfolk'
      ? {
          ...common,
          role: 'FISHERFOLK',
          boatOrGear: [input.fisher?.boat, ...(input.fisher?.gear ?? [])].filter(Boolean).join(', ') || undefined,
          fishingArea: input.fisher?.ground ?? undefined,
          profile: { fisher: input.fisher },
        }
      : {
          ...common,
          role: 'BUYER',
          businessName: input.buyer?.businessName,
          buyerType: input.buyer?.buyerType,
          profile: { buyer: { address: input.buyer?.address ?? '', kind: input.buyer?.kind } },
        }
  try {
    const r = await api.post<{ token: string; user: ApiUser }>('/auth/register', body)
    setToken(r.token)
    return { ok: true, user: fromApiUser(r.user) }
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.status === 0) return { ok: false, error: 'network', message: e.message }
      if (e.status === 429) return { ok: false, error: 'busy', message: e.message }
      if (e.status === 409) return { ok: false, error: 'mobile_taken', message: e.message }
      return { ok: false, error: 'invalid', message: e.message }
    }
    return { ok: false, error: 'invalid', message: 'Something went wrong' }
  }
}

// the saved session, if the token is still good
export async function apiMe(): Promise<SessionUser | null> {
  if (!getToken()) return null
  try {
    const r = await api.get<{ user: ApiUser }>('/auth/me')
    return fromApiUser(r.user)
  } catch {
    return null
  }
}

export async function apiReapply(buyer: BuyerProfile): Promise<SessionUser | null> {
  try {
    const r = await api.patch<{ user: ApiUser }>('/auth/reapply', {
      businessName: buyer.businessName,
      buyerType: buyer.buyerType,
      profile: { buyer: { address: buyer.address, kind: buyer.kind, requirements: buyer.requirements } },
    })
    return fromApiUser(r.user)
  } catch {
    return null
  }
}

export function apiLogout() {
  setToken(null)
}
function toAccount(u: ApiUser): Account {
  const { initials: _initials, shortName: _short, ...rest } = fromApiUser(u)
  void _initials
  void _short
  return { ...rest, salt: '', hash: '' }
}

// everyone, for the admin screens (null if the request failed, so the old list is kept)
export async function apiAdminUsers(): Promise<Account[] | null> {
  try {
    const rows = await api.get<ApiUser[]>('/admin/users')
    return rows.map(toAccount)
  } catch {
    return null
  }
}

// approve, reject (with a note) or suspend. The server does not accept PENDING.
export async function apiSetStatus(id: string, status: Status, note?: string): Promise<boolean> {
  if (status === 'PENDING') return false
  try {
    await api.patch(`/admin/users/${id}/status`, { status, note })
    return true
  } catch {
    return false
  }
}
// Send my application for review. Fisherfolk give one proof; a buyer who fixed their details just sends again.
export async function apiSendVerification(proof?: { proofType: string; proofRef: string }): Promise<{ ok: true; user: SessionUser } | { ok: false; message: string }> {
  try {
    const r = await api.post<{ user: ApiUser }>('/auth/verification', proof ?? {})
    return { ok: true, user: fromApiUser(r.user) }
  } catch (e) {
    return { ok: false, message: e instanceof ApiError ? e.message : 'Something went wrong' }
  }
}

// An admin's decision on an application
export type ReviewAction = 'APPROVE' | 'REQUEST_CORRECTION' | 'REJECT'
export async function apiReview(id: string, action: ReviewAction, note?: string): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    await api.post(`/admin/users/${id}/review`, { action, note })
    return { ok: true }
  } catch (e) {
    return { ok: false, message: e instanceof ApiError ? e.message : 'Something went wrong' }
  }
}

export type ReviewRow = { id: string; action: ReviewAction; note: string | null; createdAt: string; reviewer: { id: string; name: string } }
export async function apiReviewHistory(id: string): Promise<ReviewRow[]> {
  try {
    return await api.get<ReviewRow[]>(`/admin/users/${id}/reviews`)
  } catch {
    return []
  }
}
// A buyer who is waiting for approval sends their documents (kept inside their profile)
export async function apiSaveRequirements(buyer: BuyerProfile): Promise<SessionUser | null> {
  try {
    const r = await api.patch<{ user: ApiUser }>('/auth/me', {
      profile: { buyer: { address: buyer.address, kind: buyer.kind, requirements: buyer.requirements } },
    })
    return fromApiUser(r.user)
  } catch {
    return null
  }
}
// Turn SMS alerts on or off (the settings screen). Returns the updated person, or null if it failed.
export async function apiSetSmsOptIn(on: boolean): Promise<SessionUser | null> {
  try {
    const r = await api.patch<{ user: ApiUser }>('/auth/me', { smsOptIn: on })
    return fromApiUser(r.user)
  } catch {
    return null
  }
}

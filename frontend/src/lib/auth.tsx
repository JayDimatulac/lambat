import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Account, BuyerProfile, BuyerReq, NewAccount, SessionUser, Status } from './accounts'
import { getToken } from './api'
import { apiAdminUsers, apiLogin, apiLogout, apiMe, apiReapply, apiRegister, apiReview, apiSaveRequirements, apiSendVerification, apiSetSmsOptIn, apiSetStatus, type ReviewAction } from './apiAuth'

// Who is signed in. Login, register and the session go through the backend (see apiAuth.ts).
type LoginOutcome =
  | { ok: true; user: SessionUser }
  | { ok: false; error: 'creds' | 'rejected' | 'suspended' | 'busy' | 'network' }
type RegisterOutcome =
  | { ok: true; user: SessionUser; signedIn: boolean }
  | { ok: false; error: 'mobile_taken' | 'not_allowed' | 'invalid' | 'busy' | 'network'; message?: string }

type Ctx = {
  user: SessionUser | null
  accounts: Account[] // everyone, for the admin screen (empty for other roles)
  login: (identifier: string, password: string) => Promise<LoginOutcome>
  register: (input: Omit<NewAccount, 'status'>) => Promise<RegisterOutcome>
  logout: () => void
  setStatus: (id: string, status: Status, note?: string) => void
  resubmit: (profile: BuyerProfile) => void // a buyer who was not approved applies again
  saveRequirements: (req: BuyerReq) => Promise<boolean> // a waiting buyer sends their documents
  sendVerification: (proof?: { proofType: string; proofRef: string }) => Promise<{ ok: true } | { ok: false; message: string }>
  review: (id: string, action: ReviewAction, note?: string) => Promise<{ ok: true } | { ok: false; message: string }> // admin decision
  setSmsOptIn: (on: boolean) => Promise<boolean> // SMS alerts on or off
}

const AuthCtx = createContext<Ctx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<SessionUser | null>(null)
  const [adminList, setAdminList] = useState<Account[]>([])
  const [ready, setReady] = useState(false)
  const started = useRef(false)

  // pick up a saved session (kept per tab) if its token is still good
  useEffect(() => {
    if (started.current) return
    started.current = true
    apiMe().then((u) => {
      setMe(u)
      setReady(true)
    })
  }, [])

  // an expired or invalid token (api.ts announces it): back to the login
  useEffect(() => {
    const onLogout = () => {
      setMe(null)
      setAdminList([])
    }
    window.addEventListener('lambat:logout', onLogout)
    return () => window.removeEventListener('lambat:logout', onLogout)
  }, [])

  // someone suspended while signed in is signed out by the server (401 on the next request).
  // A buyer who was not approved stays in, to read why and to apply again.
  const user = useMemo(() => {
    const ok = !!me && (me.status === 'ACTIVE' || me.status === 'PENDING' || (me.status === 'REJECTED' && me.role === 'buyer'))
    return ok ? me : null
  }, [me])

  const refresh = useCallback(async () => {
    if (!getToken()) return
    const fresh = await apiMe()
    if (fresh) setMe(fresh) // a failed request keeps what we have; a real 401 logs out through the event
  }, [])

  // a buyer waiting for approval (or not approved) sees the admin's decision without logging in again
  // (a fisherfolk waiting for approval is checked the same way: they stay ACTIVE but are not approved yet)
  const waiting = !!user && (user.status !== 'ACTIVE' || (!!user.verification && user.verification !== 'APPROVED'))
  useEffect(() => {
    if (!waiting) return
    const id = setInterval(refresh, 30_000)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(id)
      window.removeEventListener('focus', refresh)
    }
  }, [waiting, refresh])

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'
  const loadAdminList = useCallback(async () => {
    const list = await apiAdminUsers()
    if (list) setAdminList(list)
  }, [])
  useEffect(() => {
    if (!isAdmin) return
    loadAdminList()
    const id = setInterval(loadAdminList, 30_000)
    return () => clearInterval(id)
  }, [isAdmin, loadAdminList])

  const accounts = useMemo(() => (isAdmin ? adminList : []), [isAdmin, adminList])

  const login = useCallback<Ctx['login']>(async (identifier, password) => {
    const res = await apiLogin(identifier, password)
    if (!res.ok) return res
    setMe(res.user)
    return res
  }, [])

  const register = useCallback<Ctx['register']>(async (input) => {
    if (input.role !== 'fisherfolk' && input.role !== 'buyer') return { ok: false, error: 'not_allowed' }
    const res = await apiRegister({
      role: input.role,
      name: input.name,
      mobile: input.mobile,
      barangay: input.barangay,
      password: input.password,
      email: input.email,
      smsOptIn: input.smsOptIn,
      fisher: input.fisher,
      buyer: input.buyer,
    })
    if (!res.ok) return res
    const signedIn = res.user.status === 'ACTIVE' || (res.user.role === 'buyer' && res.user.status === 'PENDING') // buyers sign in right away and verify from inside
    if (signedIn) setMe(res.user)
    else apiLogout()
    return { ok: true, user: res.user, signedIn }
  }, [])

  const setSmsOptIn = useCallback(async (on: boolean) => {
    const u = await apiSetSmsOptIn(on)
    if (u) setMe(u)
    return !!u
  }, [])

  const logout = useCallback(() => {
    apiLogout()
    setMe(null)
    setAdminList([])
  }, [])

  // only an admin may change who is approved (the server enforces this too)
  const setStatus = useCallback(
    (id: string, status: Status, note?: string) => {
      if (user?.role !== 'admin' && user?.role !== 'super_admin') return
      setAdminList((prev) =>
        prev.map((a) => (a.id === id && a.role !== 'admin' && a.role !== 'super_admin' ? { ...a, status, note: status === 'REJECTED' ? note : undefined } : a)),
      )
      // show the change at once, then reload so a refused change snaps back
      apiSetStatus(id, status, note).then(() => loadAdminList())
    },
    [user, loadAdminList],
  )

  // a rejected buyer fixes the details and goes back to the waiting line
  const resubmit = useCallback(
    (profile: BuyerProfile) => {
      if (user?.role !== 'buyer' || (user.status !== 'REJECTED' && user.verification !== 'NEEDS_CORRECTION')) return
      apiReapply(profile).then((u) => {
        if (u) setMe(u)
      })
    },
    [user],
  )

  // a buyer who is waiting for approval sends their documents; the admin sees them in the queue
  const saveRequirements = useCallback<Ctx['saveRequirements']>(
    async (requirements) => {
      if (user?.role !== 'buyer' || !user.buyer) return false
      const u = await apiSaveRequirements({ ...user.buyer, requirements })
      if (u) setMe(u)
      return !!u
    },
    [user],
  )

  // a fisherfolk sends proof (or a buyer sends again) and the new status comes back at once
  const sendVerification = useCallback<Ctx['sendVerification']>(async (proof) => {
    const res = await apiSendVerification(proof)
    if (res.ok) {
      setMe(res.user)
      return { ok: true }
    }
    return res
  }, [])

  // an admin approves, asks for a correction, or declines; the list is reloaded so it always shows the server's answer
  const review = useCallback<Ctx['review']>(
    async (id, action, note) => {
      const res = await apiReview(id, action, note)
      if (res.ok) await loadAdminList()
      return res
    },
    [loadAdminList],
  )

  const value = useMemo(
    () => ({ user, accounts, login, register, logout, setStatus, resubmit, saveRequirements, sendVerification, review, setSmsOptIn }),
    [user, accounts, login, register, logout, setStatus, resubmit, saveRequirements, sendVerification, review, setSmsOptIn],
  )

  if (!ready) return <div className="bg-dawn min-h-dvh" aria-busy="true" />
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export function useAuth() {
  const v = useContext(AuthCtx)
  if (!v) throw new Error('useAuth must be used inside <AuthProvider>')
  return v
}

// For screens that only exist behind a login: the person is always there
export function useUser(): SessionUser {
  const { user } = useAuth()
  if (!user) throw new Error('useUser needs a signed-in person')
  return user
}
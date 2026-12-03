import { lazy, Suspense, type ReactNode } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import Buyers from './pages/Buyers'
import CatchDetail from './pages/CatchDetail'
import Dashboard from './pages/Dashboard'
import Landing from './pages/Landing'
import LogCatch from './pages/LogCatch'
import MyCatches from './pages/MyCatches'
import Placeholder from './pages/Placeholder'
import Profile from './pages/Profile'
import Register from './pages/Register'
import Settings from './pages/Settings'
import Soon from './pages/Soon'
import ValueAdded from './pages/ValueAdded'
import Weather from './pages/Weather'
import { CatchesProvider } from './data/store'
import { useAuth } from './lib/auth'
import { ROLE_HOME, type Role } from './lib/accounts'
import { useT, type Key } from './lib/i18n'
import { MarketProvider } from './lib/market'
import FishLoader from './components/ui/FishLoader'
import NeedsBoard from './pages/NeedsBoard'
import ForgotPassword from './pages/ForgotPassword'

// Admin and buyer pages load only when someone opens them
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'))
const Verifications = lazy(() => import('./pages/admin/Verifications'))
const Listings = lazy(() => import('./pages/admin/Listings'))
const Advisories = lazy(() => import('./pages/admin/Advisories'))
const Reference = lazy(() => import('./pages/admin/Reference'))
const AdvisoryReview = lazy(() => import('./pages/admin/AdvisoryReview'))
const AdminAccounts = lazy(() => import('./pages/admin/AdminAccounts'))
const Reports = lazy(() => import('./pages/admin/Reports'))
const ActivityLog = lazy(() => import('./pages/admin/ActivityLog'))
const ReviewHistory = lazy(() => import('./pages/admin/ReviewHistory'))
const AdminProfile = lazy(() => import('./pages/admin/AdminProfile'))
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'))
const BuyerWaiting = lazy(() => import('./pages/buyer/BuyerWaiting'))
const BuyerHome = lazy(() => import('./pages/buyer/BuyerHome'))
const BuyerOffers = lazy(() => import('./pages/buyer/BuyerOffers'))
const BuyerStall = lazy(() => import('./pages/buyer/BuyerStall'))
const BuyerNeeds = lazy(() => import('./pages/buyer/BuyerNeeds'))
const BuyerOrders = lazy(() => import('./pages/buyer/BuyerOrders'))
const BuyerSettings = lazy(() => import('./pages/buyer/BuyerSettings'))
const BuyerLayout = lazy(() => import('./pages/buyer/BuyerLayout'))
const BuyerPier = lazy(() => import('./pages/buyer/BuyerPier'))

// Placeholder screens get their title from the dictionary so the language toggle works on them too
function Ph({ k }: { k: Key }) {
  const t = useT()
  return <Placeholder title={t(k)} />
}

// Only the right role gets in. Anyone else is sent to the login or to their own home.
// This is for the screen only. The real rule is enforced by the server.
function Guard({ role, children }: { role: Role | Role[]; children?: ReactNode }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/" replace />
  const allowed = Array.isArray(role) ? role : [role]
  if (!allowed.includes(user.role)) return <Navigate to={ROLE_HOME[user.role]} replace />
  return <>{children ?? <Outlet />}</>
}
function SuperOnly({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  return user?.role === 'super_admin' ? <>{children}</> : <Navigate to="/admin" replace />
}

// The buyer's pier opens only for an approved buyer. Anyone still waiting (or not approved) is sent to the waiting page.
// This is for the screen only. The real rule is enforced by the server.
function BuyerGate() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/" replace />
  if (user.role !== 'buyer') return <Navigate to={ROLE_HOME[user.role]} replace />
  if (user.status !== 'ACTIVE') return <Navigate to="/buyer/waiting" replace />
  return <Outlet />
}

// Everything the fisherfolk see. Each fisherfolk account keeps its own catches.
function FisherApp() {
  const { user } = useAuth()
  if (!user) return null
  return (
    <CatchesProvider key={user.id} userId={user.id} demo={!!user.demo}>
      <Outlet />
    </CatchesProvider>
  )
}

export default function App() {
  return (
    <MarketProvider>
      <Suspense fallback={<div className="grid min-h-screen place-items-center"><FishLoader /></div>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          <Route path="/buyer/waiting" element={<Guard role="buyer"><BuyerWaiting /></Guard>} />
          <Route path="/buyer" element={<BuyerGate />}>
            <Route element={<BuyerLayout />}>
              <Route index element={<BuyerHome />} />
              <Route path="pier" element={<BuyerPier />} />
              <Route path="offers" element={<BuyerOffers />} />
              <Route path="needs" element={<BuyerNeeds />} />
              <Route path="orders" element={<BuyerOrders />} />
              <Route path="stall" element={<BuyerStall />} />
              <Route path="alerts" element={<Navigate to="/buyer" replace />} />
              <Route path="settings" element={<BuyerSettings />} />
            </Route>
          </Route>
          <Route path="/org" element={<Guard role="organization"><Soon /></Guard>} />

          <Route path="/admin" element={<Guard role={['admin', 'super_admin']}><AdminLayout /></Guard>}>
            <Route index element={<AdminDashboard />} />
            <Route path="verifications" element={<Verifications />} />
            <Route path="listings" element={<Listings />} />
            <Route path="advisories" element={<Advisories />} />
            <Route path="reference" element={<Reference />} />
            <Route path="history" element={<ReviewHistory />} />
            <Route path="account" element={<AdminProfile />} />
            <Route path="settings" element={<SuperOnly><AdminSettings /></SuperOnly>} />
            <Route path="advisory-review" element={<SuperOnly><AdvisoryReview /></SuperOnly>} />
            <Route path="admins" element={<SuperOnly><AdminAccounts /></SuperOnly>} />
            <Route path="reports" element={<SuperOnly><Reports /></SuperOnly>} />
            <Route path="activity" element={<SuperOnly><ActivityLog /></SuperOnly>} />
          </Route>

          <Route element={<Guard role="fisherfolk" />}>
            <Route element={<FisherApp />}>
              <Route path="/catches/new" element={<LogCatch />} />
              <Route element={<AppShell />}>
                <Route path="/needs" element={<NeedsBoard />} />
                <Route path="/home" element={<Dashboard />} />
                <Route path="/catches" element={<MyCatches />} />
                <Route path="/catches/:id" element={<CatchDetail />} />
                <Route path="/weather" element={<Weather />} />
                <Route path="/buyers" element={<Buyers />} />
                <Route path="/value-added" element={<ValueAdded />} />
                <Route path="/notifications" element={<Ph k="nav.alerts" />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/settings" element={<Settings />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </MarketProvider>
  )
}
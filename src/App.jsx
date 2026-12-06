
import {
  Routes,
  Route,
  NavLink,
  Outlet,
  Navigate,
} from 'react-router-dom'

import {
  LayoutDashboard,
  Library,
  Compass,
  Bookmark,
  CheckCircle2,
  BarChart3,
  Heart,
  History,
  Settings as SettingsIcon,
  LogOut,
  Sparkles,
  ChevronRight,
  MoreHorizontal,
  X,
} from 'lucide-react'

import { useEffect, useState } from 'react'
import { useAuth } from './context/useAuth'

import Dashboard from './pages/Dashboard'
import MyCollection from './pages/MyCollection'
import ExploreAnime from './pages/ExploreAnime'
import AnimeDetails from './pages/AnimeDetails'
import Watchlist from './pages/Watchlist'
import Completed from './pages/Completed'
import Favourites from './pages/Favourites'
import WatchingHistory from './pages/WatchingHistory'
import Statistics from './pages/Statistics'
import SettingsPage from './pages/Settings'

import Login from './pages/Login'
import Signup from './pages/Signup'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'

const navigation = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'My Collection', path: '/collection', icon: Library },
  { name: 'Explore Anime', path: '/explore', icon: Compass },
  { name: 'Watchlist', path: '/watchlist', icon: Bookmark },
  { name: 'Completed', path: '/completed', icon: CheckCircle2 },
  { name: 'Favourites', path: '/favourites', icon: Heart },
  { name: 'Watching History', path: '/history', icon: History },
  { name: 'Statistics', path: '/statistics', icon: BarChart3 },
  { name: 'Settings', path: '/settings', icon: SettingsIcon },
]

const mobileNavigation = [
  navigation[0],
  navigation[1],
  navigation[2],
  navigation[3],
]

const moreNavigation = navigation.slice(4)

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#08090d]">
      <div className="flex flex-col items-center gap-4">
        <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#e50914] border-t-transparent" />
        <p className="text-xs font-medium tracking-widest text-gray-500">
          LOADING ANIME TRACKER
        </p>
      </div>
    </div>
  )
}

function ProtectedRoute() {
  const { user, loading } = useAuth()

  if (loading) return <LoadingScreen />

  return user ? <Outlet /> : <Navigate to="/login" replace />
}

function PublicRoute() {
  const { user, loading } = useAuth()

  if (loading) return <LoadingScreen />

  return user ? <Navigate to="/" replace /> : <Outlet />
}

function ProfileAvatar({ user, size = 'normal' }) {
  const avatar =
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture ||
    ''

  const userName =
    user?.user_metadata?.display_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'A'

  const sizeClass =
    size === 'small'
      ? 'h-9 w-9 text-xs'
      : 'h-10 w-10 text-sm'

  return (
    <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-linear-to-br from-[#e50914] to-[#760008] font-bold text-white shadow-lg shadow-red-950/30 ${sizeClass}`}>
      {avatar ? (
        <img
          src={avatar}
          alt="Profile"
          className="h-full w-full object-cover"
        />
      ) : (
        userName.charAt(0).toUpperCase()
      )}
    </div>
  )
}

function MainLayout() {
  const { user, signOut } = useAuth()
  const [moreOpen, setMoreOpen] = useState(false)

  const userName =
    user?.user_metadata?.display_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'Anime Fan'

  async function handleLogout() {
    await signOut()
  }

  const currentPath = window.location.pathname

  const currentPage =
    navigation.find((item) =>
      item.path === '/'
        ? currentPath === '/'
        : currentPath.startsWith(item.path)
    )?.name || 'Anime Details'

  const isMoreActive = moreNavigation.some((item) =>
    currentPath.startsWith(item.path)
  )

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#08090d] text-white">
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 15% 10%, rgba(229,9,20,0.10), transparent 35%), radial-gradient(ellipse at 90% 85%, rgba(150,0,20,0.07), transparent 35%)',
        }}
      />

      {/* DESKTOP SIDEBAR */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-62.5 flex-col border-r border-white/8 bg-[#0d0e14]/95 shadow-2xl shadow-black/40 backdrop-blur-2xl lg:flex">
        <div className="flex h-18 shrink-0 items-center border-b border-white/[0.07] px-5">
          <NavLink to="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e50914] shadow-lg shadow-red-950/50">
              <Library size={18} strokeWidth={2.2} />
            </div>

            <div>
              <p className="text-[15px] font-extrabold tracking-tight text-white">
                ANIME<span className="text-[#ff303a]">TRACK</span>
              </p>
              <p className="mt-0.5 text-[9px] font-medium tracking-[0.2em] text-gray-500">
                YOUR ANIME WORLD
              </p>
            </div>
          </NavLink>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-6">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-600">
            Main Menu
          </p>

          {navigation.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 rounded-xl px-3 py-2.75 text-[13px] font-medium transition-all duration-200 ${
                    isActive
                      ? 'border border-red-500/20 bg-[#e50914]/15 text-white shadow-sm shadow-red-950/20'
                      : 'border border-transparent text-gray-400 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute bottom-2 left-0 top-2 w-0.75 rounded-r-full bg-[#e50914]" />
                    )}

                    <Icon
                      size={17}
                      strokeWidth={isActive ? 2.2 : 1.8}
                      className={
                        isActive
                          ? 'text-[#ff4049]'
                          : 'text-gray-500 transition group-hover:text-gray-200'
                      }
                    />

                    <span className="flex-1">{item.name}</span>

                    {isActive && (
                      <ChevronRight size={14} className="text-[#ff4049]" />
                    )}
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="shrink-0 border-t border-white/[0.07] p-4">
          <div className="mb-4 rounded-xl border border-red-500/10 bg-linear-to-br from-red-500/10 to-transparent p-3">
            <div className="mb-2 flex items-center gap-2">
              <Sparkles size={15} className="text-[#ff454e]" />
              <span className="text-[11px] font-semibold text-gray-200">
                Anime Enthusiast
              </span>
            </div>

            <p className="text-[10px] leading-relaxed text-gray-500">
              Keep track of your favourite anime and your watching journey.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/3 p-3">
            <ProfileAvatar user={user} size="small" />

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">
                {userName}
              </p>
              <p className="truncate text-[10px] text-gray-500">
                {user?.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium text-gray-400 transition hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="relative min-h-screen lg:pl-62.5">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/[0.07] bg-[#08090d]/90 px-3 backdrop-blur-2xl sm:h-18 sm:px-6 lg:px-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-medium uppercase tracking-[0.17em] text-gray-500 sm:text-[10px]">
                Workspace
              </span>
              <span className="h-1 w-1 rounded-full bg-[#e50914]" />
              <span className="text-[9px] text-gray-500 sm:text-[10px]">
                Anime Tracker
              </span>
            </div>

            <h1 className="mt-1 text-sm font-semibold tracking-wide text-white sm:text-base">
              {currentPage}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold text-gray-200">
                Welcome back
              </p>
              <p className="mt-0.5 text-[10px] text-gray-500">
                Enjoy your anime journey
              </p>
            </div>

            <NavLink
              to="/settings"
              className="rounded-full transition hover:scale-105 hover:ring-2 hover:ring-red-500/30"
              title="Profile settings"
            >
              <ProfileAvatar user={user} size="normal" />
            </NavLink>
          </div>
        </header>

        <main className="relative mx-auto min-h-[calc(100vh-64px)] w-full max-w-[1700px] p-3 pb-28 sm:p-5 sm:pb-8 md:p-7 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* MOBILE MORE MENU */}
      {moreOpen && (
        <>
          <button
            type="button"
            aria-label="Close more menu"
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            onClick={() => setMoreOpen(false)}
          />

          <div className="fixed bottom-20 right-3 z-50 w-56 overflow-hidden rounded-2xl border border-white/10 bg-[#15161e]/95 p-2 shadow-2xl shadow-black/50 backdrop-blur-2xl lg:hidden">
            <div className="flex items-center justify-between px-3 py-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
                More Pages
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="rounded-lg p-1 text-gray-500 hover:bg-white/10 hover:text-white"
                aria-label="Close menu"
              >
                <X size={15} />
              </button>
            </div>

            {moreNavigation.map((item) => {
              const Icon = item.icon

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMoreOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                      isActive
                        ? 'bg-red-500/15 text-white'
                        : 'text-gray-400 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <Icon size={17} />
                  <span>{item.name}</span>
                </NavLink>
              )
            })}

            <div className="my-2 border-t border-white/10" />

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-gray-400 transition hover:bg-red-500/10 hover:text-red-400"
            >
              <LogOut size={17} />
              Sign Out
            </button>
          </div>
        </>
      )}

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0d0e14]/95 px-1 pb-[env(safe-area-inset-bottom)] pt-2 shadow-[0_-10px_35px_rgba(0,0,0,0.35)] backdrop-blur-2xl lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-around">
          {mobileNavigation.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                onClick={() => setMoreOpen(false)}
                className={({ isActive }) =>
                  `flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-2 transition ${
                    isActive
                      ? 'text-[#ff4049]'
                      : 'text-gray-500 hover:text-gray-300'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      size={20}
                      strokeWidth={isActive ? 2.4 : 1.8}
                    />
                    <span className="max-w-full truncate text-[9px] font-medium sm:text-[10px]">
                      {item.name === 'My Collection' ? 'Collection' : item.name === 'Explore Anime' ? 'Explore' : item.name}
                    </span>
                    {isActive && (
                      <span className="absolute bottom-0.75 h-0.5 w-5 rounded-full bg-[#e50914]" />
                    )}
                  </>
                )}
              </NavLink>
            )
          })}

          <button
            type="button"
            onClick={() => setMoreOpen(!moreOpen)}
            className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-2 transition ${
              moreOpen || isMoreActive
                ? 'text-[#ff4049]'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <MoreHorizontal size={21} />
            <span className="text-[9px] font-medium sm:text-[10px]">
              More
            </span>
          </button>
        </div>
      </nav>
    </div>
  )
}

function App() {
  useEffect(() => {
    const savedTheme = localStorage.getItem('anime-tracker-theme') || 'dark'
    document.documentElement.dataset.theme = savedTheme
  }, [])

  return (
    <Routes>
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/collection" element={<MyCollection />} />
          <Route path="/explore" element={<ExploreAnime />} />
          <Route path="/anime/:id" element={<AnimeDetails />} />
          <Route path="/watchlist" element={<Watchlist />} />
          <Route path="/completed" element={<Completed />} />
          <Route path="/favourites" element={<Favourites />} />
          <Route path="/history" element={<WatchingHistory />} />
          <Route path="/statistics" element={<Statistics />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App

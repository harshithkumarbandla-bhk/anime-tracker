
import {
  Routes,
  Route,
  NavLink,
  Outlet,
  Navigate,
  useLocation,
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
  ChevronDown,
  MoreHorizontal,
  X,
  UserRound,
  ArrowUpRight,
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

const pageDescriptions = {
  Dashboard: 'Your personal anime overview',
  'My Collection': 'Manage your anime collection',
  'Explore Anime': 'Discover your next favourite anime',
  Watchlist: 'Keep track of what you want to watch',
  Completed: 'Your completed anime journey',
  Favourites: 'Your personally selected favourites',
  'Watching History': 'Look back at your watching activity',
  Statistics: 'Insights into your anime journey',
  Settings: 'Manage your account and preferences',
  'Anime Details': 'Explore anime information and related titles',
}

const mobileNavigation = navigation.slice(0, 4)
const moreNavigation = navigation.slice(4)

const themeStyles = `
  .app-shell {
    --sidebar-width: 260px;

    --app-bg: #090a0f;
    --app-surface: #101117;
    --app-card: #151720;
    --app-raised: #1d202b;
    --app-border: rgba(255,255,255,.075);
    --app-text: #f5f5f7;
    --app-secondary: #d1d5db;
    --app-muted: #9ca3af;
    --app-subtle: #737987;
    --app-hover: rgba(255,255,255,.055);
    --app-active: rgba(239,68,68,.12);
    --app-active-border: rgba(239,68,68,.20);
    --app-accent: #ef4444;
    --app-shadow: rgba(0,0,0,.22);

    min-height: 100vh;
    background: var(--app-bg);
    color: var(--app-text);
    transition: background .25s ease, color .25s ease;
  }

  html[data-theme="light"] .app-shell {
    --app-bg: #f5f6fa;
    --app-surface: #ffffff;
    --app-card: #ffffff;
    --app-raised: #f1f2f6;
    --app-border: rgba(15,23,42,.09);
    --app-text: #171923;
    --app-secondary: #374151;
    --app-muted: #64748b;
    --app-subtle: #8993a4;
    --app-hover: rgba(15,23,42,.055);
    --app-active: rgba(229,9,20,.075);
    --app-active-border: rgba(229,9,20,.17);
    --app-accent: #dc2632;
    --app-shadow: rgba(15,23,42,.07);
  }

  html[data-theme="red"] .app-shell {
    --app-bg: #16080b;
    --app-surface: #210c11;
    --app-card: #2a1016;
    --app-raised: #38151d;
    --app-border: rgba(255,150,160,.12);
    --app-text: #fff3f4;
    --app-secondary: #f5cdd0;
    --app-muted: #d29ba2;
    --app-subtle: #b77d85;
    --app-hover: rgba(255,255,255,.06);
    --app-active: rgba(239,68,68,.18);
    --app-active-border: rgba(255,100,110,.25);
    --app-accent: #ff6570;
    --app-shadow: rgba(0,0,0,.24);
  }

  .app-shell,
  .app-shell * {
    box-sizing: border-box;
  }

  .app-shell .app-sidebar,
  .app-shell .app-header,
  .app-shell .app-mobile-nav,
  .app-shell .app-more-menu,
  .app-shell .app-profile-card,
  .app-shell .app-enthusiast-card,
  .app-shell .app-user-menu {
    background: var(--app-surface);
    border-color: var(--app-border);
    color: var(--app-text);
    transition:
      background .22s ease,
      border-color .22s ease,
      color .22s ease;
  }

  .app-shell .app-sidebar {
    width: var(--sidebar-width);
  }

  .app-shell .app-header {
    min-height: 82px;
    background: color-mix(in srgb, var(--app-surface) 94%, transparent);
    box-shadow: 0 5px 25px var(--app-shadow);
  }

  .app-shell .app-content {
    min-height: 100vh;
    padding-left: 0;
  }

  .app-shell .app-main {
    color: var(--app-text);
  }

  .app-shell .app-heading,
  .app-shell .app-brand-title {
    color: var(--app-text);
  }

  .app-shell .app-secondary {
    color: var(--app-secondary);
  }

  .app-shell .app-muted {
    color: var(--app-muted);
  }

  .app-shell .app-subtle {
    color: var(--app-subtle);
  }

  .app-shell .app-divider {
    border-color: var(--app-border);
  }

  .app-shell .app-nav-link {
    color: var(--app-muted);
    border: 1px solid transparent;
    min-height: 43px;
  }

  .app-shell .app-nav-link:hover {
    color: var(--app-text);
    background: var(--app-hover);
  }

  .app-shell .app-nav-link.active {
    color: var(--app-text);
    background: var(--app-active);
    border-color: var(--app-active-border);
  }

  .app-shell .app-nav-icon {
    color: var(--app-muted);
    flex-shrink: 0;
  }

  .app-shell .app-nav-link.active .app-nav-icon {
    color: var(--app-accent);
  }

  .app-shell .app-menu-button {
    color: var(--app-muted);
    transition: background .2s ease, color .2s ease;
  }

  .app-shell .app-menu-button:hover {
    background: var(--app-hover);
    color: var(--app-text);
  }

  .app-shell .app-menu-link {
    color: var(--app-secondary);
  }

  .app-shell .app-menu-link:hover {
    background: var(--app-hover);
    color: var(--app-text);
  }

  .app-shell .app-menu-link.active {
    background: var(--app-active);
    color: var(--app-accent);
  }

  .app-shell .app-mobile-link {
    color: var(--app-subtle);
  }

  .app-shell .app-mobile-link:hover {
    color: var(--app-secondary);
  }

  .app-shell .app-mobile-link.active {
    color: var(--app-accent);
  }

  .app-shell .app-avatar {
    background: linear-gradient(135deg, #ef4444, #8b101a);
    color: #fff;
  }

  .app-shell .app-avatar img {
    background: var(--app-raised);
  }

  .app-shell .app-enthusiast-card {
    background: linear-gradient(
      135deg,
      rgba(229,9,20,.075),
      var(--app-surface)
    );
  }

  .app-shell .app-accent {
    color: var(--app-accent);
  }

  .app-shell .app-logout {
    color: var(--app-muted);
  }

  .app-shell .app-logout:hover {
    background: rgba(239,68,68,.09);
    color: #ef5555;
  }

  .app-shell .app-profile-card:hover {
    background: var(--app-hover);
  }

  /* PROFESSIONAL HEADER */
  .app-shell .app-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-left: 30px;
    padding-right: 34px;
  }

  .app-shell .app-header-eyebrow {
    display: flex;
    align-items: center;
    gap: 9px;
    color: var(--app-subtle);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: .15em;
    text-transform: uppercase;
  }

  .app-shell .app-header-title {
    margin-top: 5px;
    color: var(--app-text);
    font-size: 20px;
    font-weight: 800;
    letter-spacing: -.035em;
    line-height: 1.2;
  }

  .app-shell .app-header-description {
    margin-top: 4px;
    color: var(--app-muted);
    font-size: 11px;
  }

  .app-shell .app-header-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--app-accent);
    box-shadow: 0 0 10px color-mix(in srgb, var(--app-accent) 55%, transparent);
  }

  .app-shell .app-header-profile-button {
    display: flex;
    align-items: center;
    gap: 11px;
    min-height: 48px;
    padding: 5px 10px 5px 6px;
    border: 1px solid var(--app-border);
    border-radius: 15px;
    background: var(--app-card);
    color: var(--app-text);
    transition: .2s ease;
  }

  .app-shell .app-header-profile-button:hover,
  .app-shell .app-header-profile-button[aria-expanded="true"] {
    border-color: color-mix(in srgb, var(--app-accent) 35%, var(--app-border));
    background: var(--app-hover);
  }

  .app-shell .app-header-profile-name {
    max-width: 145px;
    overflow: hidden;
    color: var(--app-text);
    font-size: 11px;
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .app-shell .app-header-profile-label {
    margin-top: 3px;
    color: var(--app-muted);
    font-size: 9px;
  }

  .app-shell .app-header-chevron {
    color: var(--app-muted);
    transition: transform .2s ease;
  }

  .app-shell .app-header-profile-button[aria-expanded="true"] .app-header-chevron {
    transform: rotate(180deg);
  }

  .app-shell .app-user-menu {
    position: absolute;
    top: calc(100% + 12px);
    right: 0;
    z-index: 60;
    width: 265px;
    overflow: hidden;
    border: 1px solid var(--app-border);
    border-radius: 17px;
    box-shadow: 0 18px 55px var(--app-shadow);
    animation: appMenuEnter .16s ease-out;
  }

  .app-shell .app-user-menu-item {
    display: flex;
    width: 100%;
    align-items: center;
    gap: 11px;
    padding: 11px 13px;
    border-radius: 10px;
    color: var(--app-secondary);
    font-size: 12px;
    font-weight: 600;
    text-align: left;
    transition: .18s ease;
  }

  .app-shell .app-user-menu-item:hover {
    background: var(--app-hover);
    color: var(--app-text);
  }

  .app-shell .app-user-menu-item.danger {
    color: #ef5555;
  }

  .app-shell .app-user-menu-item.danger:hover {
    background: rgba(239,68,68,.09);
  }

  .app-shell .app-user-menu-icon {
    display: flex;
    width: 30px;
    height: 30px;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--app-border);
    border-radius: 9px;
    background: var(--app-raised);
  }

  .app-shell .app-header-status {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 8px 11px;
    border: 1px solid var(--app-border);
    border-radius: 999px;
    background: var(--app-card);
    color: var(--app-muted);
    font-size: 10px;
    font-weight: 600;
  }

  .app-shell .app-header-status-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #22c55e;
    box-shadow: 0 0 9px rgba(34,197,94,.45);
  }

  .app-shell .app-profile-link:focus-visible,
  .app-shell .app-nav-link:focus-visible,
  .app-shell button:focus-visible,
  .app-shell a:focus-visible {
    outline: 2px solid var(--app-accent);
    outline-offset: 3px;
  }

  .app-shell .app-header {
    position: sticky;
    top: 0;
    z-index: 30;
  }

  .app-shell .app-mobile-nav {
    background: color-mix(in srgb, var(--app-surface) 96%, transparent);
    box-shadow: 0 -8px 30px var(--app-shadow);
    backdrop-filter: blur(20px);
  }

  .app-shell .app-more-menu {
    box-shadow: 0 15px 50px var(--app-shadow);
  }

  .app-shell .app-logout:disabled {
    opacity: .55;
    cursor: not-allowed;
  }

  .app-shell .app-logout-error {
    color: #ef5555;
    background: rgba(239,68,68,.09);
    border: 1px solid rgba(239,68,68,.18);
  }

  @keyframes appMenuEnter {
    from {
      opacity: 0;
      transform: translateY(-5px) scale(.98);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  @media (min-width: 1024px) {
    .app-shell .app-content {
      padding-left: var(--sidebar-width);
    }
  }

  @media (max-width: 1023px) {
    .app-shell .app-header {
      padding-left: 22px;
      padding-right: 22px;
    }
  }

  @media (max-width: 639px) {
    .app-shell .app-header {
      min-height: 65px;
      padding-left: 13px;
      padding-right: 13px;
    }

    .app-shell .app-header-title {
      margin-top: 3px;
      font-size: 16px;
    }

    .app-shell .app-header-eyebrow {
      gap: 6px;
      font-size: 8px;
    }

    .app-shell .app-header-description {
      display: none;
    }

    .app-shell .app-header-profile-button {
      min-height: 42px;
      gap: 6px;
      padding: 4px;
      border: 0;
      background: transparent;
    }

    .app-shell .app-header-profile-button:hover {
      background: var(--app-hover);
    }

    .app-shell .app-header-profile-name,
    .app-shell .app-header-profile-label,
    .app-shell .app-header-chevron,
    .app-shell .app-header-status {
      display: none;
    }

    .app-shell .app-user-menu {
      top: calc(100% + 9px);
      width: min(265px, calc(100vw - 24px));
    }

    .app-shell .app-main {
      padding: 15px 12px 100px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .app-shell *,
    .app-shell *::before,
    .app-shell *::after {
      scroll-behavior: auto !important;
      animation-duration: .01ms !important;
      transition-duration: .01ms !important;
    }
  }
`

function LoadingScreen() {
  return (
    <div
      className="flex min-h-screen items-center justify-center"
      style={{
        background: 'var(--app-bg, #090a0f)',
        color: 'var(--app-text, #fff)',
      }}
    >
      <div className="flex flex-col items-center gap-4">
        <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-red-500 border-t-transparent" />

        <p className="text-xs font-semibold tracking-[0.18em] text-gray-500">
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
    <div
      className={`app-avatar flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold shadow-lg shadow-red-950/20 ${sizeClass}`}
    >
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
  const location = useLocation()

  const [moreOpen, setMoreOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  const userName =
    user?.user_metadata?.display_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'Anime Fan'

  const currentPath = location.pathname

  const currentPage =
    navigation.find((item) =>
      item.path === '/'
        ? currentPath === '/'
        : currentPath.startsWith(item.path),
    )?.name || 'Anime Details'

  const pageDescription =
    pageDescriptions[currentPage] || pageDescriptions['Anime Details']

  const isMoreActive = moreNavigation.some((item) =>
    currentPath.startsWith(item.path),
  )

  async function handleLogout() {
    if (loggingOut) return

    setLoggingOut(true)
    setLogoutError('')
    setProfileOpen(false)
    setMoreOpen(false)

    try {
      const result = await signOut()

      if (result?.error) {
        throw result.error
      }
    } catch (err) {
      setLogoutError(
        err?.message || 'Unable to sign out. Please try again.',
      )
      setLoggingOut(false)
    }
  }

  function closeMoreMenu() {
    setMoreOpen(false)
  }

  function closeProfileMenu() {
    setProfileOpen(false)
  }

  return (
    <div className="app-shell relative min-h-screen overflow-x-hidden">
      <style>{themeStyles}</style>

      {/* BACKGROUND ACCENTS */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 15% 10%, rgba(229,9,20,0.055), transparent 35%), radial-gradient(ellipse at 90% 85%, rgba(150,0,20,0.035), transparent 35%)',
        }}
      />

      {/* DESKTOP SIDEBAR */}
      <aside className="app-sidebar fixed inset-y-0 left-0 z-40 hidden flex-col border-r shadow-2xl backdrop-blur-2xl lg:flex">
        {/* BRAND */}
        <div className="app-divider flex h-18 shrink-0 items-center border-b px-5">
          <NavLink
            to="/"
            className="flex items-center gap-3"
            onClick={() => {
              closeMoreMenu()
              closeProfileMenu()
            }}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e50914] text-white shadow-lg shadow-red-950/30">
              <Library size={19} strokeWidth={2.2} />
            </div>

            <div>
              <p className="app-brand-title text-[15px] font-extrabold tracking-tight">
                ANIME<span className="text-[#e50914]">TRACK</span>
              </p>

              <p className="app-subtle mt-0.5 text-[9px] font-semibold tracking-[0.2em]">
                YOUR ANIME WORLD
              </p>
            </div>
          </NavLink>
        </div>

        {/* DESKTOP NAVIGATION */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-6">
          <p className="app-subtle mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em]">
            Main Menu
          </p>

          {navigation.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                onClick={closeProfileMenu}
                className={({ isActive }) =>
                  `app-nav-link group relative flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition-all duration-200 ${
                    isActive ? 'active' : ''
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute bottom-2 left-0 top-2 w-0.75 rounded-r-full bg-[#e50914]" />
                    )}

                    <Icon
                      size={18}
                      strokeWidth={isActive ? 2.2 : 1.8}
                      className="app-nav-icon transition"
                    />

                    <span className="flex-1">{item.name}</span>

                    {isActive && (
                      <ChevronRight size={15} className="app-accent" />
                    )}
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>

        {/* SIDEBAR FOOTER */}
        <div className="app-divider shrink-0 border-t p-4">
          <div className="app-enthusiast-card mb-4 rounded-xl border p-3">
            <div className="mb-2 flex items-center gap-2">
              <Sparkles size={15} className="app-accent" />

              <span className="app-secondary text-[11px] font-semibold">
                Anime Enthusiast
              </span>
            </div>

            <p className="app-muted text-[10px] leading-relaxed">
              Keep track of your favourite anime and your watching journey.
            </p>
          </div>

          {/* SIDEBAR PROFILE */}
          <NavLink
            to="/settings"
            className="app-profile-card flex items-center gap-3 rounded-xl border p-3 transition"
          >
            <ProfileAvatar user={user} size="small" />

            <div className="min-w-0 flex-1">
              <p className="app-heading truncate text-xs font-semibold">
                {userName}
              </p>

              <p className="app-muted truncate text-[10px]">
                {user?.email}
              </p>
            </div>

            <ChevronRight size={15} className="app-muted shrink-0" />
          </NavLink>

          {logoutError && (
            <p className="app-logout-error mt-3 rounded-lg p-2 text-[11px]">
              {logoutError}
            </p>
          )}

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="app-logout mt-3 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium transition"
          >
            <LogOut size={16} />
            {loggingOut ? 'Signing out...' : 'Sign Out'}
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="app-content relative min-h-screen">
        {/* PROFESSIONAL TOP HEADER */}
        <header className="app-header">
          {/* PAGE INFORMATION */}
          <div className="min-w-0">
            <div className="app-header-eyebrow">
              <span className="app-header-dot" />
              <span>AnimeTrack</span>
              <ChevronRight size={11} />
              <span className="truncate">{currentPage}</span>
            </div>

            <h1 className="app-header-title truncate">
              {currentPage}
            </h1>

            <p className="app-header-description">
              {pageDescription}
            </p>
          </div>

          {/* HEADER ACTIONS */}
          <div className="flex shrink-0 items-center gap-3">
            <div className="app-header-status hidden md:flex">
              <span className="app-header-status-dot" />
              <span>Your workspace</span>
            </div>

            {/* PROFILE DROPDOWN */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((previous) => !previous)
                  setMoreOpen(false)
                }}
                className="app-header-profile-button"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                aria-label="Open account menu"
              >
                <ProfileAvatar user={user} size="normal" />

                <div className="hidden min-w-0 text-left sm:block">
                  <p className="app-header-profile-name">
                    {userName}
                  </p>

                  <p className="app-header-profile-label">
                    Personal account
                  </p>
                </div>

                <ChevronDown
                  size={15}
                  className="app-header-chevron hidden sm:block"
                />
              </button>

              {profileOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Close account menu"
                    className="fixed inset-0 z-40 cursor-default"
                    onClick={closeProfileMenu}
                  />

                  <div className="app-user-menu" role="menu">
                    {/* PROFILE SUMMARY */}
                    <div className="flex items-center gap-3 p-4">
                      <ProfileAvatar user={user} />

                      <div className="min-w-0 flex-1">
                        <p className="app-heading truncate text-xs font-bold">
                          {userName}
                        </p>

                        <p className="app-muted mt-1 truncate text-[10px]">
                          {user?.email}
                        </p>
                      </div>
                    </div>

                    <div className="app-divider border-t" />

                    <div className="p-2">
                      <NavLink
                        to="/settings"
                        onClick={closeProfileMenu}
                        className="app-user-menu-item"
                        role="menuitem"
                      >
                        <span className="app-user-menu-icon">
                          <UserRound size={15} />
                        </span>

                        <span className="flex-1">
                          My Profile
                          <span className="app-muted mt-0.5 block text-[10px] font-normal">
                            View and edit your account
                          </span>
                        </span>

                        <ArrowUpRight size={14} className="app-muted" />
                      </NavLink>

                      <NavLink
                        to="/settings"
                        onClick={closeProfileMenu}
                        className="app-user-menu-item"
                        role="menuitem"
                      >
                        <span className="app-user-menu-icon">
                          <SettingsIcon size={15} />
                        </span>

                        <span className="flex-1">
                          Settings
                          <span className="app-muted mt-0.5 block text-[10px] font-normal">
                            Preferences and appearance
                          </span>
                        </span>

                        <ChevronRight size={14} className="app-muted" />
                      </NavLink>
                    </div>

                    <div className="app-divider border-t" />

                    {logoutError && (
                      <p className="app-logout-error mx-3 mt-2 rounded-lg p-2 text-[10px]">
                        {logoutError}
                      </p>
                    )}

                    <div className="p-2">
                      <button
                        type="button"
                        onClick={handleLogout}
                        disabled={loggingOut}
                        className="app-user-menu-item danger"
                        role="menuitem"
                      >
                        <span className="app-user-menu-icon">
                          <LogOut size={15} />
                        </span>

                        {loggingOut ? 'Signing out...' : 'Sign Out'}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="app-main relative mx-auto min-h-[calc(100vh-64px)] w-full max-w-[1700px] p-3 pb-28 sm:p-5 sm:pb-8 md:p-7 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* MOBILE MORE MENU OVERLAY */}
      {moreOpen && (
        <>
          <button
            type="button"
            aria-label="Close more menu"
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] lg:hidden"
            onClick={closeMoreMenu}
          />

          <div className="app-more-menu fixed bottom-20 right-3 z-50 w-[min(280px,calc(100vw-24px))] overflow-hidden rounded-2xl border p-2 shadow-2xl backdrop-blur-2xl lg:hidden">
            <div className="flex items-center justify-between px-3 py-2">
              <span className="app-subtle text-[10px] font-bold uppercase tracking-widest">
                More Pages
              </span>

              <button
                type="button"
                onClick={closeMoreMenu}
                className="app-menu-button rounded-lg p-1.5"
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
                  onClick={() => {
                    closeMoreMenu()
                    closeProfileMenu()
                  }}
                  className={({ isActive }) =>
                    `app-menu-link flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                      isActive ? 'active' : ''
                    }`
                  }
                >
                  <Icon size={17} />
                  <span>{item.name}</span>
                </NavLink>
              )
            })}

            <div className="app-divider my-2 border-t" />

            {logoutError && (
              <p className="app-logout-error mx-2 mb-2 rounded-lg p-2 text-[11px]">
                {logoutError}
              </p>
            )}

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="app-logout flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm transition"
            >
              <LogOut size={17} />
              {loggingOut ? 'Signing out...' : 'Sign Out'}
            </button>
          </div>
        </>
      )}

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="app-mobile-nav fixed inset-x-0 bottom-0 z-40 border-t px-1 pt-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-2xl lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-around">
          {mobileNavigation.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                onClick={() => {
                  closeMoreMenu()
                  closeProfileMenu()
                }}
                className={({ isActive }) =>
                  `app-mobile-link relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-2 transition ${
                    isActive ? 'active' : ''
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      size={20}
                      strokeWidth={isActive ? 2.4 : 1.8}
                    />

                    <span className="max-w-full truncate text-[9px] font-semibold sm:text-[10px]">
                      {item.name === 'My Collection'
                        ? 'Collection'
                        : item.name === 'Explore Anime'
                          ? 'Explore'
                          : item.name}
                    </span>

                    {isActive && (
                      <span className="absolute bottom-0.75 h-0.5 w-5 rounded-full bg-[#e50914]" />
                    )}
                  </>
                )}
              </NavLink>
            )
          })}

          {/* MORE BUTTON */}
          <button
            type="button"
            onClick={() => {
              setMoreOpen((previous) => !previous)
              setProfileOpen(false)
            }}
            aria-expanded={moreOpen}
            aria-label="More navigation options"
            className={`app-mobile-link relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-2 transition ${
              moreOpen || isMoreActive ? 'active' : ''
            }`}
          >
            <MoreHorizontal size={21} />

            <span className="text-[9px] font-semibold sm:text-[10px]">
              More
            </span>

            {(moreOpen || isMoreActive) && (
              <span className="absolute bottom-0.75 h-0.5 w-5 rounded-full bg-[#e50914]" />
            )}
          </button>
        </div>
      </nav>
    </div>
  )
}

function App() {
  useEffect(() => {
    const savedTheme =
      localStorage.getItem('anime-tracker-theme') || 'dark'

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

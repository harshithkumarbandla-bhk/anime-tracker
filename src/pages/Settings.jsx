
import { useEffect, useRef, useState } from 'react'
import {
  User,
  Lock,
  Palette,
  LogOut,
  Camera,
  Mail,
  Eye,
  EyeOff,
  Check,
  X,
  Loader2,
  ShieldCheck,
  ChevronRight,
  Sun,
  Moon,
  Monitor,
  AlertCircle,
  Save,
  KeyRound,
  ImagePlus,
  AtSign,
  Settings as SettingsIcon,
  CircleUserRound,
} from 'lucide-react'
import { supabase } from '../supabase'
import { useAuth } from '../context/useAuth'

const THEMES = [
  {
    id: 'dark',
    name: 'Dark',
    description: 'A comfortable dark appearance',
    icon: Moon,
    preview: ['#101014', '#1c1c24', '#ef4444'],
  },
  {
    id: 'light',
    name: 'Light',
    description: 'A clean and bright appearance',
    icon: Sun,
    preview: ['#f5f5f7', '#ffffff', '#e5484d'],
  },
  {
    id: 'red',
    name: 'Red',
    description: 'A bold red-inspired appearance',
    icon: Palette,
    preview: ['#190d10', '#291318', '#ef4444'],
  },
]

const SETTINGS_STYLES = `
.settings-page {
  --s-bg: #101014;
  --s-panel: #191920;
  --s-panel-2: #202029;
  --s-input: #121218;
  --s-text: #f4f4f5;
  --s-muted: #9696a3;
  --s-border: rgba(255,255,255,.09);
  --s-accent: #ef4444;
  --s-accent-soft: rgba(239,68,68,.12);
  --s-shadow: 0 12px 40px rgba(0,0,0,.12);
  color: var(--s-text);
  min-height: 100vh;
  background: transparent;
}

html[data-theme="light"] .settings-page {
  --s-bg: #f5f5f7;
  --s-panel: #ffffff;
  --s-panel-2: #f7f7f9;
  --s-input: #f5f5f7;
  --s-text: #202027;
  --s-muted: #777782;
  --s-border: rgba(0,0,0,.09);
  --s-accent: #e5484d;
  --s-accent-soft: rgba(229,72,77,.09);
  --s-shadow: 0 10px 35px rgba(0,0,0,.045);
}

html[data-theme="red"] .settings-page {
  --s-bg: #190d10;
  --s-panel: #251116;
  --s-panel-2: #30171e;
  --s-input: #1d0e13;
  --s-text: #fff1f2;
  --s-muted: #c09ba2;
  --s-border: rgba(255,170,180,.12);
  --s-accent: #fb5364;
  --s-accent-soft: rgba(251,83,100,.14);
  --s-shadow: 0 12px 40px rgba(0,0,0,.18);
}

.settings-page * {
  box-sizing: border-box;
}

.settings-page .settings-panel {
  background: var(--s-panel);
  border: 1px solid var(--s-border);
  border-radius: 20px;
  box-shadow: var(--s-shadow);
}

.settings-page .settings-subpanel {
  background: var(--s-panel-2);
  border: 1px solid var(--s-border);
  border-radius: 15px;
}

.settings-page .settings-muted {
  color: var(--s-muted);
}

.settings-page .settings-input {
  width: 100%;
  min-width: 0;
  border: 1px solid var(--s-border);
  background: var(--s-input);
  color: var(--s-text);
  border-radius: 12px;
  padding: 12px 14px;
  outline: none;
  transition: border-color .2s, box-shadow .2s;
}

/* Dedicated left spacing for inputs with leading icons */
.settings-page .settings-input.settings-input-icon {
  padding-left: 46px;
}

.settings-page .settings-input:focus {
  border-color: var(--s-accent);
  box-shadow: 0 0 0 3px var(--s-accent-soft);
}

.settings-page .settings-input::placeholder {
  color: var(--s-muted);
  opacity: .8;
}

.settings-page .settings-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-radius: 11px;
  padding: 10px 15px;
  font-size: 13px;
  font-weight: 700;
  transition: .2s ease;
  cursor: pointer;
}

.settings-page .settings-btn:disabled {
  opacity: .55;
  cursor: not-allowed;
}

.settings-page .settings-primary {
  background: var(--s-accent);
  color: #fff !important;
  border: 1px solid var(--s-accent);
}

.settings-page .settings-primary:hover:not(:disabled) {
  filter: brightness(1.08);
  transform: translateY(-1px);
}

.settings-page .settings-secondary {
  background: var(--s-panel-2);
  color: var(--s-text) !important;
  border: 1px solid var(--s-border);
}

.settings-page .settings-secondary:hover:not(:disabled) {
  border-color: var(--s-accent);
  background: var(--s-accent-soft);
}

.settings-page .settings-danger {
  background: rgba(239,68,68,.10);
  color: #ef5555 !important;
  border: 1px solid rgba(239,68,68,.18);
}

.settings-page .settings-nav-item {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 12px;
  padding: 13px 14px;
  border-radius: 12px;
  color: var(--s-muted);
  text-align: left;
  font-size: 13px;
  font-weight: 650;
  transition: .2s ease;
}

.settings-page .settings-nav-item:hover {
  background: var(--s-panel-2);
  color: var(--s-text);
}

.settings-page .settings-nav-item.active {
  background: var(--s-accent-soft);
  color: var(--s-accent);
}

.settings-page .settings-nav-item.active svg {
  color: var(--s-accent);
}

.settings-page .settings-theme-card {
  border: 1px solid var(--s-border);
  background: var(--s-panel-2);
  border-radius: 15px;
  padding: 13px;
  cursor: pointer;
  text-align: left;
  transition: .2s ease;
}

.settings-page .settings-theme-card:hover {
  border-color: var(--s-accent);
  transform: translateY(-2px);
}

.settings-page .settings-theme-card.selected {
  border: 2px solid var(--s-accent);
  background: var(--s-accent-soft);
  padding: 12px;
}

.settings-page .settings-avatar {
  width: 92px;
  height: 92px;
  border-radius: 50%;
  object-fit: cover;
  background: var(--s-panel-2);
  border: 3px solid var(--s-panel);
  box-shadow: 0 0 0 2px var(--s-accent);
}

.settings-page .settings-section-title {
  color: var(--s-text);
  font-size: 17px;
  font-weight: 800;
  letter-spacing: -.35px;
}

.settings-page .settings-label {
  display: block;
  color: var(--s-text);
  font-size: 12px;
  font-weight: 700;
  margin-bottom: 8px;
}

.settings-page .settings-divider {
  border-color: var(--s-border);
}

.settings-page .settings-message {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 12px 14px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 600;
}

.settings-page .settings-success {
  color: #16a36a;
  background: rgba(22,163,106,.10);
  border: 1px solid rgba(22,163,106,.18);
}

.settings-page .settings-error {
  color: #ef5555;
  background: rgba(239,68,68,.10);
  border: 1px solid rgba(239,68,68,.18);
}

.settings-page .settings-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  background: rgba(0,0,0,.65);
  backdrop-filter: blur(8px);
}

.settings-page .settings-modal {
  width: 100%;
  max-width: 440px;
  max-height: 90vh;
  overflow-y: auto;
  background: var(--s-panel);
  border: 1px solid var(--s-border);
  border-radius: 22px;
  padding: 24px;
  box-shadow: 0 25px 80px rgba(0,0,0,.35);
}

.settings-page .settings-mobile-nav {
  display: none;
}

@media (max-width: 767px) {
  .settings-page .settings-desktop-nav {
    display: none;
  }

  .settings-page .settings-mobile-nav {
    display: flex;
    gap: 7px;
    overflow-x: auto;
    padding-bottom: 5px;
    scrollbar-width: none;
  }

  .settings-page .settings-mobile-nav::-webkit-scrollbar {
    display: none;
  }

  .settings-page .settings-mobile-nav .settings-nav-item {
    width: auto;
    flex: 0 0 auto;
    white-space: nowrap;
    padding: 10px 12px;
  }

  .settings-page .settings-mobile-nav .settings-nav-item span {
    display: inline;
  }

  .settings-page .settings-panel {
    border-radius: 17px;
  }

  .settings-page .settings-avatar {
    width: 78px;
    height: 78px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .settings-page *,
  .settings-page *::before,
  .settings-page *::after {
    transition-duration: .01ms !important;
    animation-duration: .01ms !important;
  }
}
`

function getInitialProfile(user) {
  return {
    displayName:
      user?.user_metadata?.display_name ||
      user?.user_metadata?.full_name ||
      user?.user_metadata?.name ||
      '',
    email: user?.email || '',
    avatarUrl:
      user?.user_metadata?.avatar_url ||
      user?.user_metadata?.picture ||
      '',
  }
}

function SettingsMessage({ message, error }) {
  if (!message && !error) return null

  return (
    <div
      className={`settings-message ${
        error ? 'settings-error' : 'settings-success'
      }`}
      role="status"
    >
      {error ? (
        <AlertCircle size={17} className="shrink-0 mt-0.5" />
      ) : (
        <Check size={17} className="shrink-0 mt-0.5" />
      )}
      <span>{error || message}</span>
    </div>
  )
}

function SettingsSectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="flex items-start gap-3 mb-6">
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
        style={{
          background: 'var(--s-accent-soft)',
          color: 'var(--s-accent)',
        }}
      >
        <Icon size={19} />
      </div>
      <div className="min-w-0">
        <h2 className="settings-section-title">{title}</h2>
        <p className="settings-muted text-sm mt-1">{description}</p>
      </div>
    </div>
  )
}

function SettingsNavButton({ item, active, onClick }) {
  const Icon = item.icon

  return (
    <button
      type="button"
      onClick={onClick}
      className={`settings-nav-item ${active ? 'active' : ''}`}
    >
      <Icon size={18} />
      <span>{item.label}</span>
      {active && <ChevronRight size={15} className="ml-auto" />}
    </button>
  )
}

export default function Settings() {
  const { user, signOut } = useAuth()

  const initialProfile = getInitialProfile(user)

  const [displayName, setDisplayName] = useState(
    initialProfile.displayName,
  )
  const [email, setEmail] = useState(initialProfile.email)
  const [avatarUrl, setAvatarUrl] = useState(initialProfile.avatarUrl)

  const [theme, setTheme] = useState(
    () => localStorage.getItem('anime-tracker-theme') || 'dark',
  )

  const [activeSection, setActiveSection] = useState('profile')

  const [savingProfile, setSavingProfile] = useState(false)
  const [savingAvatar, setSavingAvatar] = useState(false)
  const [savingEmail, setSavingEmail] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [passwordModal, setPasswordModal] = useState(false)

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const fileInputRef = useRef(null)

  const navigation = [
    { id: 'profile', label: 'Edit profile', icon: User },
    { id: 'email', label: 'Email address', icon: Mail },
    { id: 'security', label: 'Password & security', icon: ShieldCheck },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'account', label: 'Account', icon: SettingsIcon },
  ]

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('anime-tracker-theme', theme)
  }, [theme])

  function clearNotifications() {
    setMessage('')
    setError('')
  }

  function changeTheme(nextTheme) {
    clearNotifications()
    setTheme(nextTheme)
  }

  async function updateProfile(event) {
    event.preventDefault()
    clearNotifications()

    if (!user) {
      setError('Please sign in again to update your profile.')
      return
    }

    const trimmedName = displayName.trim()

    if (!trimmedName) {
      setError('Please enter your display name.')
      return
    }

    setSavingProfile(true)

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          display_name: trimmedName,
          full_name: trimmedName,
        },
      })

      if (updateError) throw updateError

      setDisplayName(trimmedName)
      setMessage('Your profile has been updated successfully.')
    } catch (err) {
      setError(err.message || 'Unable to update your profile.')
    } finally {
      setSavingProfile(false)
    }
  }

  async function uploadAvatar(event) {
    const file = event.target.files?.[0]

    if (!file || !user) return

    clearNotifications()

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.')
      event.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Your image must be smaller than 5 MB.')
      event.target.value = ''
      return
    }

    setSavingAvatar(true)

    try {
      const extension = file.name.split('.').pop() || 'jpg'
      const filePath = `${user.id}/avatar-${Date.now()}.${extension}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true,
          contentType: file.type,
        })

      if (uploadError) throw uploadError

      const { data: publicData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)

      const publicUrl = publicData?.publicUrl

      if (!publicUrl) {
        throw new Error('Could not retrieve the uploaded image URL.')
      }

      const avatarWithCache = `${publicUrl}?t=${Date.now()}`

      const { error: profileError } = await supabase.auth.updateUser({
        data: {
          avatar_url: avatarWithCache,
          picture: avatarWithCache,
        },
      })

      if (profileError) throw profileError

      setAvatarUrl(avatarWithCache)
      setMessage('Your profile photo has been updated.')
    } catch (err) {
      setError(
        err.message ||
          'Unable to upload your profile photo. Please try again.',
      )
    } finally {
      setSavingAvatar(false)
      event.target.value = ''
    }
  }

  async function updateEmail(event) {
    event.preventDefault()
    clearNotifications()

    if (!user) {
      setError('Please sign in again to update your email.')
      return
    }

    const trimmedEmail = email.trim()

    if (!trimmedEmail) {
      setError('Please enter an email address.')
      return
    }

    if (trimmedEmail.toLowerCase() === user.email?.toLowerCase()) {
      setError('This is already your current email address.')
      return
    }

    setSavingEmail(true)

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        email: trimmedEmail,
      })

      if (updateError) throw updateError

      setMessage(
        'A confirmation link has been sent to your new email address.',
      )
    } catch (err) {
      setError(err.message || 'Unable to update your email address.')
    } finally {
      setSavingEmail(false)
    }
  }

  async function updatePassword(event) {
    event.preventDefault()
    clearNotifications()

    if (newPassword.length < 6) {
      setError('Your password must contain at least 6 characters.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('Your passwords do not match.')
      return
    }

    setSavingPassword(true)

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      })

      if (updateError) throw updateError

      setPasswordModal(false)
      setNewPassword('')
      setConfirmPassword('')
      setMessage('Your password has been updated successfully.')
    } catch (err) {
      setError(err.message || 'Unable to update your password.')
    } finally {
      setSavingPassword(false)
    }
  }

  async function handleLogout() {
    clearNotifications()
    setLoggingOut(true)

    try {
      await signOut()
    } catch (err) {
      setError(err.message || 'Unable to sign out.')
      setLoggingOut(false)
    }
  }

  const passwordStrength =
    newPassword.length === 0
      ? 0
      : newPassword.length < 6
        ? 1
        : newPassword.length < 10
          ? 2
          : 3

  const activeItem = navigation.find(
    (item) => item.id === activeSection,
  )

  return (
    <div className="settings-page pb-12">
      <style>{SETTINGS_STYLES}</style>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        <div className="mb-7">
          <div className="flex items-center gap-3 mb-2">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{
                background: 'var(--s-accent-soft)',
                color: 'var(--s-accent)',
              }}
            >
              <SettingsIcon size={21} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                Settings
              </h1>
              <p className="settings-muted text-sm mt-0.5">
                Manage your account and personalize your experience.
              </p>
            </div>
          </div>
        </div>

        {/* Profile overview */}
        <div className="settings-panel p-5 sm:p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="relative w-fit mx-auto sm:mx-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Profile"
                  className="settings-avatar"
                />
              ) : (
                <div className="settings-avatar flex items-center justify-center">
                  <CircleUserRound
                    size={42}
                    className="settings-muted"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={savingAvatar}
                aria-label="Change profile photo"
                className="absolute bottom-0 right-0 w-9 h-9 rounded-full flex items-center justify-center border-2"
                style={{
                  background: 'var(--s-accent)',
                  color: '#fff',
                  borderColor: 'var(--s-panel)',
                }}
              >
                {savingAvatar ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Camera size={16} />
                )}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={uploadAvatar}
                className="hidden"
              />
            </div>

            <div className="flex-1 min-w-0 text-center sm:text-left">
              <h2 className="text-xl font-extrabold truncate">
                {displayName || 'Anime Tracker User'}
              </h2>
              <p className="settings-muted text-sm mt-1 break-all">
                {user?.email || email}
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
                  style={{
                    background: 'var(--s-accent-soft)',
                    color: 'var(--s-accent)',
                  }}
                >
                  <ShieldCheck size={13} />
                  Account settings
                </span>
                <span className="settings-muted text-xs">
                  Profile management
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={savingAvatar}
              className="settings-btn settings-secondary self-center"
            >
              <ImagePlus size={15} />
              Change photo
            </button>
          </div>
        </div>

        <SettingsMessage message={message} error={error} />

        {(message || error) && <div className="h-5" />}

        {/* Mobile navigation */}
        <div className="settings-mobile-nav mb-5">
          {navigation.map((item) => (
            <SettingsNavButton
              key={item.id}
              item={item}
              active={activeSection === item.id}
              onClick={() => {
                clearNotifications()
                setActiveSection(item.id)
              }}
            />
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[230px_minmax(0,1fr)] gap-5">
          {/* Desktop navigation */}
          <aside className="settings-panel settings-desktop-nav p-3 h-fit">
            <p className="settings-muted text-[10px] font-extrabold uppercase tracking-[1.5px] px-3 py-3">
              Account center
            </p>

            <div className="space-y-1">
              {navigation.map((item) => (
                <SettingsNavButton
                  key={item.id}
                  item={item}
                  active={activeSection === item.id}
                  onClick={() => {
                    clearNotifications()
                    setActiveSection(item.id)
                  }}
                />
              ))}
            </div>

            <div className="settings-divider border-t my-4" />

            <div className="px-3 pb-2">
              <p className="settings-muted text-xs leading-relaxed">
                Keep your account secure and customize your Anime Tracker
                experience.
              </p>
            </div>
          </aside>

          {/* Main settings content */}
          <main className="min-w-0">
            {/* PROFILE */}
            {activeSection === 'profile' && (
              <section className="settings-panel p-5 sm:p-7">
                <SettingsSectionHeading
                  icon={User}
                  title="Edit profile"
                  description="Update your personal information and profile photo."
                />

                <form onSubmit={updateProfile} className="space-y-5">
                  <div>
                    <label className="settings-label">
                      Display name
                    </label>
                    <div className="relative">
                      <User
                        size={17}
                        className="settings-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      />
                      <input
                        type="text"
                        value={displayName}
                        onChange={(event) =>
                          setDisplayName(event.target.value)
                        }
                        placeholder="Enter your display name"
                        maxLength={40}
                        className="settings-input settings-input-icon"
                      />
                    </div>
                    <p className="settings-muted text-xs mt-2">
                      This name will be displayed on your profile.
                    </p>
                  </div>

                  <div>
                    <label className="settings-label">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail
                        size={17}
                        className="settings-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      />
                      <input
                        type="email"
                        value={user?.email || email}
                        readOnly
                        className="settings-input settings-input-icon opacity-70 cursor-not-allowed"
                      />
                    </div>
                    <p className="settings-muted text-xs mt-2">
                      Change your email from the Email address section.
                    </p>
                  </div>

                  <div className="settings-divider border-t" />

                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <p className="settings-muted text-xs">
                      Your changes will be saved to your account.
                    </p>
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="settings-btn settings-primary"
                    >
                      {savingProfile ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Save size={16} />
                      )}
                      {savingProfile ? 'Saving...' : 'Save changes'}
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* EMAIL */}
            {activeSection === 'email' && (
              <section className="settings-panel p-5 sm:p-7">
                <SettingsSectionHeading
                  icon={Mail}
                  title="Email address"
                  description="Manage the email address connected to your account."
                />

                <div className="settings-subpanel p-4 mb-6 flex items-start gap-3">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      background: 'var(--s-accent-soft)',
                      color: 'var(--s-accent)',
                    }}
                  >
                    <ShieldCheck size={18} />
                  </div>
                  <div>
                    <p className="font-bold text-sm">
                      Keep your email up to date
                    </p>
                    <p className="settings-muted text-xs mt-1 leading-relaxed">
                      Your email is used for account access and important
                      account notifications. A confirmation may be
                      required when changing it.
                    </p>
                  </div>
                </div>

                <form onSubmit={updateEmail} className="space-y-5">
                  <div>
                    <label className="settings-label">
                      Current email
                    </label>
                    <input
                      type="email"
                      value={user?.email || ''}
                      readOnly
                      className="settings-input opacity-70 cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="settings-label">
                      New email address
                    </label>
                    <div className="relative">
                      <AtSign
                        size={17}
                        className="settings-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      />
                      <input
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="Enter your new email"
                        required
                        className="settings-input settings-input-icon"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingEmail}
                      className="settings-btn settings-primary"
                    >
                      {savingEmail ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Mail size={16} />
                      )}
                      {savingEmail ? 'Updating...' : 'Update email'}
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* SECURITY */}
            {activeSection === 'security' && (
              <section className="settings-panel p-5 sm:p-7">
                <SettingsSectionHeading
                  icon={ShieldCheck}
                  title="Password & security"
                  description="Protect your account and keep your information safe."
                />

                <div className="settings-subpanel p-4 sm:p-5 mb-5">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center"
                      style={{
                        background: 'var(--s-accent-soft)',
                        color: 'var(--s-accent)',
                      }}
                    >
                      <KeyRound size={21} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm">
                        Account password
                      </p>
                      <p className="settings-muted text-xs mt-1">
                        Change your password regularly to protect your
                        account.
                      </p>
                    </div>
                    <span
                      className="text-xs font-bold rounded-full px-2.5 py-1"
                      style={{
                        background: 'rgba(22,163,106,.10)',
                        color: '#16a36a',
                      }}
                    >
                      Protected
                    </span>
                  </div>

                  <div className="settings-divider border-t my-5" />

                  <button
                    type="button"
                    onClick={() => {
                      clearNotifications()
                      setPasswordModal(true)
                    }}
                    className="settings-btn settings-primary w-full sm:w-auto"
                  >
                    <Lock size={16} />
                    Change password
                  </button>
                </div>

                <div className="settings-subpanel p-4">
                  <div className="flex items-start gap-3">
                    <ShieldCheck
                      size={19}
                      className="shrink-0 mt-0.5"
                      style={{ color: 'var(--s-accent)' }}
                    />
                    <div>
                      <p className="font-bold text-sm">
                        Security tips
                      </p>
                      <ul className="settings-muted text-xs mt-2 space-y-2 leading-relaxed">
                        <li>• Use a password that is difficult to guess.</li>
                        <li>• Avoid reusing passwords from other websites.</li>
                        <li>• Never share your password with anyone.</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* APPEARANCE */}
            {activeSection === 'appearance' && (
              <section className="settings-panel p-5 sm:p-7">
                <SettingsSectionHeading
                  icon={Palette}
                  title="Appearance"
                  description="Choose the look and feel of your Anime Tracker."
                />

                <div className="mb-5">
                  <h3 className="font-bold text-sm mb-1">
                    Choose a theme
                  </h3>
                  <p className="settings-muted text-xs">
                    Your theme preference is saved automatically.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {THEMES.map((item) => {
                    const Icon = item.icon
                    const selected = theme === item.id

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => changeTheme(item.id)}
                        className={`settings-theme-card ${
                          selected ? 'selected' : ''
                        }`}
                      >
                        <div
                          className="h-24 rounded-xl overflow-hidden p-2 mb-3"
                          style={{
                            background: item.preview[0],
                            border: '1px solid rgba(128,128,128,.2)',
                          }}
                        >
                          <div
                            className="h-full rounded-lg p-2 flex gap-2"
                            style={{ background: item.preview[1] }}
                          >
                            <div
                              className="w-5 rounded-md opacity-80"
                              style={{
                                background: item.preview[2],
                              }}
                            />
                            <div className="flex-1 flex flex-col gap-2">
                              <div
                                className="h-2 w-3/4 rounded-full"
                                style={{
                                  background: 'rgba(128,128,128,.45)',
                                }}
                              />
                              <div
                                className="h-2 w-1/2 rounded-full"
                                style={{
                                  background: 'rgba(128,128,128,.25)',
                                }}
                              />
                              <div
                                className="flex-1 rounded-md mt-1"
                                style={{
                                  background: 'rgba(128,128,128,.16)',
                                }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Icon
                              size={16}
                              style={{
                                color: selected
                                  ? 'var(--s-accent)'
                                  : 'var(--s-muted)',
                              }}
                            />
                            <span className="font-bold text-sm">
                              {item.name}
                            </span>
                          </div>
                          {selected && (
                            <Check
                              size={17}
                              style={{ color: 'var(--s-accent)' }}
                            />
                          )}
                        </div>

                        <p className="settings-muted text-xs mt-1 text-left">
                          {item.description}
                        </p>
                      </button>
                    )
                  })}
                </div>

                <div className="settings-subpanel p-4 mt-5 flex items-center gap-3">
                  <Monitor
                    size={19}
                    style={{ color: 'var(--s-accent)' }}
                  />
                  <div>
                    <p className="font-bold text-sm">
                      Theme preference
                    </p>
                    <p className="settings-muted text-xs mt-1">
                      Currently using the {theme} theme.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* ACCOUNT */}
            {activeSection === 'account' && (
              <section className="settings-panel p-5 sm:p-7">
                <SettingsSectionHeading
                  icon={SettingsIcon}
                  title="Account"
                  description="Manage your Anime Tracker account."
                />

                <div className="settings-subpanel p-4 sm:p-5 mb-5">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center"
                      style={{
                        background: 'var(--s-accent-soft)',
                        color: 'var(--s-accent)',
                      }}
                    >
                      <User size={21} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm">
                        Signed in account
                      </p>
                      <p className="settings-muted text-xs mt-1 break-all">
                        {user?.email || 'No email available'}
                      </p>
                    </div>
                  </div>
                </div>

                <div
                  className="rounded-xl p-4 sm:p-5"
                  style={{
                    background: 'rgba(239,68,68,.055)',
                    border: '1px solid rgba(239,68,68,.17)',
                  }}
                >
                  <div className="flex items-start gap-3 mb-4">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        background: 'rgba(239,68,68,.12)',
                        color: '#ef5555',
                      }}
                    >
                      <LogOut size={19} />
                    </div>
                    <div>
                      <p className="font-bold text-sm">
                        Sign out
                      </p>
                      <p className="settings-muted text-xs mt-1 leading-relaxed">
                        Sign out of your account on this device. You can
                        sign back in whenever you want.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="settings-btn settings-danger w-full sm:w-auto"
                  >
                    {loggingOut ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <LogOut size={16} />
                    )}
                    {loggingOut ? 'Signing out...' : 'Sign out'}
                  </button>
                </div>
              </section>
            )}

            <div className="flex items-center justify-between gap-3 px-1 mt-4">
              <p className="settings-muted text-xs">
                {activeItem?.label || 'Settings'}
              </p>
              <p className="settings-muted text-xs">
                Anime Tracker
              </p>
            </div>
          </main>
        </div>
      </div>

      {/* CHANGE PASSWORD MODAL */}
      {passwordModal && (
        <div
          className="settings-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setPasswordModal(false)
              setNewPassword('')
              setConfirmPassword('')
              clearNotifications()
            }
          }}
        >
          <div
            className="settings-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="password-modal-title"
          >
            <div className="flex items-start justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center"
                  style={{
                    background: 'var(--s-accent-soft)',
                    color: 'var(--s-accent)',
                  }}
                >
                  <Lock size={20} />
                </div>
                <div>
                  <h2
                    id="password-modal-title"
                    className="font-extrabold text-lg"
                  >
                    Change password
                  </h2>
                  <p className="settings-muted text-xs mt-1">
                    Create a new secure password.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setPasswordModal(false)
                  setNewPassword('')
                  setConfirmPassword('')
                  clearNotifications()
                }}
                className="settings-btn settings-secondary !p-2!"
                aria-label="Close password dialog"
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={updatePassword} className="space-y-4">
              <div>
                <label className="settings-label">
                  New password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(event) =>
                      setNewPassword(event.target.value)
                    }
                    placeholder="Enter new password"
                    required
                    minLength={6}
                    className="settings-input pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 settings-muted"
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>

                <div className="flex gap-1.5 mt-3">
                  {[1, 2, 3].map((level) => (
                    <div
                      key={level}
                      className="h-1.5 flex-1 rounded-full"
                      style={{
                        background:
                          passwordStrength >= level
                            ? level === 1
                              ? '#ef5555'
                              : level === 2
                                ? '#e5a23b'
                                : '#16a36a'
                            : 'var(--s-border)',
                      }}
                    />
                  ))}
                </div>

                <p className="settings-muted text-xs mt-2">
                  {passwordStrength === 0
                    ? 'Password strength'
                    : passwordStrength === 1
                      ? 'Too short'
                      : passwordStrength === 2
                        ? 'Moderate password'
                        : 'Good password'}
                </p>
              </div>

              <div>
                <label className="settings-label">
                  Confirm new password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    placeholder="Confirm your new password"
                    required
                    className="settings-input pr-12"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword((value) => !value)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 settings-muted"
                    aria-label={
                      showConfirmPassword
                        ? 'Hide confirmation'
                        : 'Show confirmation'
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

              {newPassword &&
                confirmPassword &&
                newPassword !== confirmPassword && (
                  <p className="text-xs font-semibold text-red-500">
                    Passwords do not match.
                  </p>
                )}

              <div className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setPasswordModal(false)
                    setNewPassword('')
                    setConfirmPassword('')
                  }}
                  className="settings-btn settings-secondary flex-1"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    savingPassword ||
                    newPassword.length < 6 ||
                    newPassword !== confirmPassword
                  }
                  className="settings-btn settings-primary flex-1"
                >
                  {savingPassword ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Check size={16} />
                  )}
                  {savingPassword ? 'Updating...' : 'Update password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

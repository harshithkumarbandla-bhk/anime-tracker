
import { useEffect, useRef, useState } from 'react'
import {
  User,
  Shield,
  Palette,
  Mail,
  Lock,
  LogOut,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Settings,
  Eye,
  EyeOff,
  KeyRound,
  ChevronRight,
  Sparkles,
  AtSign,
  ShieldCheck,
  Check,
  X,
  ArrowRight,
  Moon,
  Sun,
  Upload,
  CircleUserRound,
} from 'lucide-react'

import { supabase } from '../supabase'
import { useAuth } from '../context/useAuth'

const THEMES = [
  {
    id: 'dark',
    name: 'Dark Cinematic',
    description: 'The classic dark Anime Tracker experience.',
    icon: Moon,
    preview: 'bg-[#090b12]',
    accent: 'bg-red-600',
  },
  {
    id: 'light',
    name: 'Light',
    description: 'A clean and bright interface.',
    icon: Sun,
    preview: 'bg-gray-100',
    accent: 'bg-red-600',
  },
  {
    id: 'red',
    name: 'Red Cinematic',
    description: 'A deeper, dramatic red-and-black look.',
    icon: Sparkles,
    preview: 'bg-[#17070b]',
    accent: 'bg-red-500',
  },
]

function SettingsPage() {
  const { user, signOut } = useAuth()
  const fileInputRef = useRef(null)

  const [displayName, setDisplayName] = useState(
    user?.user_metadata?.display_name ||
      user?.user_metadata?.full_name ||
      user?.user_metadata?.name ||
      '',
  )

  const [email, setEmail] = useState(user?.email || '')

  const [avatarUrl, setAvatarUrl] = useState(
    user?.user_metadata?.avatar_url ||
      user?.user_metadata?.picture ||
      '',
  )

  const [savingAvatar, setSavingAvatar] = useState(false)

  const [theme, setTheme] = useState(
    () => localStorage.getItem('anime-tracker-theme') || 'dark',
  )

  const [passwordModalOpen, setPasswordModalOpen] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [savingProfile, setSavingProfile] = useState(false)
  const [savingEmail, setSavingEmail] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [activeSection, setActiveSection] = useState('profile')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('anime-tracker-theme', theme)
  }, [theme])

  function clearMessages() {
    setMessage('')
    setError('')
  }

  function notifySuccess(text) {
    setError('')
    setMessage(text)
  }

  function notifyError(text) {
    setMessage('')
    setError(text)
  }

  async function updateProfile(e) {
    e.preventDefault()
    clearMessages()

    if (!displayName.trim()) {
      notifyError('Display name cannot be empty.')
      return
    }

    setSavingProfile(true)

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        data: { display_name: displayName.trim() },
      })

      if (updateError) {
        notifyError(updateError.message)
      } else {
        notifySuccess('Your profile has been updated successfully.')
      }
    } catch {
      notifyError('Something went wrong while updating your profile.')
    } finally {
      setSavingProfile(false)
    }
  }

  async function updateEmail(e) {
    e.preventDefault()
    clearMessages()

    const trimmedEmail = email.trim()

    if (!trimmedEmail) {
      notifyError('Please enter a valid email address.')
      return
    }

    if (trimmedEmail.toLowerCase() === user?.email?.toLowerCase()) {
      notifyError('This is already your current email address.')
      return
    }

    setSavingEmail(true)

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        email: trimmedEmail,
      })

      if (updateError) {
        notifyError(updateError.message)
      } else {
        notifySuccess(
          'Email change requested. Check your inbox for confirmation.',
        )
      }
    } catch {
      notifyError('Something went wrong while updating your email.')
    } finally {
      setSavingEmail(false)
    }
  }

  async function handleAvatarUpload(event) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    clearMessages()

    if (!file.type.startsWith('image/')) {
      notifyError('Please select an image file.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      notifyError('Your image must be smaller than 5 MB.')
      return
    }

    if (!user?.id) {
      notifyError('Please sign in again before uploading a photo.')
      return
    }

    setSavingAvatar(true)

    try {
      const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
      const filePath = `${user.id}/avatar-${Date.now()}.${extension}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type,
        })

      if (uploadError) {
        notifyError(uploadError.message)
        return
      }

      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)

      const publicUrl = data?.publicUrl

      if (!publicUrl) {
        notifyError('Could not create a public URL for your photo.')
        return
      }

      const { error: updateError } = await supabase.auth.updateUser({
        data: { avatar_url: publicUrl },
      })

      if (updateError) {
        notifyError(updateError.message)
        return
      }

      setAvatarUrl(publicUrl)
      notifySuccess('Your profile photo has been uploaded successfully.')
    } catch {
      notifyError('Something went wrong while uploading your photo.')
    } finally {
      setSavingAvatar(false)
    }
  }

  function changeTheme(nextTheme) {
    setTheme(nextTheme)
    notifySuccess(
      `${THEMES.find((item) => item.id === nextTheme)?.name} theme selected.`,
    )
  }

  async function updatePassword(e) {
    e.preventDefault()
    clearMessages()

    if (newPassword.length < 6) {
      notifyError('Password must contain at least 6 characters.')
      return
    }

    if (newPassword !== confirmPassword) {
      notifyError('Your passwords do not match.')
      return
    }

    setSavingPassword(true)

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      })

      if (updateError) {
        notifyError(updateError.message)
      } else {
        setPasswordModalOpen(false)
        setNewPassword('')
        setConfirmPassword('')
        notifySuccess('Your password has been changed successfully.')
      }
    } catch {
      notifyError('Something went wrong while changing your password.')
    } finally {
      setSavingPassword(false)
    }
  }

  async function handleLogout() {
    clearMessages()
    setLoggingOut(true)

    try {
      const { error: logoutError } = await signOut()

      if (logoutError) {
        notifyError(logoutError.message)
        setLoggingOut(false)
      }
    } catch {
      notifyError('Unable to sign out. Please try again.')
      setLoggingOut(false)
    }
  }

  function navigateToSection(id) {
    setActiveSection(id)

    document.getElementById(id)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  const currentName =
    displayName.trim() ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    'Anime Tracker User'

  const initials = currentName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')

  const passwordScore = [
    newPassword.length >= 8,
    /[A-Z]/.test(newPassword),
    /[0-9]/.test(newPassword),
    /[^A-Za-z0-9]/.test(newPassword),
  ].filter(Boolean).length

  const strengthLabels = [
    'Enter a password',
    'Weak',
    'Fair',
    'Good',
    'Strong',
  ]

  const strengthColors = [
    'bg-white/10',
    'bg-red-500',
    'bg-orange-500',
    'bg-yellow-500',
    'bg-green-500',
  ]

  const sections = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'account', label: 'Account', icon: Settings },
  ]

  const inputClass =
    'w-full min-w-0 rounded-xl border border-white/10 bg-[#080a10] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-gray-600 hover:border-white/20 focus:border-red-500/60 focus:ring-4 focus:ring-red-500/10'

  const labelClass =
    'mb-2.5 block text-[11px] font-bold uppercase tracking-[0.13em] text-gray-400'

  const primaryButton =
    'inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-linear-to-r from-red-600 to-red-700 px-5 py-3.5 text-xs font-bold text-white shadow-lg shadow-red-950/30 transition hover:from-red-500 hover:to-red-600 disabled:cursor-not-allowed disabled:opacity-50'

  const secondaryButton =
    'inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3.5 text-xs font-bold text-gray-200 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-white disabled:opacity-50'

  const cardClass =
    'scroll-mt-5 sm:scroll-mt-6 rounded-2xl border border-white/[0.08] bg-[#0d0f17] shadow-xl shadow-black/10'

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 overflow-x-hidden px-3 pb-28 sm:space-y-7 sm:px-0 sm:pb-14">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d0f17] p-4 sm:rounded-3xl sm:p-9">
        <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-red-600/10 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-red-900/10 blur-[90px]" />

        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center sm:gap-6">
          <div className="min-w-0">
            <div className="mb-3 flex items-center gap-2 text-red-400">
              <Sparkles size={14} />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] sm:tracking-[0.25em]">
                Personal Control Center
              </span>
            </div>

            <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
              Settings<span className="text-red-500">.</span>
            </h1>

            <p className="mt-2 max-w-lg text-xs leading-6 text-gray-400 sm:text-sm">
              Manage your account, protect your privacy and customize your
              Anime Tracker experience.
            </p>
          </div>

          <div className="flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-black/20 p-3 sm:rounded-2xl sm:p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-linear-to-br from-red-600 to-red-900 text-lg font-black text-white">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              ) : (
                initials || 'A'
              )}
            </div>

            <div className="min-w-0">
              <p className="max-w-40 truncate text-sm font-bold text-white">
                {currentName}
              </p>

              <p className="max-w-48 truncate text-xs text-gray-500">
                {user?.email}
              </p>

              <div className="mt-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-green-400">
                <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
                Active account
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Success message */}
      {message && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-green-500/20 bg-green-500/8 p-3 text-xs text-green-400 sm:p-4 sm:text-sm"
        >
          <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
          <span className="min-w-0 flex-1">{message}</span>

          <button
            type="button"
            onClick={() => setMessage('')}
            aria-label="Dismiss message"
            className="shrink-0"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Error message */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/8 p-3 text-xs text-red-400 sm:p-4 sm:text-sm"
        >
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <span className="min-w-0 flex-1">{error}</span>

          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Dismiss error"
            className="shrink-0"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="grid min-w-0 grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-[245px_minmax(0,1fr)]">
        {/* Navigation */}
        <aside className="min-w-0 lg:sticky lg:top-6">
          {/* Mobile navigation */}
          <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#0d0f17] p-2 lg:hidden">
            <nav className="flex min-w-max gap-2">
              {sections.map((section) => {
                const Icon = section.icon
                const active = activeSection === section.id

                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => navigateToSection(section.id)}
                    className={`flex items-center gap-2 rounded-lg px-3 py-3 text-xs font-semibold transition ${
                      active
                        ? 'border border-red-500/20 bg-red-500/10 text-white'
                        : 'border border-transparent text-gray-400'
                    }`}
                  >
                    <Icon
                      size={15}
                      className={active ? 'text-red-400' : 'text-gray-500'}
                    />
                    {section.label}
                  </button>
                )
              })}
            </nav>
          </div>

          {/* Desktop sidebar */}
          <div className="hidden space-y-4 lg:block">
            <div className="rounded-2xl border border-white/8 bg-[#0d0f17] p-3">
              <p className="px-3 pb-3 pt-2 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-600">
                General Settings
              </p>

              <nav className="space-y-1">
                {sections.map((section) => {
                  const Icon = section.icon
                  const active = activeSection === section.id

                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => navigateToSection(section.id)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-xs font-semibold transition ${
                        active
                          ? 'border border-red-500/20 bg-red-500/10 text-white'
                          : 'border border-transparent text-gray-400 hover:bg-white/4 hover:text-white'
                      }`}
                    >
                      <Icon
                        size={17}
                        className={active ? 'text-red-400' : 'text-gray-500'}
                      />

                      <span className="flex-1">{section.label}</span>

                      {active && (
                        <ChevronRight size={15} className="text-red-400" />
                      )}
                    </button>
                  )
                })}
              </nav>
            </div>

            <div className="rounded-2xl border border-red-500/15 bg-linear-to-br from-red-950/30 to-[#0d0f17] p-4">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10 text-red-400">
                <ShieldCheck size={20} />
              </div>

              <h3 className="text-xs font-bold text-white">
                Your account matters
              </h3>

              <p className="mt-2 text-[11px] leading-5 text-gray-500">
                Keep your login details private and use a strong password to
                protect your account.
              </p>
            </div>
          </div>
        </aside>

        {/* Settings content */}
        <main className="min-w-0 space-y-4 sm:space-y-6">
          {/* Profile */}
          <section id="profile" className={`${cardClass} overflow-hidden`}>
            <div className="border-b border-white/[0.07] px-4 py-4 sm:px-7 sm:py-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-2.5 text-red-400 sm:p-3">
                  <CircleUserRound size={20} />
                </div>

                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-white">
                    Personal Information
                  </h2>

                  <p className="mt-1 text-xs text-gray-500">
                    Manage your profile and profile photo.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6 p-4 sm:space-y-7 sm:p-7">
              <div className="flex min-w-0 flex-col gap-4 rounded-xl border border-white/[0.07] bg-black/20 p-4 sm:flex-row sm:items-center sm:rounded-2xl">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-linear-to-br from-red-600 to-red-950 text-2xl font-black text-white sm:h-20 sm:w-20">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Your profile"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    initials || 'A'
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-white">
                    {currentName}
                  </p>

                  <p className="mt-1 break-all text-xs text-gray-500">
                    {user?.email}
                  </p>

                  <p className="mt-2 text-[10px] leading-5 text-gray-600">
                    Upload a profile photo from your device. Maximum file size
                    is 5 MB.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={savingAvatar}
                  className={secondaryButton}
                >
                  {savingAvatar ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Upload size={15} />
                  )}
                  Upload Photo
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarUpload}
                />
              </div>

              <form
                onSubmit={updateProfile}
                className="space-y-5 border-t border-white/[0.07] pt-6"
              >
                <div>
                  <label className={labelClass}>Display Name</label>

                  <div className="relative">
                    <User
                      size={16}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600"
                    />

                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Enter your display name"
                      maxLength={50}
                      required
                      className={`${inputClass} pl-11`}
                    />
                  </div>

                  <p className="mt-2 text-[10px] text-gray-600">
                    Maximum 50 characters.
                  </p>
                </div>

                <div>
                  <label className={labelClass}>Email Address</label>

                  <div className="relative">
                    <AtSign
                      size={16}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600"
                    />

                    <input
                      type="email"
                      value={user?.email || ''}
                      disabled
                      className={`${inputClass} cursor-not-allowed pl-11 text-gray-500`}
                    />
                  </div>
                </div>

                <div className="flex justify-end border-t border-white/[0.07] pt-5">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className={primaryButton}
                  >
                    {savingProfile ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Save size={15} />
                    )}
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </section>

          {/* Email */}
          <section className={`${cardClass} overflow-hidden`}>
            <div className="border-b border-white/[0.07] px-4 py-4 sm:px-7 sm:py-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-2.5 text-red-400 sm:p-3">
                  <Mail size={20} />
                </div>

                <div>
                  <h2 className="text-sm font-bold text-white">
                    Email Address
                  </h2>

                  <p className="mt-1 text-xs text-gray-500">
                    Update the email connected to your account.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-7">
              <div className="mb-5 rounded-xl border border-white/[0.07] bg-black/20 p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  Current email
                </p>

                <p className="mt-2 break-all text-sm font-semibold text-white">
                  {user?.email || 'No email available'}
                </p>
              </div>

              <form onSubmit={updateEmail} className="space-y-5">
                <div>
                  <label className={labelClass}>New Email Address</label>

                  <div className="relative">
                    <Mail
                      size={16}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600"
                    />

                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your new email address"
                      required
                      className={`${inputClass} pl-11`}
                    />
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-yellow-500/15 bg-yellow-500/5 p-3 sm:p-4">
                  <AlertCircle
                    size={17}
                    className="mt-0.5 shrink-0 text-yellow-500"
                  />

                  <p className="text-xs leading-5 text-yellow-500/80">
                    Supabase may send a confirmation link to your inbox. Your
                    email change might not take effect until you complete
                    verification.
                  </p>
                </div>

                <div className="flex justify-end border-t border-white/[0.07] pt-5">
                  <button
                    type="submit"
                    disabled={savingEmail}
                    className={secondaryButton}
                  >
                    {savingEmail ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Mail size={15} />
                    )}
                    Update Email
                  </button>
                </div>
              </form>
            </div>
          </section>

          {/* Security */}
          <section id="security" className={`${cardClass} overflow-hidden`}>
            <div className="border-b border-white/[0.07] px-4 py-4 sm:px-7 sm:py-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-2.5 text-red-400 sm:p-3">
                  <Shield size={20} />
                </div>

                <div>
                  <h2 className="text-sm font-bold text-white">
                    Security & Password
                  </h2>

                  <p className="mt-1 text-xs text-gray-500">
                    Manage your password and account security.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-4 sm:p-7">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-white/[0.07] bg-black/20 p-4">
                  <ShieldCheck size={18} className="mb-3 text-green-400" />

                  <p className="text-sm font-bold text-white">
                    Authentication enabled
                  </p>

                  <p className="mt-1 text-[10px] text-gray-600">
                    Your account uses Supabase authentication.
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.07] bg-black/20 p-4">
                  <KeyRound size={18} className="mb-3 text-red-400" />

                  <p className="text-sm font-bold text-white">
                    Password security
                  </p>

                  <p className="mt-1 text-[10px] text-gray-600">
                    Choose a unique and strong password.
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-stretch justify-between gap-4 rounded-xl border border-white/[0.07] bg-black/20 p-4 sm:flex-row sm:items-center sm:p-5">
                <div>
                  <p className="text-sm font-bold text-white">
                    Change your password
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    A secure popup will guide you through the process.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    clearMessages()
                    setPasswordModalOpen(true)
                  }}
                  className={primaryButton}
                >
                  <Lock size={15} />
                  Change Password
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </section>

          {/* Appearance */}
          <section id="appearance" className={`${cardClass} overflow-hidden`}>
            <div className="border-b border-white/[0.07] px-4 py-4 sm:px-7 sm:py-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-2.5 text-red-400 sm:p-3">
                  <Palette size={20} />
                </div>

                <div>
                  <h2 className="text-sm font-bold text-white">
                    Appearance & Display
                  </h2>

                  <p className="mt-1 text-xs text-gray-500">
                    Choose how Anime Tracker looks across the app.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3 p-4 sm:space-y-4 sm:p-7">
              {THEMES.map((item) => {
                const Icon = item.icon
                const selected = theme === item.id

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => changeTheme(item.id)}
                    className={`flex w-full min-w-0 items-center gap-3 rounded-xl border p-3 text-left transition sm:gap-4 sm:rounded-2xl sm:p-4 ${
                      selected
                        ? 'border-red-500/50 bg-red-500/[0.07] ring-1 ring-red-500/20'
                        : 'border-white/10 bg-black/20 hover:border-white/20'
                    }`}
                  >
                    <div
                      className={`h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-white/10 p-2 sm:h-14 sm:w-20 sm:rounded-xl ${item.preview}`}
                    >
                      <div className="mb-2 flex gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                        <span className="h-1.5 w-1.5 rounded-full bg-white/30" />
                        <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
                      </div>

                      <div className="flex gap-1">
                        <div className={`h-5 w-3 rounded sm:h-6 ${item.accent}`} />

                        <div className="flex-1 space-y-1">
                          <div className="h-1.5 rounded bg-white/30" />
                          <div className="h-1.5 w-2/3 rounded bg-white/15" />
                        </div>
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Icon size={16} className="shrink-0 text-red-400" />

                        <p className="text-xs font-bold text-white sm:text-sm">
                          {item.name}
                        </p>
                      </div>

                      <p className="mt-1 text-[10px] leading-4 text-gray-500 sm:text-xs">
                        {item.description}
                      </p>
                    </div>

                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                        selected
                          ? 'border-red-500 bg-red-600 text-white'
                          : 'border-white/20 text-transparent'
                      }`}
                    >
                      <Check size={13} />
                    </span>
                  </button>
                )
              })}

              <p className="text-[10px] leading-5 text-gray-600">
                Your selection is saved on this device and will remain active
                after refreshing the page.
              </p>
            </div>
          </section>

          {/* Account */}
          <section id="account" className={`${cardClass} overflow-hidden`}>
            <div className="border-b border-white/[0.07] px-4 py-4 sm:px-7 sm:py-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-2.5 text-red-400 sm:p-3">
                  <Settings size={20} />
                </div>

                <div>
                  <h2 className="text-sm font-bold text-white">
                    Account Management
                  </h2>

                  <p className="mt-1 text-xs text-gray-500">
                    Manage your current account session.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-7">
              <div className="mb-5 flex items-start gap-3 rounded-xl border border-white/[0.07] bg-black/20 p-4">
                <div className="rounded-lg bg-white/5 p-2.5 text-gray-400">
                  <ShieldCheck size={18} />
                </div>

                <div>
                  <p className="text-xs font-bold text-white">
                    Account session
                  </p>

                  <p className="mt-1 text-[11px] leading-5 text-gray-500">
                    You are currently signed in to Anime Tracker. Signing out
                    will end your current session.
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4 rounded-xl border border-red-500/15 bg-red-500/4 p-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Sign out of your account
                  </h3>

                  <p className="mt-1 text-xs text-gray-500">
                    You can sign in again whenever you want.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-5 py-3.5 text-xs font-bold text-red-400 transition hover:bg-red-500/20 disabled:opacity-50 sm:w-auto"
                >
                  {loggingOut ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <LogOut size={15} />
                  )}

                  Sign Out

                  {!loggingOut && <ArrowRight size={14} />}
                </button>
              </div>
            </div>
          </section>

          {/* Footer */}
          <div className="flex flex-col items-center justify-between gap-2 py-3 text-[10px] text-gray-600 sm:flex-row">
            <span className="flex items-center gap-2">
              <Settings size={13} />
              Anime Tracker · Account Center
            </span>

            <span className="flex items-center gap-1.5">
              <ShieldCheck size={12} className="text-green-500" />
              Account settings
            </span>
          </div>
        </main>
      </div>

      {/* Password modal */}
      {passwordModalOpen && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center overflow-y-auto bg-black/85 p-3 backdrop-blur-md sm:p-4"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !savingPassword
            ) {
              setPasswordModalOpen(false)
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="password-modal-title"
            className="my-auto max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-white/10 bg-[#10121b] shadow-2xl shadow-black/60 sm:rounded-3xl"
          >
            <div className="relative border-b border-white/10 bg-linear-to-br from-red-950/50 to-transparent p-5 sm:p-6">
              <button
                type="button"
                onClick={() => setPasswordModalOpen(false)}
                disabled={savingPassword}
                className="absolute right-4 top-4 rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white sm:right-5 sm:top-5"
                aria-label="Close password dialog"
              >
                <X size={18} />
              </button>

              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10 text-red-400">
                <KeyRound size={23} />
              </div>

              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-red-400">
                Account security
              </p>

              <h2
                id="password-modal-title"
                className="mt-2 text-xl font-black text-white"
              >
                Change Password
              </h2>

              <p className="mt-2 text-xs leading-5 text-gray-400">
                Create a strong new password to keep your account protected.
              </p>
            </div>

            <form onSubmit={updatePassword} className="space-y-5 p-4 sm:p-6">
              <div>
                <label className={labelClass}>New Password</label>

                <div className="relative">
                  <Lock
                    size={16}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600"
                  />

                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter your new password"
                    minLength={6}
                    required
                    autoFocus
                    className={`${inputClass} pl-11 pr-12`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>

                {newPassword && (
                  <div className="mt-3">
                    <div className="mb-2 flex justify-between">
                      <span className="text-[10px] text-gray-500">
                        Password strength
                      </span>

                      <span
                        className={`text-[10px] font-bold ${
                          passwordScore >= 3
                            ? 'text-green-400'
                            : 'text-red-400'
                        }`}
                      >
                        {strengthLabels[passwordScore]}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5">
                      {[0, 1, 2, 3].map((item) => (
                        <div
                          key={item}
                          className={`h-1.5 rounded-full ${
                            item < passwordScore
                              ? strengthColors[passwordScore]
                              : 'bg-white/10'
                          }`}
                        />
                      ))}
                    </div>

                    <p className="mt-2 text-[10px] text-gray-600">
                      Use 8+ characters, uppercase letters, numbers and
                      symbols.
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className={labelClass}>
                  Confirm New Password
                </label>

                <div className="relative">
                  <Lock
                    size={16}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600"
                  />

                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm your new password"
                    minLength={6}
                    required
                    className={`${inputClass} pl-11 pr-12`}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword((value) => !value)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                    aria-label="Toggle confirmation visibility"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>

                {confirmPassword && (
                  <p
                    className={`mt-2 flex items-center gap-1.5 text-[10px] ${
                      newPassword === confirmPassword
                        ? 'text-green-400'
                        : 'text-red-400'
                    }`}
                  >
                    {newPassword === confirmPassword ? (
                      <CheckCircle2 size={13} />
                    ) : (
                      <AlertCircle size={13} />
                    )}

                    {newPassword === confirmPassword
                      ? 'Passwords match'
                      : 'Passwords do not match'}
                  </p>
                )}
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-white/8 bg-black/20 p-3 text-[10px] leading-5 text-gray-500">
                <ShieldCheck size={15} className="mt-0.5 shrink-0 text-green-400" />
                Your password is securely updated through Supabase
                Authentication.
              </div>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(false)}
                  disabled={savingPassword}
                  className={`${secondaryButton} flex-1`}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    savingPassword ||
                    !newPassword ||
                    !confirmPassword
                  }
                  className={`${primaryButton} flex-1`}
                >
                  {savingPassword ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Save size={15} />
                  )}

                  Save Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default SettingsPage

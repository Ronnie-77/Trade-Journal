'use client'

import * as React from 'react'
import { AuthPage } from '@/components/auth-page'
import { usePaletteStore, getPalette } from '@/lib/palette-store'
import { useAppSession } from '@/lib/use-session'

export default function SignupPage() {
  const palette = usePaletteStore((s) => s.palette)
  const { data: session, status } = useAppSession()

  React.useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-palette', palette)
    const mode = getPalette(palette).mode
    if (mode === 'dark') root.classList.add('dark')
    else root.classList.remove('dark')
    root.style.colorScheme = mode
  }, [palette])

  // Client-side redirect: if already authenticated, go to dashboard.
  React.useEffect(() => {
    if (status === 'authenticated' && session) {
      window.location.href = '/dashboard'
    }
  }, [status, session])

  if (status === 'loading' || status === 'authenticated') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div key="signup" className="animate-page-in-right">
      <AuthPage
        mode="signup"
        onSwitchMode={() => window.location.href = '/login'}
        onBack={() => window.location.href = '/'}
      />
    </div>
  )
}

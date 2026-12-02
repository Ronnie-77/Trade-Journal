'use client'

import * as React from 'react'
import { AuthPage } from '@/components/auth-page'
import { usePaletteStore, getPalette } from '@/lib/palette-store'
import { useAppSession } from '@/lib/use-session'

export default function LoginPage() {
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
  // (Previously handled by middleware — moved client-side so it works
  // inside the preview iframe where cookies may not be sent with HTTP
  // requests but document.cookie is always readable.)
  React.useEffect(() => {
    if (status === 'authenticated' && session) {
      window.location.href = '/dashboard'
    }
  }, [status, session])

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  if (status === 'authenticated') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div key="login" className="animate-page-in-left">
      <AuthPage
        mode="login"
        onSwitchMode={() => window.location.href = '/signup'}
        onBack={() => window.location.href = '/'}
      />
    </div>
  )
}

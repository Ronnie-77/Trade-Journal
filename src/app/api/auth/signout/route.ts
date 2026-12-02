import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  // Redirect to landing page (/) after logout
  const res = NextResponse.redirect(new URL('/', req.url))

  // Determine HTTPS (direct or via gateway X-Forwarded-Proto)
  const isHttps = req.nextUrl.protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https'

  // Delete session cookie with the SAME attributes it was set with
  // (so the browser matches and removes it). Set twice — once for each
  // SameSite variant — to cover all environments.
  res.cookies.set('session', '', {
    httpOnly: false,
    secure: true,
    sameSite: 'none',
    maxAge: 0,
    path: '/',
  })
  res.cookies.set('session', '', {
    httpOnly: false,
    secure: isHttps,
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
  })

  // Delete oauth_state cookie too (same dual approach)
  res.cookies.set('oauth_state', '', {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    maxAge: 0,
    path: '/',
  })
  res.cookies.set('oauth_state', '', {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
  })

  res.cookies.delete('session')
  res.cookies.delete('oauth_state')
  return res
}

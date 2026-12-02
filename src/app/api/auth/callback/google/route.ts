import { NextRequest, NextResponse } from 'next/server'
import { exchangeCodeForUser, APP_URL } from '@/lib/google-auth'
import { setSessionCookie, encodeSession } from '@/lib/cookie-session'

export async function GET(req: NextRequest) {
  const url = req.nextUrl
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  const error = url.searchParams.get('error')

  if (error) {
    return NextResponse.redirect(`${APP_URL}/dashboard?error=${error}`)
  }
  if (!code || !state) {
    return NextResponse.redirect(`${APP_URL}/dashboard?error=missing_params`)
  }

  // Verify state cookie
  const cookieState = req.cookies.get('oauth_state')?.value
  if (!cookieState || cookieState !== state) {
    return NextResponse.redirect(`${APP_URL}/dashboard?error=state_mismatch`)
  }

  // Determine secure flag from the request protocol (or forwarded proto).
  const isHttps = req.nextUrl.protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https'

  try {
    const user = await exchangeCodeForUser(code)

    // Create session data
    const sessionData = {
      user,
      expires: Date.now() + 30 * 24 * 60 * 60 * 1000, // 30 days
    }
    const sessionB64 = encodeSession(sessionData)

    // Redirect to home — URL will be cleaned by client-side useEffect
    const res = NextResponse.redirect(`${APP_URL}/dashboard?auth=success&t=${Date.now()}`)

    // Set session cookie with correct attributes for the environment
    // (SameSite=None; Secure on HTTPS for cross-site iframe support).
    setSessionCookie(res, sessionB64, req)

    // Clear oauth_state cookie with matching attributes
    res.cookies.set('oauth_state', '', {
      httpOnly: true,
      secure: isHttps,
      sameSite: isHttps ? 'none' : 'lax',
      maxAge: 0,
      path: '/',
    })

    return res
  } catch (e) {
    console.error('OAuth callback error:', e)
    return NextResponse.redirect(`${APP_URL}/dashboard?error=callback_failed`)
  }
}

import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const res = NextResponse.redirect(new URL('/', req.url))
  const isHttps = req.nextUrl.protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https'

  res.cookies.set('session', '', { httpOnly: false, secure: true, sameSite: 'none', maxAge: 0, path: '/' })
  res.cookies.set('session', '', { httpOnly: false, secure: isHttps, sameSite: 'lax', maxAge: 0, path: '/' })
  res.cookies.set('oauth_state', '', { httpOnly: true, secure: true, sameSite: 'none', maxAge: 0, path: '/' })
  res.cookies.set('oauth_state', '', { httpOnly: true, secure: isHttps, sameSite: 'lax', maxAge: 0, path: '/' })
  res.cookies.delete('session')
  res.cookies.delete('oauth_state')
  return res
}

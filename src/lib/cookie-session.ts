import { NextRequest, NextResponse } from 'next/server'

export interface SessionUser {
  id: string
  name: string
  email: string
  image: string | null
}

interface SessionData {
  user: SessionUser
  expires: number
}

/** Read and verify the session cookie on the server (API routes). */
export function getSessionUser(req: NextRequest): SessionUser | null {
  const cookie = req.cookies.get('session')?.value
  if (!cookie) return null
  try {
    const json = decodeURIComponent(atob(cookie))
    const data: SessionData = JSON.parse(json)
    if (data.expires < Date.now()) return null
    return data.user
  } catch {
    return null
  }
}

/** Detect if the request is HTTPS (directly or via the Caddy gateway's
 *  X-Forwarded-Proto header). The preview panel is served over HTTPS. */
function isRequestHttps(req: NextRequest): boolean {
  if (req.nextUrl.protocol === 'https:') return true
  const fwd = req.headers.get('x-forwarded-proto')
  return fwd === 'https'
}

/** Encode session data into the base64 cookie value. */
export function encodeSession(data: SessionData): string {
  return btoa(encodeURIComponent(JSON.stringify(data)))
}

/** Set the session cookie on a NextResponse with the correct attributes
 *  for the environment. On HTTPS (preview), uses SameSite=None; Secure so
 *  the cookie works inside cross-site iframes. On HTTP (localhost), uses
 *  SameSite=Lax (SameSite=None requires Secure which requires HTTPS). */
export function setSessionCookie(
  res: NextResponse,
  sessionB64: string,
  req: NextRequest
): void {
  const https = isRequestHttps(req)
  res.cookies.set('session', sessionB64, {
    httpOnly: false,
    secure: https,
    sameSite: https ? 'none' : 'lax',
    maxAge: 30 * 24 * 60 * 60,
    path: '/',
  })
}

/** Build the client-side document.cookie string for the session.
 *  Uses SameSite=None; Secure on HTTPS (for cross-site iframes like the
 *  preview panel), SameSite=Lax on HTTP (localhost). */
export function buildClientSessionCookie(sessionB64: string): string {
  const https = typeof window !== 'undefined' && window.location.protocol === 'https:'
  const attrs = [
    `session=${sessionB64}`,
    'path=/',
    `max-age=${30 * 24 * 60 * 60}`,
    https ? 'SameSite=None; Secure' : 'SameSite=Lax',
  ]
  return attrs.join('; ')
}


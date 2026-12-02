import { NextResponse } from 'next/server'

/**
 * Middleware — DISABLED redirects.
 *
 * Previously this middleware redirected:
 *   /dashboard (no session) → /login
 *   /login (has session) → /dashboard
 *
 * In the preview panel (cross-site iframe), the session cookie may not
 * be sent with the HTTP request even when it exists in document.cookie.
 * This caused ERR_TOO_MANY_REDIRECTS loops between /dashboard and /login.
 *
 * Now the middleware is a no-op — all auth routing is handled CLIENT-SIDE
 * by the pages themselves (they read document.cookie which always works
 * in iframes):
 *   - Dashboard page: if no session → window.location.href = '/login'
 *   - Login page: demo/email login sets cookie + redirects to /dashboard
 *
 * The middleware file is kept (empty matcher) so Next.js doesn't warn
 * about a missing middleware export, but it does nothing.
 */
export function middleware() {
  return NextResponse.next()
}

export const config = {
  matcher: [],
}

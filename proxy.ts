import { createMiddlewareClient } from '@/lib/supabase/middleware'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import createIntlMiddleware from 'next-intl/middleware'
import { hasFeature, type OrgFeatureFlags } from '@/lib/features'
import { WEB_CHAT_LANG_HEADER } from '@/i18n/config'
import { isPublicPath, routing } from '@/i18n/routing'
import { webLang } from '@/lib/webchat/config'

// Solo admins: los agentes atienden conversaciones, no configuran la agencia
// (CLAUDE.md > Auth y roles). Las API routes validan el rol por su cuenta;
// esto evita que un agente llegue a las pantallas escribiendo la URL.
// /tours no esta: los agentes la ven en solo lectura (CODE-200).
const ADMIN_ONLY_PATHS = ['/metrics', '/settings', '/templates']

function redirectWithCookies(url: URL, response: NextResponse) {
  const redirect = NextResponse.redirect(url)
  // Copy refreshed auth cookies to the redirect response
  response.cookies.getAll().forEach((cookie) => {
    redirect.cookies.set(cookie.name, cookie.value)
  })
  return redirect
}

// Sitio publico: next-intl resuelve el idioma desde la URL (/en/... o la
// raiz en español) y reescribe a app/[locale]. No necesita sesion.
const intlMiddleware = createIntlMiddleware(routing)

export async function proxy(request: NextRequest) {
  if (isPublicPath(request.nextUrl.pathname)) {
    return intlMiddleware(request)
  }

  // Chat de la pagina de la agencia: sin sesion, y en el idioma que dice la URL
  // (i18n/request.ts le manda solo los textos que usa).
  if (request.nextUrl.pathname.startsWith('/web-chat/')) {
    const headers = new Headers(request.headers)
    headers.set(WEB_CHAT_LANG_HEADER, webLang(request.nextUrl.searchParams.get('lang')))
    return NextResponse.next({ request: { headers } })
  }

  const ctx = createMiddlewareClient(request)
  const { supabase } = ctx

  // Si el token vencio, getUser lo refresca y deja las cookies nuevas en
  // ctx.response (por eso se lee ctx.response despues, no antes).
  const { data: { user } } = await supabase.auth.getUser()

  const protectedPaths = ['/conversations', '/leads', '/customers', '/bookings', '/metrics', '/settings', '/tours', '/templates', '/dashboard', '/onboarding']
  const isProtected = protectedPaths.some(p => request.nextUrl.pathname.startsWith(p))

  // Redirect unauthenticated users from protected routes to login
  if (!user && isProtected) {
    // Guardar a donde iba (ej. el link del correo a una conversacion) para
    // volver ahi despues del login.
    const login = new URL('/login', request.url)
    const { pathname, search } = request.nextUrl
    if (pathname !== '/onboarding') login.searchParams.set('next', pathname + search)
    return redirectWithCookies(login, ctx.response)
  }

  // Prefetch del <Link>: solo trae el shell y el loading.tsx de la ruta. La
  // navegacion real vuelve a pasar por aca y hace los chequeos de abajo.
  if (user && request.headers.get('next-router-prefetch')) {
    return ctx.response
  }

  if (user) {
    // Check if the user's org has completed onboarding
    const { data: profile } = await supabase
      .from('users')
      .select('org_id, role, organizations(onboarded_at, is_beta, features)')
      .eq('id', user.id)
      .maybeSingle()

    type OrgRow = OrgFeatureFlags & { onboarded_at: string | null }
    const orgData = profile?.organizations as unknown as OrgRow | OrgRow[] | null
    const org = Array.isArray(orgData) ? orgData[0] : orgData
    const isOnboarded = !!org?.onboarded_at
    // El owner (dueño) solo ve Metricas: es su pagina de inicio y la unica.
    const isOwner = profile?.role === 'owner'
    const home = isOwner ? '/metrics' : '/conversations'

    // Not onboarded → force onboarding (sin redirigir si ya está ahí — loop)
    if (!isOnboarded && isProtected && request.nextUrl.pathname !== '/onboarding') {
      return redirectWithCookies(new URL('/onboarding', request.url), ctx.response)
    }

    // Onboarded → keep out of auth / onboarding pages
    if (isOnboarded && (request.nextUrl.pathname === '/login' || request.nextUrl.pathname === '/register')) {
      return redirectWithCookies(new URL(home, request.url), ctx.response)
    }

    if (isOnboarded && request.nextUrl.pathname === '/onboarding') {
      return redirectWithCookies(new URL(home, request.url), ctx.response)
    }

    if (isOnboarded && isOwner && isProtected && !request.nextUrl.pathname.startsWith('/metrics')) {
      return redirectWithCookies(new URL(home, request.url), ctx.response)
    }

    const isAdminOnly = ADMIN_ONLY_PATHS.some(p => request.nextUrl.pathname.startsWith(p))
    const isOwnerPath = isOwner && request.nextUrl.pathname.startsWith('/metrics')
    // Con respuestas rapidas, los agentes entran a Plantillas (solo esa pestaña).
    const isQuickReplies = request.nextUrl.pathname.startsWith('/templates') && hasFeature(org, 'quickReplies')
    const allowed = profile?.role === 'admin' || isOwnerPath || isQuickReplies
    if (isOnboarded && isAdminOnly && !allowed) {
      return redirectWithCookies(new URL('/conversations', request.url), ctx.response)
    }
  }

  return ctx.response
}

export const config = {
  matcher: [
    // Sitio publico (i18n/routing.ts > isPublicPath)
    '/', '/(en|es)', '/(en|es)/:path*', '/blog', '/blog/:path*', '/terms', '/privacy', '/data-deletion',
    // Chat web de las agencias
    '/web-chat/:path*',
    // Panel
    '/dashboard/:path*', '/login', '/register', '/onboarding', '/conversations/:path*', '/leads/:path*', '/customers/:path*', '/bookings/:path*', '/metrics/:path*', '/settings/:path*', '/tours/:path*', '/templates/:path*'],
}

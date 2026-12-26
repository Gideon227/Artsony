import type { NextRequest } from 'next/server'

// Forwards /api/auth/* to the API so the refresh-token cookie is set by, and
// sent to, this site's own origin. A cookie set directly by a different site
// (the API host) is dropped by Safari, and by every browser for SameSite=Strict.

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const MAX_BODY_BYTES = 1_000_000
const UPSTREAM_TIMEOUT_MS = 55_000

const SECRET_HEADER = 'x-artsony-proxy-secret'
const CLIENT_IP_HEADER = 'x-artsony-client-ip'

const DROPPED_REQUEST_HEADERS = new Set([
  'host',
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'content-length',
  'accept-encoding',
  'origin',
  'referer',
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-proto',
  'x-forwarded-port',
  'x-real-ip',
  SECRET_HEADER,
  CLIENT_IP_HEADER,
])

const DROPPED_RESPONSE_HEADERS = new Set([
  'connection',
  'keep-alive',
  'transfer-encoding',
  'content-encoding',
  'content-length',
  'set-cookie',
])

type RouteContext = { params: Promise<{ path: string[] }> }

function json(status: number, code: string, message: string): Response {
  return Response.json({ success: false, code, message }, { status })
}

function apiOrigin(): string {
  return (process.env.API_ORIGIN ?? process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/+$/, '')
}

function clientIp(request: NextRequest): string | null {
  const candidate =
    request.headers.get('x-real-ip') ??
    request.headers.get('x-vercel-forwarded-for') ??
    request.headers.get('x-forwarded-for')
  return candidate?.split(',')[0]?.trim() || null
}

// The cookie must belong to this site's host whatever the API's own settings
// say, so any Domain attribute is removed.
function hostOnly(setCookie: string): string {
  return setCookie.replace(/;\s*domain=[^;]*/gi, '')
}

async function forward(request: NextRequest, context: RouteContext): Promise<Response> {
  const origin = apiOrigin()
  if (!origin) return json(503, 'AUTH_PROXY_NOT_CONFIGURED', 'Authentication service is not configured')

  const { path } = await context.params
  if (path.some((segment) => segment === '.' || segment === '..' || segment === '')) {
    return json(400, 'INVALID_PATH', 'Invalid request path')
  }

  const target = new URL(`/api/auth/${path.map(encodeURIComponent).join('/')}`, origin)
  target.search = request.nextUrl.search

  const headers = new Headers()
  request.headers.forEach((value, key) => {
    if (!DROPPED_REQUEST_HEADERS.has(key.toLowerCase())) headers.set(key, value)
  })

  const secret = process.env.AUTH_PROXY_SECRET
  const ip = clientIp(request)
  if (secret && ip) {
    headers.set(SECRET_HEADER, secret)
    headers.set(CLIENT_IP_HEADER, ip)
  }

  let body: ArrayBuffer | undefined
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    body = await request.arrayBuffer()
    if (body.byteLength > MAX_BODY_BYTES) return json(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large')
    if (body.byteLength === 0) body = undefined
  }

  let upstream: Response
  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body: body ?? null,
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    })
  } catch {
    return json(502, 'AUTH_UPSTREAM_UNAVAILABLE', 'Authentication service is unreachable')
  }

  const responseHeaders = new Headers()
  upstream.headers.forEach((value, key) => {
    if (!DROPPED_RESPONSE_HEADERS.has(key.toLowerCase())) responseHeaders.append(key, value)
  })
  for (const cookie of upstream.headers.getSetCookie()) {
    responseHeaders.append('set-cookie', hostOnly(cookie))
  }

  const hasNoBody = upstream.status === 204 || upstream.status === 205 || upstream.status === 304
  return new Response(hasNoBody ? null : upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  })
}

export const GET = forward
export const POST = forward
export const PUT = forward
export const PATCH = forward
export const DELETE = forward

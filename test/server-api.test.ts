import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { H3Event } from 'h3'

const options = vi.hoisted(() => ({
  iconifyApiEndpoint: 'https://api.iconify.design',
  fallbackToApi: true as boolean | 'server-only' | 'client-only',
}))

vi.mock('#nuxt-icon-server-options', () => ({ default: options }))
vi.mock('#nuxt-icon-server-bundle', () => ({ collections: {} }))
vi.mock('#nuxt-icon-server-runtime', () => ({
  createError: (input: { status: number }) => input,
  // Return the bare handler, caching is not under test here
  defineCachedHandler: (handler: unknown) => handler,
}))

const fetchMock = vi.fn()

beforeEach(() => {
  fetchMock.mockReset()
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ prefix: 'ph', icons: {} })))
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

async function request(path: string) {
  const { default: handler } = await import('../src/runtime/server/api')
  const event = {
    path,
    context: { params: { collection: path.split('/').pop()!.split('?')[0] } },
  } as unknown as H3Event
  return (handler as unknown as (event: H3Event) => Promise<unknown>)(event)
}

it.each([
  ['https://api.iconify.design', 'https://api.iconify.design/ph.json?icons=house'],
  ['https://icons.example.com/', 'https://icons.example.com/ph.json?icons=house'],
  ['https://example.com/iconify', 'https://example.com/iconify/ph.json?icons=house'],
  ['https://example.com/iconify/', 'https://example.com/iconify/ph.json?icons=house'],
  ['https://example.com/iconify ', 'https://example.com/iconify/ph.json?icons=house'],
  ['https://example.com/iconify?token=x', 'https://example.com/iconify/ph.json?icons=house'],
])('falls back to the Iconify API at %j', async (endpoint, expected) => {
  options.iconifyApiEndpoint = endpoint
  await request('/api/_nuxt_icon/ph.json?icons=house')
  expect(fetchMock).toHaveBeenCalledOnce()
  expect(String(fetchMock.mock.calls[0]![0])).toBe(expected)
})

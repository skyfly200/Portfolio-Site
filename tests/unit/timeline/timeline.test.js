import { beforeEach, describe, expect, it, vi } from 'vitest'
import { parseExport, mergeVisits } from '../../../lib/timeline/parse.js'
import { buildSnapshot, km } from '../../../lib/timeline/share.js'

const session = { user: null }
const blobs = new Map()
vi.mock('@netlify/identity', () => ({ getUser: async () => session.user }))
vi.mock('@netlify/blobs', () => ({
  getStore: ({ name }) => ({
    get: async (key, o) => { const v = blobs.get(`${name}/${key}`); return v == null ? null : o?.type === 'json' ? JSON.parse(v) : v },
    set: async (key, v) => blobs.set(`${name}/${key}`, v),
    list: async () => ({ blobs: [...blobs.keys()].filter(k => k.startsWith(`${name}/`)).map(k => ({ key: k.slice(name.length + 1) })) }),
    delete: async key => blobs.delete(`${name}/${key}`)
  })
}))
const handler = (await import('../../../netlify/functions/timeline.mjs')).default

const HOME = [40, -105]
const point = ([a, b]) => ({ latLng: `${a}°, ${b}°` })
const visit = (day, at, semanticType = 'UNKNOWN') => ({
  startTime: `${day}T10:00:00-06:00`, endTime: `${day}T12:00:00-06:00`,
  visit: { topCandidate: { semanticType, placeLocation: point(at) } }
})
const data = {
  userLocationProfile: { frequentPlaces: [{ label: 'HOME', placeLocation: `${HOME[0]}°, ${HOME[1]}°` }] },
  semanticSegments: [
    visit('2024-04-01', HOME, 'HOME'),
    visit('2024-04-02', [40.02, -105], 'UNKNOWN'),           // 2 km from home
    visit('2024-04-03', [38.573412, -109.549876]),
    { startTime: '2024-04-03T13:00:00-06:00', timelinePath: [HOME, [39.5, -107], [38.57, -109.55]].map(p => ({ point: `${p[0]}°, ${p[1]}°` })) },
    { startTime: '2024-04-03T14:00:00-06:00', timelinePath: [[38.57, -109.55], HOME, [38.58, -109.56]].map(p => ({ point: `${p[0]}°, ${p[1]}°` })) }
  ]
}
const parsed = parseExport(data)
const visits = parsed.visitsByYear['2024']
const paths = parsed.pathsByMonth['2024-04']
const all = level => ({ id: level, level, title: level, from: '2024-04-01', to: '2024-04-30', routes: true })

describe('parse', () => {
  it('reads both export shapes', () => {
    const iphone = parseExport([{ startTime: '2024-01-01T10:00:00Z', visit: { topCandidate: { placeLocation: 'geo:38.5,-109.5', semanticType: 'Home' } } }])
    expect(iphone.visitsByYear['2024'][0].slice(2)).toEqual([38.5, -109.5, 1])
    expect(visits).toHaveLength(3)
  })
  it('does not copy data on a second import', () => {
    expect(mergeVisits(visits, visits)).toHaveLength(3)
  })
})

describe('shares', () => {
  it('gives the public only rounded places and months, away from home', () => {
    const snap = buildSnapshot('public', [all('public'), all('friends')], visits, paths, parsed.homes)
    expect(snap.shares).toHaveLength(1)
    expect(snap.shares[0].places).toEqual([{ lat: 38.57, lon: -109.55, when: '2024-04' }])
    expect(snap.shares[0].routes).toEqual([])
  })
  it('gives friends more, but never home', () => {
    const snap = buildSnapshot('friends', [all('public'), all('friends')], visits, paths, parsed.homes)
    expect(snap.shares).toHaveLength(2)
    const [open, friends] = snap.shares
    expect(open.places).toEqual([{ lat: 38.57, lon: -109.55, when: '2024-04' }])
    expect(friends.places.map(p => p.when).sort()).toEqual(['2024-04-02', '2024-04-03'])
    for (const route of friends.routes) for (const p of route) expect(km(HOME, p)).toBeGreaterThanOrEqual(1)
    expect(friends.routes).toEqual([[[39.5, -107], [38.57, -109.55]]])
  })
  it('hides a spot seen on many days, also with no label', () => {
    const often = Array.from({ length: 31 }, (_, i) => [`2024-05-${String(i + 1).padStart(2, '0')}T10:00:00Z`, '', 45, -100, 0])
    const share = { level: 'public', title: 'May', from: '2024-05-01', to: '2024-05-31' }
    expect(buildSnapshot('public', [share], often, [], []).shares[0].places).toEqual([])
  })
  it('ignores a share with no dates and no place', () => {
    expect(buildSnapshot('public', [{ level: 'public', title: 'x' }], visits, paths, []).shares).toEqual([])
  })
})

describe('access', () => {
  const call = (query, { method = 'GET', origin = 'https://site.test', body, context = 'production' } = {}) =>
    handler(new Request(`https://site.test/.netlify/functions/timeline?${query}`, { method, body, headers: { origin } }), { deploy: { context } })
  const as = (...roles) => { session.user = { email: 'a@b.test', roles } }
  beforeEach(() => {
    session.user = null
    blobs.clear()
    blobs.set('timeline/private/index', '{"secret":1}')
    blobs.set('timeline/shared/friends', '{"level":"friends","shares":[1]}')
  })

  it('gives nothing without a sign-in', async () => {
    for (const q of ['layer=public', 'layer=friends', 'part=index', 'part=visits-2024', 'me']) expect((await call(q)).status).toBe(401)
  })
  it('gives a signed-in user with no role only the any-account layer', async () => {
    as()
    expect((await call('layer=public')).status).toBe(200)
    expect((await call('layer=friends')).status).toBe(403)
    expect((await call('part=index')).status).toBe(403)
  })
  it('lets a friend read the friends layer and no private data', async () => {
    as('friend')
    expect((await call('layer=friends')).status).toBe(200)
    expect((await call('part=index')).status).toBe(403)
    expect((await call('part=index', { method: 'PUT', body: '{}' })).status).toBe(403)
    expect((await call('', { method: 'DELETE' })).status).toBe(403)
  })
  it('lets the owner read and write', async () => {
    as('owner')
    expect(await (await call('part=index')).json()).toEqual({ secret: 1 })
    expect((await call('part=visits-2024', { method: 'PUT', body: '[]' })).status).toBe(200)
    expect(blobs.get('timeline/private/visits-2024')).toBe('[]')
    expect((await call('part=../shared/public', { method: 'PUT', body: '[]' })).status).toBe(400)
    expect((await call('', { method: 'DELETE' })).status).toBe(200)
    expect(blobs.size).toBe(0)
  })
  it('refuses writes from another site', async () => {
    as('owner')
    expect((await call('part=index', { method: 'PUT', origin: 'https://evil.test', body: '{}' })).status).toBe(403)
  })
  it('keeps preview data apart from live data', async () => {
    as('owner')
    expect(await (await call('part=index', { context: 'deploy-preview' })).json()).toBeNull()
  })
})

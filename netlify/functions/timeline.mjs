// The only door to the timeline data. Netlify Blobs has no access rules of its own.
//   GET  ?layer=public            signed-in user
//   GET  ?layer=friends           role "friend" or "owner"
//   GET  ?me                      signed-in user: email and roles
//   GET/PUT/DELETE private data   role "owner"
import { getUser } from '@netlify/identity'
import { getStore } from '@netlify/blobs'

const PART = /^(index|shares|flights|visits-\d{4}|photos-\d{4}|paths-\d{4}-\d{2})$/
const LAYERS = ['public', 'friends']

const json = (body, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export default async (req, context) => {
  const url = new URL(req.url)
  const layer = url.searchParams.get('layer')
  const part = url.searchParams.get('part')
  // Previews use their own store, so tests do not change the live data.
  const store = getStore({
    name: context.deploy?.context === 'production' ? 'timeline' : 'timeline-preview',
    consistency: 'strong'
  })
  const shared = async name => json((await store.get(`shared/${name}`, { type: 'json' })) || { level: name, shares: [] })

  // Nothing is readable without a sign-in.
  const user = await getUser()
  if (!user) return json({ error: 'Sign in first.' }, 401)
  const roles = user.roles || []
  const owner = roles.includes('owner')

  if (req.method === 'GET' && url.searchParams.has('me')) return json({ email: user.email, roles })
  if (req.method === 'GET' && layer === 'public') return shared('public')
  if (req.method === 'GET' && layer === 'friends') {
    if (!owner && !roles.includes('friend')) return json({ error: 'No access.' }, 403)
    return shared('friends')
  }
  if (!owner) return json({ error: 'No access.' }, 403)

  if (req.method === 'GET') {
    if (!PART.test(part || '')) return json({ error: 'Unknown part.' }, 400)
    return json(await store.get(`private/${part}`, { type: 'json' }))
  }

  // Block writes that come from other sites.
  if (req.headers.get('origin') !== url.origin) return json({ error: 'Wrong origin.' }, 403)

  if (req.method === 'PUT') {
    const key = LAYERS.includes(layer) ? `shared/${layer}` : PART.test(part || '') ? `private/${part}` : null
    if (!key) return json({ error: 'Unknown part.' }, 400)
    const body = await req.text()
    try { JSON.parse(body) } catch { return json({ error: 'Not JSON.' }, 400) }
    await store.set(key, body)
    return json({ saved: true })
  }
  if (req.method === 'DELETE') {
    const { blobs } = await store.list()
    for (const blob of blobs) await store.delete(blob.key)
    return json({ deleted: blobs.length })
  }
  return json({ error: 'Method not allowed.' }, 405)
}

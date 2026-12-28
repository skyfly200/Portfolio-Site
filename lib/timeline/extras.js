// The other sources that fill gaps: a flight log and a photo index.
// Both are read in the owner's browser. They are never part of a share.
import { km } from './share.js'
import { latlng } from './parse.js'

// ---- flight log: { type: 'flight-log', flights: [{ date, depart, arrive, airline, number, from: { code, at }, to }] } ----
export const isFlightLog = data => Boolean(data) && data.type === 'flight-log' && Array.isArray(data.flights)

export function parseFlights(data) {
  return data.flights.flatMap(f => {
    const from = latlng((f.from?.at || []).join(','))
    const to = latlng((f.to?.at || []).join(','))
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date || '') || !from || !to) return []
    return [{
      date: f.date, depart: f.depart || `${f.date}T12:00:00`, arrive: f.arrive || null,
      name: [f.airline, f.number].filter(Boolean).join(' '),
      from, to, fromCode: String(f.from.code || ''), toCode: String(f.to.code || '')
    }]
  }).sort((a, b) => a.depart.localeCompare(b.depart))
}

// The shortest path over the globe. The longitude stays continuous, so a line never jumps across the map.
export function greatCircle(a, b, steps = 64) {
  const rad = d => (d * Math.PI) / 180, deg = r => (r * 180) / Math.PI
  const d = km(a, b) / 6371
  if (d < 1e-6) return [a, b]
  const [p1, l1, p2, l2] = [rad(a[0]), rad(a[1]), rad(b[0]), rad(b[1])]
  const out = []
  for (let i = 0; i <= steps; i++) {
    const A = Math.sin((1 - i / steps) * d) / Math.sin(d), B = Math.sin((i / steps) * d) / Math.sin(d)
    const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2)
    const y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2)
    const z = A * Math.sin(p1) + B * Math.sin(p2)
    let lon = deg(Math.atan2(y, x))
    const prev = i ? out[i - 1][1] : a[1]
    while (lon - prev > 180) lon -= 360
    while (lon - prev < -180) lon += 360
    out.push([deg(Math.atan2(z, Math.hypot(x, y))), lon])
  }
  return out
}

// A long guessed line from the Timeline file on the day of a logged flight is that same flight, drawn badly.
const FLIGHT_LINE_KM = 200
const day = (date, offset) => new Date(Date.parse(date.slice(0, 10) + 'T00:00:00Z') + offset * 86400000).toISOString().slice(0, 10)
export function withoutLoggedFlights(paths, flights) {
  const days = new Set(flights.flatMap(f => [day(f.date, -1), f.date, day(f.arrive || f.date, 0), day(f.arrive || f.date, 1)]))
  return paths.flatMap(item => {
    const [start, points, type, gaps = []] = item
    if (!days.has(start.slice(0, 10))) return [item]
    const long = (a, b) => km(a, b) >= FLIGHT_LINE_KM
    if (type) return long(points[0], points[points.length - 1]) ? [] : [item]
    const cuts = gaps.filter(i => long(points[i - 1], points[i]))
    if (!cuts.length) return [item]
    // Split the recorded path at each removed step. The other gaps stay.
    const ends = [0, ...cuts, points.length]
    return ends.slice(0, -1).flatMap((from, n) => {
      const part = points.slice(from, ends[n + 1])
      const inner = gaps.filter(i => i > from && i < ends[n + 1]).map(i => i - from)
      return part.length > 1 ? [[start, part, 0, ...(inner.length ? [inner] : [])]] : []
    })
  })
}

// ---- photo index: photo-index.csv ----
function csvRows(text) {
  const rows = []
  let row = [], cell = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (text[i + 1] === '"') { cell += c; i++ }
      else quoted = false
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = '' }
    else if (c !== '\r') cell += c
  }
  if (cell || row.length) rows.push([...row, cell])
  return rows
}

// Returns { year: [[time, lat, lon], ...] } for each photo or video that has a place.
export function parsePhotoIndex(text) {
  const [head = [], ...rows] = csvRows(String(text).replace(/^\uFEFF/, ''))
  const col = name => head.indexOf(name)
  const [local, utc, lat, lon] = ['taken_local', 'taken_utc', 'lat', 'lon'].map(col)
  if (lat < 0 || lon < 0 || (local < 0 && utc < 0)) throw new Error('This CSV file is not a photo index.')
  const byYear = {}
  for (const row of rows) {
    const time = String((local >= 0 && row[local]) || (utc >= 0 && row[utc]) || '').slice(0, 19)
    const at = latlng(`${row[lat] || ''},${row[lon] || ''}`)
    // 0,0 is a missing place, not a place.
    if (!/^(19|20)\d\d-\d\d-\d\d/.test(time) || !row[lat] || !row[lon] || !at || (!at[0] && !at[1])) continue
    ;(byYear[time.slice(0, 4)] ||= []).push([time, ...at])
  }
  return byYear
}

export const mergePhotos = (a, b) =>
  [...new Map([...a, ...b].map(p => [p.join('|'), p])).values()].sort((x, y) => x[0].localeCompare(y[0]))

// One dot for each spot of about 100 m.
export function photoSpots(photos) {
  const spots = new Map()
  for (const [time, lat, lon] of photos) {
    const key = lat.toFixed(3) + ',' + lon.toFixed(3)
    if (!spots.has(key)) spots.set(key, { at: [lat, lon], count: 0, days: new Set() })
    const spot = spots.get(key)
    spot.count++
    spot.days.add(time.slice(0, 10))
  }
  return [...spots.values()]
}

// A line through the photos of each day that has no route from the Timeline file.
export function photoLines(photos, paths) {
  const covered = new Set(paths.filter(p => p[2] === 0).map(p => p[0].slice(0, 10)))
  const byDay = new Map()
  for (const [time, lat, lon] of photos) {
    const d = time.slice(0, 10)
    if (covered.has(d)) continue
    const line = byDay.get(d) || byDay.set(d, []).get(d)
    if (!line.length || km(line[line.length - 1], [lat, lon]) >= 0.2) line.push([lat, lon])
  }
  return [...byDay.values()].filter(line => line.length > 1)
}

// Reads a Google Maps Timeline export (Android object or iPhone array).
// Runs in the owner's browser. The raw file does not leave the device.
import { km } from './share.js'

export function latlng(value) {
  const text = value && typeof value === 'object' ? value.latLng : value
  const n = String(text || '').match(/-?\d+(\.\d+)?/g)
  if (!n || n.length < 2) return null
  const lat = Number(n[0])
  const lon = Number(n[1])
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null
  return [Math.round(lat * 1e5) / 1e5, Math.round(lon * 1e5) / 1e5]
}

// visit: [start, end, lat, lon, kind]   kind: 0 other, 1 home, 2 work
// path:  [start, [[lat, lon], ...], type, gaps?]
//   type 0: recorded points. gaps lists each index i where the step from point i-1 to i was not recorded.
//   type 1: a flight. type 2: a trip with no recorded points. Both hold only the start and the end.

// A long step in time and distance was not recorded. Draw it as a guess.
const GAP_MINUTES = 20, GAP_KM = 2
// Trips shorter than this need no line.
const SHORT_TRIP_KM = 0.2
const isGap = (a, b) => b.t - a.t > GAP_MINUTES * 60000 && km(a.at, b.at) > GAP_KM

const pointTime = (p, start) => p.time ? Date.parse(p.time)
  : p.durationMinutesOffsetFromStartTime != null ? Date.parse(start) + Number(p.durationMinutesOffsetFromStartTime) * 60000 : NaN

// Turns the recorded segments and the trips into path items, by month.
function buildPaths(recorded, trips) {
  const byMonth = {}
  const add = (start, item) => (byMonth[start.slice(0, 7)] ||= []).push(item)
  recorded.sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
  // The export cuts a long trip into blocks. Join a block to the next one when there is no real break.
  // The point goes on the end, so the first point, which identifies the item, does not change.
  recorded.forEach((block, i) => {
    const next = recorded[i + 1]?.points[0]
    const last = block.points[block.points.length - 1]
    block.join = next && next.t >= last.t && next.t - last.t <= GAP_MINUTES * 60000 ? next : null
  })
  for (const { start, points, join } of recorded) {
    const all = join ? [...points, join] : points
    if (all.length < 2) continue
    const gaps = []
    for (let i = 1; i < all.length; i++) if (isGap(all[i - 1], all[i])) gaps.push(i)
    add(start, [start, all.map(p => p.at), 0, ...(gaps.length ? [gaps] : [])])
  }
  const times = recorded.flatMap(b => b.points.map(p => p.t)).filter(t => !Number.isNaN(t)).sort((a, b) => a - b)
  const firstFrom = t => {
    let lo = 0, hi = times.length
    while (lo < hi) { const mid = (lo + hi) >> 1; if (times[mid] < t) lo = mid + 1; else hi = mid }
    return lo
  }
  for (const { start, end, from, to, flight } of trips) {
    if (flight) add(start, [start, [from, to], 1])
    // Fewer than two recorded points inside the trip: only the ends are known.
    else if (km(from, to) >= SHORT_TRIP_KM && firstFrom(Date.parse(end) + 1) - firstFrom(Date.parse(start)) < 2) add(start, [start, [from, to], 2])
  }
  return byMonth
}
export function parseExport(data) {
  const segments = Array.isArray(data) ? data : (data && data.semanticSegments) || []
  const frequent = (!Array.isArray(data) && data && data.userLocationProfile?.frequentPlaces) || []
  const visitsByYear = {}
  const recorded = []
  const trips = []
  const homes = []
  for (const place of frequent) {
    const at = latlng(place.placeLocation)
    if (at && place.label) homes.push(at)
  }
  const add = (group, key, item) => (group[key] ||= []).push(item)
  for (const s of segments) {
    const start = String(s.startTime || '')
    if (!/^\d{4}-\d{2}-\d{2}/.test(start)) continue
    const year = start.slice(0, 4)
    if (s.visit) {
      if (Number(s.visit.hierarchyLevel || 0)) continue
      const top = s.visit.topCandidate || {}
      const at = latlng(top.placeLocation)
      if (!at) continue
      const type = String(top.semanticType || '').toLowerCase()
      const kind = type.includes('home') ? 1 : type.includes('work') ? 2 : 0
      if (kind) homes.push(at)
      add(visitsByYear, year, [start, String(s.endTime || start), at[0], at[1], kind])
    } else if (s.timelinePath) {
      const points = s.timelinePath.map(p => ({ at: latlng(p.point), t: pointTime(p, start) })).filter(p => p.at)
      if (points.length) recorded.push({ start, points })
    } else if (s.activity) {
      const from = latlng(s.activity.start)
      const to = latlng(s.activity.end)
      const flight = String(s.activity.topCandidate?.type || '').toLowerCase().includes('flying')
      if (from && to) trips.push({ start, end: String(s.endTime || start), from, to, flight })
    }
  }
  return { visitsByYear, pathsByMonth: buildPaths(recorded, trips), homes: uniqueHomes(homes) }
}

// One entry for each spot of about 100 m.
export function uniqueHomes(points) {
  return [...new Map(points.map(p => [p[0].toFixed(3) + ',' + p[1].toFixed(3), p])).values()]
}

const merge = (keyOf, a, b) =>
  [...new Map([...a, ...b].map(item => [keyOf(item), item])).values()].sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0))

// A second import (or a second phone) adds to the data and does not copy it.
export const mergeVisits = (a, b) => merge(v => `${v[0]}|${v[2]}|${v[3]}`, a, b)
export const mergePaths = (a, b) => merge(p => `${p[0]}|${p[2]}|${p[1][0]}`, a, b)

// Splits path items into recorded lines and guessed lines.
export function splitPaths(paths) {
  const solid = [], dashed = []
  for (const [, points, type, gaps = []] of paths) {
    if (type) { dashed.push(points); continue }
    let run = [points[0]]
    for (let i = 1; i < points.length; i++) {
      if (gaps.includes(i)) {
        if (run.length > 1) solid.push(run)
        dashed.push([points[i - 1], points[i]])
        run = []
      }
      run.push(points[i])
    }
    if (run.length > 1) solid.push(run)
  }
  return { solid, dashed }
}

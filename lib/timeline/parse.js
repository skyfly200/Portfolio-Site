// Reads a Google Maps Timeline export (Android object or iPhone array).
// Runs in the owner's browser. The raw file does not leave the device.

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
// path:  [start, [[lat, lon], ...], flight]   flight: 0 or 1
export function parseExport(data) {
  const segments = Array.isArray(data) ? data : (data && data.semanticSegments) || []
  const frequent = (!Array.isArray(data) && data && data.userLocationProfile?.frequentPlaces) || []
  const visitsByYear = {}
  const pathsByMonth = {}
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
    const month = start.slice(0, 7)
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
      const points = s.timelinePath.map(p => latlng(p.point)).filter(Boolean)
      if (points.length > 1) add(pathsByMonth, month, [start, points, 0])
    } else if (s.activity) {
      const from = latlng(s.activity.start)
      const to = latlng(s.activity.end)
      const type = String(s.activity.topCandidate?.type || '').toLowerCase()
      if (from && to && type.includes('flying')) add(pathsByMonth, month, [start, [from, to], 1])
    }
  }
  return { visitsByYear, pathsByMonth, homes: uniqueHomes(homes) }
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

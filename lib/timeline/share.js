// Builds what friends and the public can see, from the owner's choices.
// A share: { id, level: 'public' | 'friends', title, from, to, center?, radiusKm?, routes }

export const PUBLIC_HOME_KM = 5
export const FRIEND_HOME_KM = 1

export function km(a, b) {
  const rad = d => (d * Math.PI) / 180
  const h = Math.sin(rad(b[0] - a[0]) / 2) ** 2 +
    Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

const inDates = (share, start) => {
  const day = start.slice(0, 10)
  return (!share.from || day >= share.from) && (!share.to || day <= share.to)
}
const inArea = (share, at) => !share.center || km(share.center, at) <= share.radiusKm
const awayFrom = (homes, limit) => at => homes.every(home => km(home, at) >= limit)

// A spot seen on many days is treated like home, also when the export has no label.
export const OFTEN_DAYS = 30
export function frequentSpots(visits) {
  const spots = new Map()
  for (const [start, , lat, lon] of visits) {
    const key = lat.toFixed(3) + ',' + lon.toFixed(3)
    if (!spots.has(key)) spots.set(key, { at: [lat, lon], days: new Set() })
    spots.get(key).days.add(start.slice(0, 10))
  }
  return [...spots.values()].filter(s => s.days.size > OFTEN_DAYS).map(s => s.at)
}

// A share must name dates or a place, so one click can never share everything.
export const isBounded = share => Boolean(share.from || share.to || share.center)

function publicPlaces(share, visits, away) {
  const places = new Map()
  for (const [start, , lat, lon, kind] of visits) {
    const at = [lat, lon]
    if (kind || !inDates(share, start) || !inArea(share, at) || !away(at)) continue
    // about 1 km and one month: no exact place, day or time
    const rounded = [Math.round(lat * 100) / 100, Math.round(lon * 100) / 100]
    const key = rounded.join()
    const when = start.slice(0, 7)
    const old = places.get(key)
    if (!old || when < old.when) places.set(key, { lat: rounded[0], lon: rounded[1], when })
  }
  return [...places.values()]
}

function friendPlaces(share, visits, away) {
  const places = new Map()
  for (const [start, , lat, lon, kind] of visits) {
    const at = [lat, lon]
    if (kind || !inDates(share, start) || !inArea(share, at) || !away(at)) continue
    const key = lat.toFixed(4) + ',' + lon.toFixed(4)
    if (!places.has(key)) places.set(key, { lat, lon, days: new Set() })
    places.get(key).days.add(start.slice(0, 10))
  }
  return [...places.values()].map(p => {
    const days = [...p.days].sort()
    return { lat: p.lat, lon: p.lon, when: days[0], days: days.length }
  })
}

// Cuts each route where it goes near home, so no line crosses the hidden part.
function friendRoutes(share, paths, away) {
  const routes = []
  for (const [start, points, flight] of paths) {
    if (!inDates(share, start)) continue
    if (flight) {
      if (points.every(at => away(at) && inArea(share, at))) routes.push(points)
      continue
    }
    let run = []
    for (const at of points) {
      if (away(at) && inArea(share, at)) run.push(at)
      else {
        if (run.length > 1) routes.push(run)
        run = []
      }
    }
    if (run.length > 1) routes.push(run)
  }
  return routes
}

export function buildSnapshot(level, shares, visits, paths, homes) {
  const isPublic = level === 'public'
  const hidden = [...homes, ...frequentSpots(visits)]
  const away = awayFrom(hidden, FRIEND_HOME_KM)
  const publicAway = awayFrom(hidden, PUBLIC_HOME_KM)
  return {
    level,
    shares: shares
      .filter(s => isBounded(s) && (s.level === 'public' || (!isPublic && s.level === 'friends')))
      .map(s => {
        // A public share stays coarse for friends too. It shows no more than the owner chose.
        if (s.level === 'public') return { title: s.title, places: publicPlaces(s, visits, publicAway), routes: [] }
        return { title: s.title, places: friendPlaces(s, visits, away), routes: s.routes ? friendRoutes(s, paths, away) : [] }
      })
  }
}

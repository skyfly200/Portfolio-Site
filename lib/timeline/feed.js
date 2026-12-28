// One list for the timeline panel, grouped by year.
// Each item has a kind, so another kind (photos, for example) can join later.
// days: [[YYYY-MM-DD, visit count]]. shares: the shares of a public or friends snapshot.
export function buildFeed({ story = [], days = [], shares = [], from = '', to = '', newestFirst = false }) {
  const years = new Map()
  const add = (year, item) => {
    if (!years.has(year)) years.set(year, [])
    years.get(year).push(item)
  }
  const inRange = year => (!from || year >= from.slice(0, 4)) && (!to || year <= to.slice(0, 4))

  for (const entry of story) {
    if (inRange(entry.date.slice(0, 4))) add(entry.date.slice(0, 4), { ...entry, kind: 'story' })
  }
  for (const share of shares) {
    const first = share.places.map(p => p.when).filter(Boolean).sort()[0]
    add(first ? first.slice(0, 4) : 'No date', { kind: 'shared', share })
  }
  const byYear = new Map()
  for (const day of days) {
    const year = day[0].slice(0, 4)
    if (!byYear.has(year)) byYear.set(year, [])
    byYear.get(year).push(day)
  }
  for (const [year, list] of byYear) add(year, { kind: 'maps', days: list })

  const sorted = [...years].sort(([a], [b]) => a.localeCompare(b))
  if (newestFirst) sorted.reverse()
  return sorted.map(([year, items]) => ({ year, items }))
}

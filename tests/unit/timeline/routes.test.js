import { describe, it, expect } from 'vitest'
import { parseExport, mergePaths, splitPaths } from '../../../lib/timeline/parse.js'
import { buildSnapshot } from '../../../lib/timeline/share.js'

// All places and times here are made up.
const geo = (lat, lon) => `${lat}°, ${lon}°`
const at = (h, m = 0) => `2024-05-01T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00Z`
const block = (h, ...points) => ({ startTime: at(h), endTime: at(h + 2), timelinePath: points.map(([time, lat, lon]) => ({ point: geo(lat, lon), time })) })
const trip = (a, b, from, to, type = 'IN_PASSENGER_VEHICLE') => ({ startTime: a, endTime: b, activity: { start: { latLng: geo(...from) }, end: { latLng: geo(...to) }, topCandidate: { type } } })
const month = segments => parseExport({ semanticSegments: segments }).pathsByMonth['2024-05'] || []

describe('routes', () => {
  it('keeps recorded points as one line', () => {
    const [item] = month([block(10, [at(10), 10, 20], [at(10, 5), 10.01, 20], [at(10, 10), 10.02, 20])])
    expect(item).toEqual([at(10), [[10, 20], [10.01, 20], [10.02, 20]], 0])
  })
  it('marks a long unrecorded step as a guess', () => {
    const items = month([block(10, [at(10), 10, 20], [at(10, 5), 10.01, 20], [at(11, 0), 10.5, 20], [at(11, 5), 10.51, 20])])
    expect(items[0][3]).toEqual([2])
    const { solid, dashed } = splitPaths(items)
    expect(solid).toHaveLength(2)
    expect(dashed).toEqual([[[10.01, 20], [10.5, 20]]])
  })
  it('joins a trip that the export cut into two blocks', () => {
    const items = month([block(10, [at(11, 50), 10, 20], [at(11, 55), 10.01, 20]), block(12, [at(12, 0), 10.02, 20], [at(12, 5), 10.03, 20])])
    expect(items[0][1]).toEqual([[10, 20], [10.01, 20], [10.02, 20]])
  })
  it('draws only the ends of a trip with no recorded points', () => {
    const items = month([trip(at(14), at(15), [10, 20], [10.4, 20.4])])
    expect(items).toEqual([[at(14), [[10, 20], [10.4, 20.4]], 2]])
    expect(splitPaths(items)).toEqual({ solid: [], dashed: [[[10, 20], [10.4, 20.4]]] })
  })
  it('adds no guess when the trip has recorded points, or is very short', () => {
    const items = month([block(10, [at(10, 5), 10, 20], [at(10, 10), 10.1, 20]), trip(at(10), at(10, 20), [10, 20], [10.1, 20]), trip(at(16), at(16, 5), [10, 20], [10.0005, 20])])
    expect(items.map(i => i[2])).toEqual([0])
  })
  it('reads the minute offsets of an iPhone export', () => {
    const paths = parseExport([{ startTime: at(10), endTime: at(12), timelinePath: [
      { point: 'geo:10,20', durationMinutesOffsetFromStartTime: '0' }, { point: 'geo:10.5,20', durationMinutesOffsetFromStartTime: '90' }] }]).pathsByMonth['2024-05']
    expect(paths[0][3]).toEqual([1])
  })
  it('does not copy lines on a second import, also over data from the first version', () => {
    const items = month([block(10, [at(10), 10, 20], [at(11, 0), 10.5, 20]), trip(at(14), at(15), [10, 20], [10.4, 20.4])])
    const old = [[at(10), [[10, 20], [10.5, 20]], 0]]
    const merged = mergePaths(mergePaths(old, items), items)
    expect(merged).toEqual(items)
  })
  it('cuts lines and guesses near home in a friend share', () => {
    const home = [10, 20]
    const paths = [
      [at(10), [[9.9, 20], [9.95, 20], [10, 20], [10.05, 20], [10.1, 20]], 0],
      [at(12), [[9.9, 20], [10.1, 20]], 2],   // passes over home
      [at(13), [[11, 20], [11.5, 20]], 2]
    ]
    const share = { title: 'x', level: 'friends', from: '2024-05-01', to: '2024-05-01', routes: true }
    const [out] = buildSnapshot('friends', [share], [], paths, [home]).shares
    expect(out.routes).toEqual([[[9.9, 20], [9.95, 20]], [[10.05, 20], [10.1, 20]]])
    expect(out.links).toEqual([[[11, 20], [11.5, 20]]])
  })
  it('keeps every line out of a public share', () => {
    const share = { title: 'x', level: 'public', from: '2024-05-01', to: '2024-05-01', routes: true }
    const [out] = buildSnapshot('public', [share], [], [[at(13), [[11, 20], [11.5, 20]], 2]], []).shares
    expect([out.routes, out.links]).toEqual([[], []])
  })
})

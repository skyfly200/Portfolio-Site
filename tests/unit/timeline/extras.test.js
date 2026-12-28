import { describe, it, expect } from 'vitest'
import { isFlightLog, parseFlights, greatCircle, withoutLoggedFlights, parsePhotoIndex, mergePhotos, photoSpots, photoLines } from '../../../lib/timeline/extras.js'
import { km } from '../../../lib/timeline/share.js'

const log = { type: 'flight-log', flights: [
  { date: '2030-05-02', depart: '2030-05-02T09:00:00-06:00', airline: 'Air', number: 'A1', from: { code: 'AAA', at: [10, 10] }, to: { code: 'BBB', at: [10, 30] } },
  { date: 'bad', from: { code: 'X', at: [1, 1] }, to: { code: 'Y', at: [2, 2] } }
] }

describe('flight log', () => {
  it('keeps good legs only', () => {
    expect(isFlightLog(log)).toBe(true)
    expect(isFlightLog([])).toBe(false)
    const flights = parseFlights(log)
    expect(flights).toHaveLength(1)
    expect(flights[0]).toMatchObject({ date: '2030-05-02', name: 'Air A1', fromCode: 'AAA', to: [10, 30] })
  })

  it('draws the shortest path and does not jump at the date line', () => {
    const line = greatCircle([50, 170], [50, -170])
    expect(line[0][1]).toBeCloseTo(170)
    expect(line.at(-1)[1]).toBeCloseTo(190)
    expect(line.every((p, i) => !i || Math.abs(p[1] - line[i - 1][1]) < 2)).toBe(true)
    const mid = greatCircle([10, 10], [10, 30])[32]
    expect(mid[0]).toBeGreaterThan(10)
    expect(km([10, 10], mid)).toBeCloseTo(km(mid, [10, 30]), 3)
  })

  it('removes the bad Timeline line for a logged flight, and nothing else', () => {
    const flights = parseFlights(log)
    const badFlight = ['2030-05-02T10:00:00', [[10, 11], [10, 29]], 1]
    const shortHop = ['2030-05-02T08:00:00', [[10, 10], [10, 10.1]], 2]
    const otherDay = ['2030-06-02T10:00:00', [[10, 11], [10, 29]], 1]
    const recorded = ['2030-05-02T07:00:00', [[10, 9.9], [10, 10], [10, 30], [10, 30.1]], 0, [2]]
    const out = withoutLoggedFlights([badFlight, shortHop, otherDay, recorded], flights)
    expect(out).toEqual([
      shortHop, otherDay,
      ['2030-05-02T07:00:00', [[10, 9.9], [10, 10]], 0],
      ['2030-05-02T07:00:00', [[10, 30], [10, 30.1]], 0]
    ])
  })
})

const csv = '\uFEFFid,taken_local,taken_utc,lat,lon,place\n' +
  'a,2030-01-02T10:00:00,2030-01-02T17:00:00Z,10.123456,20.5,"Town, ""Area"""\n' +
  'b,2030-01-02T11:00:00,2030-01-02T18:00:00Z,10.2,20.5,x\n' +
  'c,2030-01-03T11:00:00,,,,\n' +
  'd,2031-03-03T11:00:00,,0,0,x\n' +
  'e,2031-03-04T11:00:00,,-10,-20,x\n'

describe('photo index', () => {
  it('reads each photo that has a place, by year', () => {
    const byYear = parsePhotoIndex(csv)
    expect(byYear['2030']).toEqual([['2030-01-02T10:00:00', 10.12346, 20.5], ['2030-01-02T11:00:00', 10.2, 20.5]])
    expect(byYear['2031']).toEqual([['2031-03-04T11:00:00', -10, -20]])
    expect(() => parsePhotoIndex('a,b\n1,2')).toThrow('not a photo index')
  })

  it('does not copy photos on a second import', () => {
    const list = parsePhotoIndex(csv)['2030']
    expect(mergePhotos(list, list)).toEqual(list)
    expect(photoSpots(list)).toHaveLength(2)
  })

  it('joins the photos of a day only when the day has no route', () => {
    const list = parsePhotoIndex(csv)['2030']
    expect(photoLines(list, [])).toEqual([[[10.12346, 20.5], [10.2, 20.5]]])
    expect(photoLines(list, [['2030-01-02T09:00:00', [[0, 0], [1, 1]], 0]])).toEqual([])
  })
})

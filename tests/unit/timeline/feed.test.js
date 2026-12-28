import { describe, it, expect } from 'vitest'
import { buildFeed } from '../../../lib/timeline/feed.js'
import { story } from '../../../lib/timeline/story.js'

const days = [['2024-07-02', 3], ['2024-07-01', 1], ['2019-05-05', 2]]
const shares = [{ title: 'Desert', places: [{ when: '2024-03-04' }, { when: '2023-11' }], routes: [] }]
const kinds = feed => feed.flatMap(g => g.items.map(i => i.kind))

describe('timeline feed', () => {
  it('shows every hand-written entry, oldest first, in the written order', () => {
    const feed = buildFeed({ story })
    expect(feed.flatMap(g => g.items.map(i => i.title))).toEqual(story.map(e => e.title))
    expect(kinds(feed).every(k => k === 'story')).toBe(true)
  })
  it('adds no Maps data unless days are passed in', () => {
    expect(kinds(buildFeed({ story, shares }))).not.toContain('maps')
  })
  it('puts Maps days in their years, newest first for the owner', () => {
    const feed = buildFeed({ story, days, newestFirst: true })
    expect(feed[0].year).toBe('2024')
    expect(feed[0].items.at(-1)).toEqual({ kind: 'maps', days: days.slice(0, 2) })
    expect(feed.map(g => g.year)).toContain('2019')
  })
  it('files a shared item under its first year', () => {
    expect(buildFeed({ shares })).toEqual([{ year: '2023', items: [{ kind: 'shared', share: shares[0] }] }])
  })
  it('keeps only the years inside the date filter', () => {
    const feed = buildFeed({ story, days: days.slice(0, 2), from: '2024-07-01', to: '2024-07-31' })
    expect(feed.map(g => g.year)).toEqual(['2024'])
  })
})

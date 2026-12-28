# Timeline app

The page is `/timeline`. The code is public. The Maps data is private.

The page shows two things in one list, by year:

- The hand-written life timeline (`lib/timeline/story.js`). It is public on `/bio`, which shows the same file.
- The Google Maps history, only as far as your role permits.

`lib/timeline/feed.js` builds the list. Each item has a `kind`, so another kind (photos) can join later.

## Layers

Signed out, `/timeline` shows only a sign-in. The server returns no layer without a sign-in.
No page links to `/timeline`, and it asks search engines not to list it.
The code is public, so this does not keep the feature itself secret. `/bio` stays public.

| Viewer | Sees |
|---|---|
| Signed out | A sign-in form. |
| Any account (invited, no role) | The hand-written entries, and your "anyone signed in" shares: places to about 1 km, month only, no routes. |
| Friend (role `friend`) | The same, plus your friend shares with exact places, first date, number of days and optional routes. |
| Owner (role `owner`) | All data. |

Friend shares hide a 1 km area around home and work. "Anyone signed in" shares (`public` in the code) hide 5 km.
The app also treats a spot seen on more than 30 days as home.

## Routes

| Line | Meaning |
|---|---|
| Solid | The export has recorded points. |
| Dashed | Only the start and the end are known: a flight, a trip with no points, or a gap of more than 20 minutes and 2 km. |

With no dates selected, the owner sees the routes of the latest month.
The app sends no location data to a routing or map-matching service.
Data imported before this change needs one more import to show the trips with no points.

## Other sources

The same import control reads three file types.

| File | Result |
|---|---|
| `Timeline.json` | Visits and routes from Google Maps. |
| Flight log (`"type": "flight-log"`) | A blue arc for each flight. The arc is the shortest path, not the path flown. |
| `photo-index.csv` | A yellow dot where photos were taken. |

- A new flight log replaces the old one. A second photo index adds to the data and does not copy it.
- On the day of a logged flight, the app hides guessed Timeline lines that are longer than 200 km.
- When you select dates, a dashed line joins the photos of each day that has no recorded route.
- Only the owner sees flights and photos. They are not part of a share.

## Where the data is

- The browser reads each file. The raw file does not leave your device.
- The app stores visits, routes, flights and photo places (time and position) in Netlify Blobs.
- `netlify/functions/timeline.mjs` is the only access to that data. It does the role check.
- Deploy Previews use a separate store (`timeline-preview`).

## Limits

- The export has no place names.
- The map tile servers can see which areas you look at.
- A share applies to the data at that time. When you import again, the app builds the shares again.
- The site loads Google's tag script on all pages, and also on this one. You can remove it in `nuxt.config.ts`.

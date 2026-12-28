<template lang="pug">
.timeline-app(:class="{ locked: step || !me }")
  //- Signed out, the page is only a sign-in. Add no words here that say what is behind it.
  .gate(v-if="step || !me")
    form(v-if="step" @submit.prevent="setPassword")
      p {{ step === 'invite' ? 'Choose a password to accept your invite.' : 'Choose a new password.' }}
      input(v-model="password" type="password" autocomplete="new-password" placeholder="New password" minlength="8" required)
      button(type="submit") Save password
    form(v-else-if="ready" @submit.prevent="signIn")
      input(v-model="email" type="email" autocomplete="username" placeholder="Email" required)
      input(v-model="password" type="password" autocomplete="current-password" placeholder="Password" required)
      button(type="submit") Sign in
      button.link(type="button" @click="recover") Forgot password
    p.status(v-if="status" role="status") {{ status }}

  aside.side(v-if="!step && me")
    a.back(href="/") &larr; Home
    h1 Timeline
    .account
      span {{ me.email }}
      button(type="button" @click="signOut") Sign out

    p.status(v-if="status" role="status") {{ status }}

    template(v-if="isOwner")
      label View as
        select(v-model="view")
          option(value="me") Me
          option(value="friends") Friends
          option(value="public") Any account

      template(v-if="view === 'me'")
        .filters
          label Year
            select(v-model="year" @change="pickYear")
              option(value="") All years
              option(v-for="y in years" :key="y" :value="y") {{ y }}
          label From
            input(type="date" v-model="from" @change="year = ''")
          label To
            input(type="date" v-model="to" @change="year = ''")
        label.row
          input(type="checkbox" v-model="routes")
          | Show routes
        p.hint(v-if="routes && !from && !to && latestMonth") Routes for {{ latestMonth }}. Pick a year or dates for others.
        p.hint(v-if="routes && index.months.length") Solid: recorded path. Dashed: a guess between known points.
        p.hint(v-if="flights.length || photos.length") Blue: a logged flight, drawn as the shortest path. Yellow: a photo.

        details.share(:open="Boolean(center)")
          summary Share
          fieldset
            p.hint(v-if="center") One place selected.
              button.link(type="button" @click="center = null") Clear
            p.hint(v-else) Pick dates, or a place on the map.
            input(v-model="share.title" placeholder="Title (people will see this)" maxlength="80")
            select(v-model="share.level")
              option(value="friends") With friends
              option(value="public") With anyone signed in
            label.row(v-if="share.level === 'friends'")
              input(type="checkbox" v-model="share.routes")
              | Include routes
            button(type="button" @click="addShare" :disabled="busy || !canShare") Share

          ul.shares
            li(v-for="s in shares" :key="s.id")
              span {{ s.title }} ({{ s.level === 'public' ? 'any account' : 'friends' }}, {{ describe(s) }})
              button.link(type="button" @click="removeShare(s.id)" :disabled="busy") Remove

        details.data(:open="!index.years.length")
          summary Import or delete
          label.file Import a Timeline file, flight log or photo index
            input(type="file" accept=".json,.csv,application/json,text/csv" @change="importFile" :disabled="busy")
          button.link.danger(type="button" @click="deleteAll" :disabled="busy") Delete all stored data

    p.hint(v-if="layer && !layer.shares.length") Nothing is shared here yet.

    ol.feed
      li.year(v-for="group in feed" :key="group.year")
        h2 {{ group.year }}
        template(v-for="(item, i) in group.items" :key="item.kind + i")
          article.story(v-if="item.kind === 'story'")
            h3 {{ item.title }}
            p(v-if="item.text") {{ item.text }}
            img(v-if="item.image" :src="item.image" :alt="item.title" loading="lazy")
            iframe(v-if="item.video" :src="item.video" :title="item.title" loading="lazy" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen)
          button.link.shared(v-else-if="item.kind === 'shared'" type="button" @click="zoomTo(item.share)") {{ item.share.title || 'Places' }} ({{ item.share.places.length }})
          details.maps(v-else-if="item.kind === 'maps'" :open="Boolean(from || to) || group.year === latestMapsYear")
            summary Maps: {{ item.days.length }} {{ item.days.length === 1 ? 'day' : 'days' }}
            button.day(v-for="d in item.days.slice(0, shownDays[group.year] || 60)" :key="d[0]" type="button" @click="pickDay(d[0])") {{ d[0] }} ({{ d[1] || 'photos' }})
            button(v-if="item.days.length > (shownDays[group.year] || 60)" type="button" @click="shownDays[group.year] = (shownDays[group.year] || 60) + 60") Show more days

  .map(v-if="!step && me" ref="mapEl")
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import * as identity from '@netlify/identity'
import { parseExport, mergeVisits, mergePaths, splitPaths, uniqueHomes } from '../lib/timeline/parse.js'
import { buildSnapshot, isBounded } from '../lib/timeline/share.js'
import { isFlightLog, parseFlights, greatCircle, withoutLoggedFlights, parsePhotoIndex, mergePhotos, photoSpots, photoLines } from '../lib/timeline/extras.js'
import { buildFeed } from '../lib/timeline/feed.js'
import { story } from '../lib/timeline/story.js'

const API = '/.netlify/functions/timeline'
const emit = defineEmits(['enter'])

const ready = ref(false), busy = ref(false), status = ref(''), step = ref(''), inviteToken = ref('')
const email = ref(''), password = ref('')
const me = ref(null)
const view = ref('me')
const year = ref(''), from = ref(''), to = ref(''), routes = ref(true), center = ref(null), shownDays = reactive({})
const share = reactive({ title: '', level: 'friends', routes: false })
const index = ref({ years: [], months: [], homes: [] })
const visitsByYear = ref({})
const photosByYear = ref({})
const flights = ref([])
const shares = ref([])
const layer = ref(null)
const mapEl = ref(null)
const months = new Map()            // month -> paths, loaded on demand
let L, map, group

const latestMonth = computed(() => index.value.months[index.value.months.length - 1])
const isOwner = computed(() => Boolean(me.value?.roles.includes('owner')))
const years = computed(() => [...new Set([...index.value.years, ...(index.value.photoYears || []), ...flights.value.map(f => f.date.slice(0, 4))])].sort())
const photos = computed(() => Object.keys(photosByYear.value).sort().flatMap(y => photosByYear.value[y]))
const shownPhotos = computed(() => photos.value.filter(p => inRange(p[0])))
const shownFlights = computed(() => flights.value.filter(f => inRange(f.date)))
const visits = computed(() => Object.keys(visitsByYear.value).sort().flatMap(y => visitsByYear.value[y]))
const inRange = start => { const d = start.slice(0, 10); return (!from.value || d >= from.value) && (!to.value || d <= to.value) }
const shown = computed(() => visits.value.filter(v => inRange(v[0])))
const days = computed(() => {
  const count = new Map()
  for (const v of shown.value) count.set(v[0].slice(0, 10), (count.get(v[0].slice(0, 10)) || 0) + 1)
  // A day with only photos is a day too.
  for (const p of shownPhotos.value) if (!count.has(p[0].slice(0, 10))) count.set(p[0].slice(0, 10), 0)
  return [...count].sort(([a], [b]) => b.localeCompare(a))
})
// The panel list: hand-written entries, plus what this viewer may see from Maps.
// The owner's own view is newest first. Everyone else reads it oldest first.
const feed = computed(() => {
  const own = isOwner.value && !layer.value
  return buildFeed({
    story, days: own ? days.value : [], shares: layer.value?.shares || [], newestFirst: own,
    from: own ? from.value : '', to: own ? to.value : ''
  })
})
const latestMapsYear = computed(() => days.value[0]?.[0].slice(0, 4))
const draft = computed(() => ({
  title: share.title.trim(), level: share.level, routes: share.level === 'friends' && share.routes,
  from: from.value, to: to.value, ...(center.value ? { center: center.value, radiusKm: 0.15 } : {})
}))
const canShare = computed(() => draft.value.title && isBounded(draft.value))
const describe = s => (s.center ? 'one place' : '') + (s.from || s.to ? `${s.center ? ', ' : ''}${s.from || 'start'} to ${s.to || 'now'}` : '')

// ---- server ----
async function api(query, options) {
  const res = await fetch(`${API}?${query}`, { credentials: 'same-origin', ...options })
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Server error ${res.status}`)
  return res.json()
}
const put = (query, data) => api(query, { method: 'PUT', body: JSON.stringify(data) })

async function loadMonth(month) {
  if (!months.has(month)) months.set(month, index.value.months.includes(month) ? (await api(`part=paths-${month}`)) || [] : [])
  return months.get(month)
}
async function pathsBetween(a, b) {
  const wanted = index.value.months.filter(m => (!a || m >= a.slice(0, 7)) && (!b || m <= b.slice(0, 7)))
  return (await Promise.all(wanted.map(loadMonth))).flat()
}

async function loadOwner() {
  status.value = 'Loading your timeline...'
  index.value = (await api('part=index')) || { years: [], months: [], homes: [] }
  const loaded = await Promise.all(index.value.years.map(async y => [y, (await api(`part=visits-${y}`)) || []]))
  visitsByYear.value = Object.fromEntries(loaded)
  shares.value = (await api('part=shares')) || []
  flights.value = (await api('part=flights')) || []
  photosByYear.value = Object.fromEntries(await Promise.all((index.value.photoYears || []).map(async y => [y, (await api(`part=photos-${y}`)) || []])))
  status.value = !years.value.length ? 'No data yet. Import your Timeline file.'
    // Data saved by the first version has no trips without recorded points.
    : index.value.months.length && index.value.format !== 2 ? 'Import your Timeline file again to see every trip line.' : ''
}

async function snapshot(level) {
  const withRoutes = shares.value.filter(s => s.routes && s.level === 'friends')
  const paths = level === 'friends' ? (await Promise.all(withRoutes.map(s => pathsBetween(s.from, s.to)))).flat() : []
  // Two shares can cover the same month, so remove copies.
  return buildSnapshot(level, shares.value, visits.value, mergePaths([], paths), index.value.homes)
}
async function publish() {
  await put('layer=public', await snapshot('public'))
  await put('layer=friends', await snapshot('friends'))
  await put('part=shares', shares.value)
}

async function run(message, work) {
  busy.value = true
  status.value = message
  try {
    await work()
    if (status.value === message) status.value = ''
  } catch (e) {
    status.value = e.message
  } finally {
    busy.value = false
  }
}

function importFile(event) {
  const file = event.target.files[0]
  event.target.value = ''
  if (!file) return
  run('Reading the file...', async () => {
    const text = await file.text()
    if (/\.csv$/i.test(file.name)) return importPhotos(parsePhotoIndex(text))
    const json = JSON.parse(text)
    if (isFlightLog(json)) return importFlights(parseFlights(json))
    const data = parseExport(json)
    const newYears = Object.keys(data.visitsByYear), newMonths = Object.keys(data.pathsByMonth)
    if (!newYears.length && !newMonths.length) throw new Error('No visits or routes found in this file.')
    for (const y of newYears) {
      status.value = `Saving visits for ${y}...`
      const merged = mergeVisits(visitsByYear.value[y] || [], data.visitsByYear[y])
      await put(`part=visits-${y}`, merged)
      visitsByYear.value = { ...visitsByYear.value, [y]: merged }
    }
    for (const [i, m] of newMonths.entries()) {
      status.value = `Saving routes, ${i + 1} of ${newMonths.length}...`
      const merged = mergePaths(await loadMonth(m), data.pathsByMonth[m])
      await put(`part=paths-${m}`, merged)
      months.set(m, merged)
    }
    index.value = {
      ...index.value,
      years: [...new Set([...index.value.years, ...newYears])].sort(),
      months: [...new Set([...index.value.months, ...newMonths])].sort(),
      homes: uniqueHomes([...index.value.homes, ...data.homes]),
      format: 2
    }
    await put('part=index', index.value)
    await publish()
    status.value = 'Import complete.' + (index.value.homes.length ? '' : ' The file has no home or work label. Check each preview before you share.')
  })
}

// The log is the whole list, so a new import replaces the old one.
async function importFlights(list) {
  if (!list.length) throw new Error('No flights found in this file.')
  status.value = 'Saving flights...'
  await put('part=flights', list)
  flights.value = list
  status.value = `${list.length} flights imported.`
}
async function importPhotos(byYear) {
  const newYears = Object.keys(byYear)
  if (!newYears.length) throw new Error('No photos with a place found in this file.')
  for (const y of newYears) {
    status.value = `Saving photo places for ${y}...`
    const merged = mergePhotos(photosByYear.value[y] || [], byYear[y])
    await put(`part=photos-${y}`, merged)
    photosByYear.value = { ...photosByYear.value, [y]: merged }
  }
  index.value = { ...index.value, photoYears: [...new Set([...(index.value.photoYears || []), ...newYears])].sort() }
  await put('part=index', index.value)
  status.value = `${newYears.reduce((n, y) => n + byYear[y].length, 0)} photo places imported.`
}

function addShare() {
  run('Sharing...', async () => {
    const before = shares.value
    shares.value = [...before, { id: Date.now().toString(36), ...draft.value }]
    try { await publish() } catch (e) { shares.value = before; throw e }
    share.title = ''
    center.value = null
    status.value = 'Shared. Use "View as" to check what people see.'
  })
}
function removeShare(id) {
  run('Removing...', async () => {
    const before = shares.value
    shares.value = before.filter(s => s.id !== id)
    try { await publish() } catch (e) { shares.value = before; throw e }
  })
}
function deleteAll() {
  if (!window.confirm('Delete all timeline data and shares from this site? Your own files stay.')) return
  run('Deleting...', async () => {
    await api('', { method: 'DELETE' })
    months.clear()
    visitsByYear.value = {}
    photosByYear.value = {}
    flights.value = []
    shares.value = []
    index.value = { years: [], months: [], homes: [] }
    status.value = 'All stored data is deleted.'
  })
}
const pickYear = () => { from.value = year.value ? `${year.value}-01-01` : ''; to.value = year.value ? `${year.value}-12-31` : '' }
const pickDay = day => { year.value = ''; from.value = to.value = day; routes.value = true }

// ---- map ----
const clock = s => s.slice(11, 16)
const node = (tag, text) => { const e = document.createElement(tag); if (text) e.textContent = text; return e }
const dot = (at, radius, colour) => L.circleMarker(at, { radius, weight: 1, color: '#fff', fillColor: colour, fillOpacity: 0.85 })
function lines(list, guess) {
  const style = { color: '#7627d0', weight: guess ? 2 : 3, opacity: guess ? 0.55 : 0.7, dashArray: guess ? '4 8' : null, interactive: false }
  // Batches draw much faster than one layer for each route.
  for (let i = 0; i < list.length; i += 200) L.polyline(list.slice(i, i + 200), style).addTo(group)
}
function fit(points) {
  const bounds = L.latLngBounds(points)
  // No animation: Leaflet ignores a new fit while it animates the last one.
  if (bounds.isValid()) map.fitBounds(bounds.pad(0.1), { maxZoom: 15, animate: false })
}
const zoomTo = s => fit([...s.places.map(p => [p.lat, p.lon]), ...s.routes.flat(), ...(s.links || []).flat()])

let drawing = 0
async function draw() {
  if (!map) return
  const turn = ++drawing
  if (layer.value) {
    group.clearLayers()
    for (const s of layer.value.shares) {
      lines(s.links || [], true)
      lines(s.routes)
      for (const p of s.places) {
        const box = node('div')
        box.append(node('b', s.title || 'Place'), node('div', p.when + (p.days > 1 ? `, ${p.days} days` : '')))
        dot([p.lat, p.lon], 7, '#18d08b').bindPopup(box).addTo(group)
      }
    }
    fit(layer.value.shares.flatMap(s => s.places.map(p => [p.lat, p.lon])))
    return
  }
  // Routes for the dates in view. With no dates, the latest month.
  let paths = []
  if (isOwner.value && routes.value) {
    if (from.value || to.value) paths = (await pathsBetween(from.value, to.value)).filter(p => inRange(p[0]))
    else if (latestMonth.value) paths = await loadMonth(latestMonth.value)
  }
  if (turn !== drawing) return
  group.clearLayers()
  if (!isOwner.value) return
  const { solid, dashed } = splitPaths(withoutLoggedFlights(paths, shownFlights.value))
  lines(dashed, true)
  lines(solid)
  if (routes.value && (from.value || to.value)) lines(photoLines(shownPhotos.value, paths), true)
  const arcs = routes.value ? shownFlights.value.map(f => ({ flight: f, points: greatCircle(f.from, f.to) })) : []
  for (const { flight, points } of arcs) {
    const box = node('div')
    box.append(node('b', `${flight.fromCode} to ${flight.toCode}`), node('div', `${flight.date} ${flight.name}`), node('div', 'Shortest path, not the path flown.'))
    L.polyline(points, { color: '#2aa9e0', weight: 2, opacity: 0.8 }).bindPopup(box).addTo(group)
  }
  const spots = photoSpots(shownPhotos.value)
  for (const s of spots) {
    const box = node('div')
    const seen = [...s.days].sort()
    box.append(node('b', `${s.count} photo${s.count === 1 ? '' : 's'}`), node('div', seen.length > 1 ? `${seen[0]} to ${seen[seen.length - 1]}` : seen[0]))
    dot(s.at, 4, '#f5c518').bindPopup(box).addTo(group)
  }
  const places = new Map()
  for (const v of shown.value) {
    const key = v[2].toFixed(4) + ',' + v[3].toFixed(4)
    if (!places.has(key)) places.set(key, { at: [v[2], v[3]], visits: [], kind: 0 })
    const p = places.get(key)
    p.visits.push(v)
    p.kind ||= v[4]
  }
  for (const p of places.values()) {
    const popup = () => {
      const box = node('div')
      box.append(node('b', `${p.kind === 1 ? 'Home' : p.kind === 2 ? 'Work' : 'Place'}: ${p.visits.length} visit${p.visits.length === 1 ? '' : 's'}`))
      for (const v of p.visits.slice(-10).reverse()) box.append(node('div', `${v[0].slice(0, 10)}  ${clock(v[0])} to ${clock(v[1])}`))
      if (!p.kind) {
        const button = node('button', 'Share this place')
        button.onclick = () => { center.value = p.at; map.closePopup() }
        box.append(button)
      }
      return box
    }
    dot(p.at, Math.min(14, 4 + Math.log2(p.visits.length) * 1.5), p.kind ? '#ff5600' : '#7627d0').bindPopup(popup).addTo(group)
  }
  fit([...[...places.values()].map(p => p.at), ...paths.flatMap(p => p[1]), ...spots.map(s => s.at), ...arcs.flatMap(a => a.points)])
}

// Picks what to show: the owner's own data, or one shared layer.
async function refresh() {
  try {
    if (isOwner.value) layer.value = view.value === 'me' ? null : await snapshot(view.value)
    else {
      const friend = me.value?.roles.includes('friend')
      layer.value = await api(`layer=${friend ? 'friends' : 'public'}`)
    }
  } catch (e) {
    status.value = e.message
    layer.value = { shares: [] }
  }
  await draw()
}

// ---- account ----
async function start() {
  me.value = null
  const user = await identity.getUser().catch(() => null)
  if (user) me.value = await api('me').catch(() => null)
  ready.value = true
  if (user && !me.value) status.value = 'Sign-in did not work. Try again.'
  // Load no map and no data until the sign-in is complete.
  if (!me.value || step.value) return
  emit('enter')
  await nextTick()
  await makeMap()
  if (isOwner.value) await run('Loading your timeline...', loadOwner)
  else if (!me.value.roles.includes('friend')) status.value = 'This account has no role yet. You see what any account can see.'
  await refresh()
}
const authError = e => (e.name === 'MissingIdentityError' ? 'Netlify Identity is not turned on for this site.' : e.message)
async function signIn() {
  status.value = 'Signing in...'
  try {
    await identity.login(email.value, password.value)
    password.value = status.value = ''
    await start()
  } catch (e) { status.value = authError(e) }
}
async function signOut() {
  await identity.logout().catch(() => {})
  // A full reload removes private data from memory.
  window.location.reload()
}
async function recover() {
  if (!email.value) { status.value = 'Type your email first.'; return }
  try {
    await identity.requestPasswordRecovery(email.value)
    status.value = 'Check your email for a reset link.'
  } catch (e) { status.value = authError(e) }
}
async function setPassword() {
  try {
    if (step.value === 'invite') await identity.acceptInvite(inviteToken.value, password.value)
    else await identity.updateUser({ password: password.value })
    password.value = step.value = status.value = ''
    await start()
  } catch (e) { status.value = authError(e) }
}

watch([from, to, routes, visits, index, photos, flights], () => { if (!layer.value) draw() })
watch(view, refresh)

async function makeMap() {
  L = (await import('leaflet')).default
  map = L.map(mapEl.value, { preferCanvas: true }).setView([39.7, -105], 5)
  const street = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' })
  const satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Esri' })
  street.addTo(map)
  L.control.layers({ Street: street, Satellite: satellite }).addTo(map)
  group = L.layerGroup().addTo(map)
}

onMounted(async () => {
  try {
    const result = await identity.handleAuthCallback()
    if (result?.type === 'invite') { step.value = 'invite'; inviteToken.value = result.token }
    if (result?.type === 'recovery') step.value = 'recovery'
  } catch (e) { status.value = authError(e) }
  await start()
})
</script>

<style lang="sass">
.timeline-app
  display: flex
  height: 100vh
  color: white
  text-align: left

  &.locked
    align-items: center
    justify-content: center

  .gate
    box-sizing: border-box
    width: 100%
    max-width: 320px
    padding: 16px

  .side
    box-sizing: border-box
    flex: none
    width: 360px
    padding: 16px
    overflow-y: auto

  .map
    flex: 1
    min-width: 0
    min-height: 0

  h1
    font-family: 'Nixie One', sans-serif
    margin: 8px 0

  a.back
    color: white

  summary
    cursor: pointer
    margin: 10px 0

  .filters
    display: grid
    grid-template-columns: 1fr 1fr
    column-gap: 8px

    label:first-child
      grid-column: 1 / -1

  .feed
    list-style: none
    margin: 16px 0 0
    padding: 0

  .year
    border-left: 2px solid #7627d0
    padding: 0 0 8px 12px

    h2
      font-family: 'Nixie One', sans-serif
      font-size: 1.1rem

  .story
    margin: 8px 0 12px

    h3
      font-size: 0.95rem

    p
      font-size: 0.85rem
      opacity: 0.8

    img, iframe
      display: block
      width: 100%
      margin-top: 6px
      border-radius: 4px

    iframe
      aspect-ratio: 16 / 9

  button.shared
    display: block
    margin: 6px 0

  label, fieldset, form, .account
    display: block
    margin: 10px 0

  label.row
    display: flex
    gap: 8px

  input:not([type=checkbox]), select
    box-sizing: border-box
    display: block
    width: 100%
    margin: 4px 0
    padding: 6px
    color: white
    background: #1d1229
    border: 1px solid #555
    border-radius: 4px

  button
    margin: 4px 6px 4px 0
    padding: 6px 12px
    background: #7627d0
    border-radius: 4px

    &:disabled
      opacity: 0.4

  button.link
    background: none
    padding: 0
    text-decoration: underline
    text-align: left

  button.day
    display: block
    width: 100%
    background: none
    text-align: left
    border-bottom: 1px solid #333

  fieldset
    border: 1px solid #444
    padding: 8px

  .shares
    list-style: none
    padding: 0

    li
      margin: 6px 0

  .hint, .status
    opacity: 0.75
    font-size: 0.9rem

  .danger
    margin-top: 20px
    color: #ff8a65

  .leaflet-popup-content
    color: #111

    button
      color: white

  @media (max-width: 800px)
    flex-direction: column

    .side
      width: 100%
      max-height: 60vh
</style>

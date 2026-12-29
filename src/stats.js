export const months =
  'January February March April May June July August September October November December'.split(' ')
export const count = (n) => n.toLocaleString('en-US')
export function dateParts(input) {
  const m = /^(\d{4})[:-](\d\d)[:-](\d\d)(?:[ T](\d\d):(\d\d)(?::(\d\d))?)?/.exec(String(input).trim())
  if (!m) return {}
  const [year, month, day, hour, minute, second] = m.slice(1).map(Number)
  const dt = new Date(Date.UTC(year, month - 1, day))
  if (
    year < 1800 ||
    year > 2200 ||
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() + 1 !== month ||
    dt.getUTCDate() !== day
  )
    return {}
  const validClock = hour < 24 && minute < 60 && !(second > 59)
  return {
    year,
    month,
    day,
    clock: validClock ? m.slice(4, 7).filter(Boolean).join(':') : null,
    date: m.slice(1, 4).join('-'),
    hour: validClock ? hour : null,
  }
}
const positive = (n) => (Number.isFinite(+n) && +n > 0 ? +n : null)
const label = (s) =>
  typeof s === 'string'
    ? s
        .replace(/[\x00-\x1F]/g, '')
        .trim()
        .slice(0, 90)
    : ''
export function normalize(meta = {}) {
  let capture = dateParts(meta.DateTimeOriginal)
  if (!capture.date) capture = dateParts(meta.CreateDate)
  let lat = meta.latitude,
    lon = meta.longitude
  const gps =
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180 &&
    (lat || lon)
      ? [lon, lat]
      : null
  return {
    ...capture,
    camera: label(meta.Model),
    lens: label(meta.LensModel),
    iso: positive(meta.ISO),
    focal: positive(meta.FocalLength),
    equiv: positive(meta.FocalLengthIn35mmFormat),
    aperture: positive(meta.FNumber),
    speed: positive(meta.ExposureTime),
    gps,
  }
}
export const shutter = (s) =>
  s >= 0.4 ? +s.toFixed(3) + ' s' : s > 0 ? '1/' + Math.round(1 / s) + ' s' : ''
export const mode = (rows, fn) => {
  const buckets = new Map()
  for (const row of rows) {
    const v = fn(row)
    if (v !== null && v !== undefined && v !== '') buckets.set(v, (buckets.get(v) || 0) + 1)
  }
  return [...buckets.entries()].sort(
    (a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'en', { numeric: true }),
  )
}
export const asHex = (color) =>
  '#' +
  color
    .map((c) => Math.round(c).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()
// Equal-weight thumbnails keep a single high-resolution file from dominating a collection.
export function samples(rgba) {
  const bins = new Map()
  for (let n = 0; n < rgba.length; n += 4) {
    const [r, g, b, a] = [rgba[n], rgba[n + 1], rgba[n + 2], rgba[n + 3]]
    if (a < 96) continue
    const key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5)
    const bin = bins.get(key) || [0, 0, 0, 0]
    bin[0] += r
    bin[1] += g
    bin[2] += b
    bin[3]++
    bins.set(key, bin)
  }
  return [...bins.values()]
    .sort((a, b) => b[3] - a[3])
    .slice(0, 18)
    .map(([r, g, b, n]) => [r / n, g / n, b / n, n])
}
export function palette(rows, n = 6) {
  const bins = new Map()
  for (const row of rows) {
    const mass = row.colors.reduce((a, b) => a + b[3], 0)
    for (const [r, g, b, weight] of row.colors) {
      const key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5)
      const c = bins.get(key) || [0, 0, 0, 0],
        w = weight / mass
      c[0] += r * w
      c[1] += g * w
      c[2] += b * w
      c[3] += w
      bins.set(key, c)
    }
  }
  let points = [...bins.values()]
    .map(([r, g, b, w]) => [r / w, g / w, b / w, w])
    .sort((a, b) => b[3] - a[3])
  const result = []
  while (points.length && result.length < n) {
    const color = points.shift()
    result.push(color.slice(0, 3))
    points = points.filter(([r, g, b]) => Math.hypot(color[0] - r, color[1] - g, color[2] - b) > 49)
  }
  const brightness = (c) => 0.21 * c[0] + 0.72 * c[1] + 0.07 * c[2]
  return result.sort((a, b) => brightness(a) - brightness(b)).map(asHex)
}
export const gearValues = {
  camera: (r) => r.camera,
  lens: (r) => r.lens,
  focal: (r) => (r.focal ? +r.focal.toFixed(1) + ' mm' : null),
  aperture: (r) => (r.aperture ? 'ƒ/' + +r.aperture.toFixed(1) : null),
  speed: (r) => shutter(r.speed),
  iso: (r) => (r.iso ? 'ISO ' + r.iso : null),
}
export function stats(rows) {
  const monthly = Array(12).fill(0),
    hours = Array(24).fill(0)
  for (const r of rows) {
    if (r.month) monthly[r.month - 1]++
    if (Number.isInteger(r.hour)) hours[r.hour]++
  }
  const gear = Object.fromEntries(Object.entries(gearValues).map(([key, fn]) => [key, mode(rows, fn)]))
  const dated = monthly.reduce((a, b) => a + b, 0),
    timed = hours.reduce((a, b) => a + b, 0)
  const peak = (arr) => arr.indexOf(Math.max(...arr))
  return {
    total: rows.length,
    days: new Set(rows.map((r) => r.date).filter(Boolean)).size,
    monthly,
    hours,
    dated,
    timed,
    month: dated ? peak(monthly) : null,
    hour: timed ? peak(hours) : null,
    gear,
    colors: palette(rows),
    places: rows.filter((r) => r.gps),
    landscape: rows.filter((r) => r.w > r.h).length,
    portrait: rows.filter((r) => r.w < r.h).length,
    square: rows.filter((r) => r.w === r.h).length,
  }
}
export const hourText = (n) => String(n).padStart(2, '0') + ':00'
export function pick(rows, year) {
  return year === 'all'
    ? rows
    : rows.filter((r) => (year === 'unknown' ? !r.year : r.year === Number(year)))
}

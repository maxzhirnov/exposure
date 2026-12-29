import { icon, esc, btn, two, round, renderHeader } from './ui.js'
import { months, count, stats, hourText, shutter, mode, palette } from './stats.js'
import { feature } from 'topojson-client'
import countries from 'world-atlas/countries-110m.json'

function chart(values, labels, unit) {
  const max = Math.max(...values)
  return (
    '<div class="chart">' +
    values
      .map(
        (v, i) =>
          `<div class="column ${v === max ? 'peak' : ''}" title="${labels[i]} · ${v} ${unit}"><span>${v ? Intl.NumberFormat('en', { notation: 'compact' }).format(v) : ''}</span><div style="height:${Math.max(1, (100 * v) / max)}%"></div><small>${labels.length === 24 && i % 3 ? '' : labels[i].split(':')[0].slice(0, 3)}</small></div>`,
      )
      .join('') +
    '</div>'
  )
}
export function paintMap(rows) {
  const c = document.querySelector('#map')
  if (!c) return
  const ctx = c.getContext('2d')
  const coords = ([lon, lat]) => [(lon + 180) * 4, (90 - lat) * 4]
  ctx.strokeStyle = '#f8f6ef'
  ctx.fillStyle = '#d5d2c8'
  ctx.lineWidth = 1.5
  for (const item of feature(countries, countries.objects.countries).features) {
    const polygons =
      item.geometry.type === 'Polygon' ? [item.geometry.coordinates] : item.geometry.coordinates
    for (const polygon of polygons) {
      ctx.beginPath()
      for (const ring of polygon) {
        ring.forEach((point, i) => ctx[i ? 'lineTo' : 'moveTo'](...coords(point)))
        ctx.closePath()
      }
      ctx.fill('evenodd')
      ctx.stroke()
    }
  }
  ctx.fillStyle = '#f0552b'
  for (const { gps } of rows) {
    if (!gps) continue
    ctx.beginPath()
    ctx.arc(...coords(gps), 8, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
}
export function swatches(colors) {
  return `<div class="swatches">${colors.map((c) => `<button data-act="color" data-value="${c}" title="Copy ${c}"><i style="background:${c}"></i><span>${c}</span></button>`).join('')}</div>`
}
function barList(entries) {
  const max = entries[0][1]
  return entries
    .slice(0, 6)
    .map(
      ([key, v]) =>
        `<div class="bar"><span class="between"><span>${esc(key)}</span><strong>${count(v)}</strong></span><i style="width:${(100 * v) / max}%"></i></div>`,
    )
    .join('')
}
export function item(row, active) {
  return `<button class="frame" data-act="detail" data-id="${row.id}" title="${esc(row.name)}"><img alt="${esc(row.name)}" src="${row.thumb}" loading="lazy">${active ? '<b>Cover</b>' : ''}</button>`
}
const metric = (value, label) => `<div><div class="metric">${esc(value)}</div><p>${label}</p></div>`
export function report({ all, rows, year, page, demo, errors, cover }) {
  const s = stats(rows)
  const years = [...new Set(all.map((r) => r.year).filter(Boolean))].sort((a, b) => b - a)
  const yrs = ['all', ...years, ...(all.some((r) => !r.year) && years.length ? ['unknown'] : [])]
  const title =
    year === 'all'
      ? years.length === 1 && s.dated === s.total
        ? years[0]
        : 'All photos'
      : year === 'unknown'
        ? 'Undated'
        : year
  const intro = demo ? 'Demo · Illustrative photos and EXIF' : 'Local session'
  return `${renderHeader(true)}<main class="wrap report">
 <div class="between title-row"><div><div class="eyebrow"><span class="spark"></span>${intro}</div>
 <h2>${title}<em>.</em></h2></div>
 <div class="actions">
 ${yrs.length > 1 ? `<select aria-label="Select year" id="year">${yrs.map((v) => `<option value="${v}" ${String(v) === year ? 'selected' : ''}>${v === 'all' ? 'All photos' : v === 'unknown' ? 'Undated' : v}</option>`).join('')}</select>` : ''}
 ${btn('choose', demo ? 'Use my photos' : 'Add photos', 'add', 'outline')}
 ${btn('story', 'Create Wrapped', 'wrap', 'primary')}</div></div>
 <div class="tabs">${['Overview', 'Photos'].map((v, i) => `<button data-act="tab" data-page="${i}" aria-pressed="${page === i}">${icon(i ? 'grid' : 'stats')}${v}${i ? ' · ' + count(s.total) : ''}</button>`).join('')}
 ${errors.length ? btn('errors', errors.length + ' skipped', '', 'attention') : ''}</div>
 ${page ? '<div id="library"></div>' : overview(rows, s, cover)}
 </main><footer class="wrap">${btn('privacy', 'On this device only', 'lock')}${btn('credits', 'Credits & methods')}</footer>`
}
function overview(rows, s, cover) {
  const ordered = [cover, ...rows.filter((r) => r !== cover)]
  const size = Math.min(rows.length, 7)
  const images = Array.from({ length: size }, (_, i) => ordered[Math.floor((i * rows.length) / size)])
  const gearLabels = {
    camera: 'Camera',
    lens: 'Lens',
    focal: 'Focal length',
    speed: 'Shutter speed',
    aperture: 'Aperture',
    iso: 'ISO',
  }
  const gear = Object.entries(s.gear).filter(([, data]) => data.length)
  const byYear = mode(rows, (r) => r.year).sort(([a], [b]) => a - b)
  return `<div class="reel">${images.map((r) => item(r, r === cover)).join('')}</div>
 <div class="metrics">
 ${metric(count(s.total), 'Photos')}
 ${s.days ? metric(count(s.days), 'Days shooting') : metric(count(s.portrait), 'Portrait frames')}
 ${s.month !== null ? metric(months[s.month], 'Busiest month') : metric(count(s.landscape), 'Landscape frames')}
 ${s.hour !== null ? metric(hourText(s.hour), 'Peak hour') : metric(count(s.square), 'Square frames')}
 </div>
 ${s.dated < s.total ? `<p class="note">${count(s.total - s.dated)} ${s.total - s.dated === 1 ? 'photo has' : 'photos have'} no capture date. Dated charts exclude these files. Colors and composition include them.</p>` : ''}
 <section class="spread">
 <article><div class="eyebrow">01 / Rhythm</div><h3>${s.dated ? 'Behind the shutter' : 'How you frame'}</h3>
 ${
   s.dated
     ? chart(s.monthly, months, 'shots') + `<p>Shots by month · ${count(s.dated)} dated frames</p>`
     : barList(
         [
           ['Landscape', s.landscape],
           ['Portrait', s.portrait],
           ['Square', s.square],
         ].sort((a, b) => b[1] - a[1]),
       )
 }
 </article>
 <article><div class="eyebrow">02 / Light</div><h3>${s.timed ? 'Time of day' : 'Color study'}</h3>
 ${
   s.timed
     ? chart(
         s.hours,
         Array.from({ length: 24 }, (_, i) => hourText(i)),
         'shots',
       ) + `<p>Clock time in the file · ${count(s.timed)} frames</p>`
     : swatches(s.colors) + '<p>Based on the pixels in your photos.</p>'
 }
 </article></section>
 ${s.timed ? `<section class="wide"><div class="eyebrow">03 / Color study</div><h3>Your palette</h3>${swatches(s.colors)}<p>Each image has the same weight. Select a color to copy its hex code.</p></section>` : ''}
 ${
   byYear.length > 1
     ? `<section class="wide"><h3>Through the years</h3>${byYear
         .map(([year, n]) => {
           const batch = rows.filter((r) => r.year === year)
           return `<div class="evolution"><span>${year} · ${n} ${n === 1 ? 'photo' : 'photos'}</span>${swatches(palette(batch))}<span>${esc(mode(batch, (r) => r.camera)[0]?.[0] || '')}</span></div>`
         })
         .join('')}</section>`
     : ''
 }
 <section class="wide"><div class="eyebrow">Equipment & settings</div><h3>In your camera bag</h3>
 ${gear.length ? `<div class="gears">${gear.map(([id, data]) => `<div><strong>${gearLabels[id]}</strong><p>Top ${Math.min(data.length, 6)} · ${count(data.reduce((n, [, v]) => n + v, 0))} frames with data</p>${barList(data)}</div>`).join('')}</div>` : '<p>These images have no readable camera settings. Try original files from your camera or phone.</p>'}</section>
 <section class="wide"><div class="eyebrow">Locations</div><h3>Your world</h3>
 ${s.places.length ? `<p>${count(s.places.length)} geotagged photos · Only shown here. Location data stays out of Wrapped.</p><canvas id="map" width="1440" height="720" aria-label="World map showing photo locations"></canvas>` : '<p>No location tags found. Photos without GPS stay off the map.</p>'}</section>
 <div class="actions end">${btn('story', 'Create Wrapped', 'wrap', 'primary')}${btn('tab', 'Browse photos', 'grid', 'outline')}</div>`
}
export function detail(row, cover, inDemo = false) {
  const fields = [
    ['Taken', row.date ? [row.date, row.clock || ''].join(' · ').replace(/ · $/, '') : 'Unknown'],
    ['Camera', row.camera],
    ['Lens', row.lens],
    ['Focal length', row.focal ? row.focal + ' mm' : ''],
    ['Aperture', row.aperture ? 'ƒ/' + row.aperture : ''],
    ['Shutter', shutter(row.speed)],
    ['ISO', row.iso],
    ['Dimensions', row.w + ' × ' + row.h],
  ]
  return `<div class="details"><img class="detail-img" src="${row.thumb}" alt=""><div><p class="mono">${inDemo ? 'Illustrative EXIF' : 'Photo details'}</p><h3>${esc(row.name)}</h3>
 ${fields
   .filter(([, v]) => v)
   .map(([k, v]) => `<div class="between field"><span>${k}</span><b>${esc(v)}</b></div>`)
   .join('')}
 ${swatches(palette([row], 5))}
 <div class="actions">${inDemo ? btn('demo', 'Explore demo', 'arrow', 'primary small') : btn('cover', cover === row ? 'Cover photo' : 'Use as cover', 'check', 'primary small') + btn('remove', 'Remove', 'trash', 'outline small')}</div></div></div>`
}

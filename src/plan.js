import { stats, gearValues } from './stats.js'
export function highlight(s) {
  return ['focal', 'camera', 'lens', 'aperture', 'iso', 'speed'].find((k) => s.gear[k].length)
}
export function pages(rows, s = stats(rows)) {
  const gear = s.gear
  const years = new Set(rows.map((r) => r.year))
  const single = years.size === 1 && s.dated === s.total
  return [
    { kind: 'cover', label: 'Cover', year: single ? String(rows[0].year) : 'In focus' },
    { kind: 'volume', label: 'Frames' },
    ...(s.dated ? [{ kind: 'month', label: 'Busiest month' }] : []),
    ...(s.timed ? [{ kind: 'time', label: 'Light' }] : []),
    ...(gear.focal.length ||
    gear.camera.length ||
    gear.aperture.length ||
    gear.iso.length ||
    gear.lens.length ||
    gear.speed.length
      ? [{ kind: 'gear', label: 'Equipment' }]
      : []),
    ...(s.colors.length ? [{ kind: 'colors', label: 'Palette' }] : []),
    { kind: 'end', label: 'Final frame' },
  ]
}

export function initialImages(rows, cover, list, s = stats(rows)) {
  const start = rows.indexOf(cover)
  const source = [...rows.slice(start), ...rows.slice(0, start)]
  const key = highlight(s)
  const match = {
    month: (r) => r.month === s.month + 1,
    time: (r) => r.hour === s.hour,
    gear: (r) => gearValues[key](r) === s.gear[key][0][0],
  }
  const used = new Set()
  return list.map(({ kind }, i) => {
    const offset = Math.floor((i * source.length) / list.length)
    const choices = [...source.slice(offset), ...source.slice(0, offset)]
    const eligible = match[kind] ? choices.filter(match[kind]) : choices
    const picture = eligible.find((r) => !used.has(r)) || eligible[0] || choices[0]
    used.add(picture)
    return picture
  })
}

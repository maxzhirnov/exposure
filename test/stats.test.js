import { test } from 'node:test'
import assert from 'node:assert/strict'
import exifr from 'exifr'
import { shot } from './fixtures.js'
import { normalize, dateParts, stats, shutter, samples, palette, pick } from '../src/stats.js'
import { pages, initialImages } from '../src/plan.js'

const row = (meta = {}) => ({ ...normalize(meta), colors: [[150, 40, 30, 1]], w: 400, h: 300 })
test('actual JPEG metadata survives EXIF extraction', async () => {
  const raw = await exifr.parse(shot(), { reviveValues: false, translateValues: false })
  const d = normalize(raw)
  assert.equal(d.clock, '17:25:00')
  assert.equal(d.camera, 'Example Camera')
  assert.deepEqual(d.gps, [-8.5, 45])
  assert.equal(d.aperture, 2.8)
  assert.equal(d.lens, 'Demo Lens')
  assert.equal(d.iso, 200)
  assert.equal(d.focal, 35)
  assert.equal(shutter(d.speed), '1/250 s')
})
test('the calendar uses the camera clock, even near midnight', () => {
  assert.deepEqual(dateParts('2023:02:29 01:00:00'), {})
  assert.equal(dateParts('2024:02:29 00:01:00+09:00').hour, 0)
  assert.equal(dateParts('2024-01-31').hour, null)
  assert.equal(dateParts('2024:01:31 25:10:00').hour, null)
  assert.equal(
    normalize({ DateTimeOriginal: '0000:00:00', CreateDate: '2024:12:31' }).date,
    '2024-12-31',
  )
  assert.equal(normalize({ ModifyDate: '2024:12:31' }).date, undefined)
})
test('invalid EXIF fields cannot create fake places or equipment', () => {
  assert.equal(row({ latitude: 92, longitude: 10 }).gps, null)
  assert.equal(row({ latitude: 0, longitude: 0 }).gps, null)
  assert.equal(row({ ISO: Infinity }).iso, null)
  assert.equal(row({ FocalLength: -1 }).focal, null)
  assert.equal(shutter(0.8), '0.8 s')
})
test('missing dates stay out of dated charts and year filters', () => {
  const rows = [
    row(),
    row({ DateTimeOriginal: '2026:03:01 00:00:01' }),
    row({ DateTimeOriginal: '2026:03:01 00:05:59' }),
    row({ DateTimeOriginal: '2025:11:01' }),
  ]
  const s = stats(rows)
  assert.deepEqual([s.total, s.days, s.dated, s.timed, s.hour, s.month], [4, 2, 3, 2, 0, 2])
  assert.equal(pick(rows, '2026').length, 2)
  assert.equal(pick(rows, 'unknown').length, 1)
  assert.equal(pick(rows, 'all').length, 4)
  assert.equal(pages(rows)[0].year, 'In focus')
  assert.equal(pages(pick(rows, '2026'))[0].year, '2026')
})
test('absent tags skip unsupported Wrapped cards', () => {
  assert.deepEqual(
    pages([row()]).map((p) => p.kind),
    ['cover', 'volume', 'colors', 'end'],
  )
  assert.equal(stats([row()]).hour, null)
  assert.equal(stats([row()]).month, null)
})
test('palette skips transparent pixels, merges close tones and weights images equally', () => {
  assert.deepEqual(samples([0, 5, 8, 0]), [])
  assert.deepEqual(
    palette(
      [
        {
          colors: [
            [1, 0, 0, 10000],
            [255, 0, 0, 1],
          ],
        },
        { colors: [[110, 150, 240, 1]] },
      ],
      1,
    ),
    ['#6E96F0'],
  )
  assert.deepEqual(
    palette([
      {
        colors: [
          [31, 0, 0, 2],
          [34, 0, 0, 1],
        ],
      },
    ]),
    ['#1F0000'],
  )
})
test('the selected cover and featured settings drive the automatic photo choices', () => {
  const rows = [
    row({ DateTimeOriginal: '2025:01:01 07:10', FocalLength: 85 }),
    row({ DateTimeOriginal: '2025:07:01 18:20', FocalLength: 35 }),
    row({ DateTimeOriginal: '2025:07:02 18:40', FocalLength: 35 }),
  ]
  const list = pages(rows),
    pictures = initialImages(rows, rows[0], list)
  const get = (k) => pictures[list.findIndex((p) => p.kind === k)]
  assert.equal(get('cover'), rows[0])
  assert.equal(get('gear').focal, 35)
  assert.equal(get('month').month, 7)
  assert.equal(get('time').hour, 18)
  assert.equal(list.length, 7)
})

import exifr from 'exifr'
import { normalize, samples } from './stats.js'
export const supported = /\.(jpe?g|jfif|heic|heif|avif|png|webp)$/i
let decoder
async function heic(file) {
  if (!decoder) {
    const packed = document.getElementById('heic-module').textContent.trim()
    const src = URL.createObjectURL(
      new Blob([Uint8Array.from(atob(packed), (x) => x.charCodeAt(0))], { type: 'text/javascript' }),
    )
    decoder = import(src).finally(() => URL.revokeObjectURL(src))
  }
  return (await decoder).heicTo({ blob: file, type: 'bitmap' })
}
export function image(url) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(Error('Unreadable image'))
    img.src = url
  })
}
export async function decode(file) {
  if (typeof file === 'string') return image(file)
  const tmp = URL.createObjectURL(file)
  try {
    return await image(tmp)
  } catch (err) {
    if (/\.hei[cf]$/i.test(file.name)) return await heic(file)
    throw err
  } finally {
    URL.revokeObjectURL(tmp)
  }
}
export function drawCover(ctx, img, x, y, w, h, crop = 0.5) {
  const sw = img.naturalWidth || img.width,
    sh = img.naturalHeight || img.height
  const scale = Math.max(w / sw, h / sh)
  ctx.drawImage(img, (sw - w / scale) * crop, (sh - h / scale) * crop, w / scale, h / scale, x, y, w, h)
}
export async function read(file, id, example) {
  let exif = example
  if (!example)
    try {
      exif =
        (await exifr.parse(file, {
          reviveValues: false,
          translateValues: false,
          ifd0: true,
          gps: true,
          exif: true,
          iptc: false,
          xmp: false,
          icc: false,
          thumbnail: false,
        })) || {}
    } catch {
      exif = {}
    }
  const img = await decode(file)
  try {
    const w = img.naturalWidth || img.width,
      h = img.naturalHeight || img.height
    if (!w || !h) throw Error('Missing dimensions')
    const canvas = document.createElement('canvas'),
      ctx = canvas.getContext('2d', { willReadFrequently: true })
    canvas.width = 36
    canvas.height = 36
    ctx.drawImage(img, 0, 0, 36, 36)
    const colors = samples(ctx.getImageData(0, 0, 36, 36).data)
    const meta = normalize(exif)
    const scale = Math.min(1, 320 / Math.max(w, h))
    canvas.width = Math.max(1, Math.round(w * scale))
    canvas.height = Math.max(1, Math.round(h * scale))
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.83))
    canvas.width = 1
    canvas.height = 1
    if (!blob) throw Error('Thumbnail unavailable')
    return {
      id,
      file,
      name: example ? example.name : file.name,
      w,
      h,
      thumb: URL.createObjectURL(blob),
      colors,
      ...meta,
    }
  } finally {
    img.close?.()
  }
}
export async function* walk(entry) {
  if (entry.isFile) {
    yield await new Promise((ok, fail) => entry.file(ok, fail))
    return
  }
  if (!entry.isDirectory) return
  const reader = entry.createReader()
  while (true) {
    const group = await new Promise((ok, fail) => reader.readEntries(ok, fail))
    if (!group.length) return
    for (const child of group) yield* walk(child)
  }
}
export const demoNames = [
  'Riomaggiore',
  'Cinquecento',
  'On the ferry',
  'Dolomites',
  'Salt water',
  'The last ferry',
  'Rain in Tokyo',
  'Alpine morning',
  'Pacific sunset',
  'Merzouga',
  'Café noir',
  'The coast road',
]
export function demoExif(i) {
  const places = [
    [9.74, 44.1],
    [12.5, 41.9],
    [14.2, 40.5],
    [12.1, 46.6],
    [9.6, 40.9],
    [14.25, 40.6],
    [139.7, 35.6],
    [-116.2, 51.4],
    [-118.4, 34.1],
    [-4, 31],
    [2.3, 48.8],
    [-19.1, 63.4],
  ]
  const dates = [
    '07:12 17:45',
    '07:11 14:31',
    '07:14 17:09',
    '02:23 07:25',
    '07:14 11:52',
    '07:13 19:37',
    '04:05 17:22',
    '01:10 08:53',
    '11:04 17:41',
    '09:04 06:35',
    '05:19 12:03',
    '10:24 16:25',
  ]
  const focal = [35, 50, 85, 35, 35, 50, 35, 24, 50, 85, 50, 35][i]
  return {
    name: demoNames[i],
    DateTimeOriginal: '2026:' + dates[i] + ':00',
    Model: i % 3 === 0 ? 'X100VI' : 'ILCE-7M4',
    LensModel: i % 3 === 0 ? 'Fujinon 23mm F2' : 'FE ' + focal + 'mm F1.8',
    FocalLength: i % 3 === 0 ? 23 : focal,
    FNumber: [5.6, 4, 2.8, 8, 4, 5.6][i % 6],
    ISO: [200, 100, 400, 800][i % 4],
    ExposureTime: 1 / [500, 250, 1000][i % 3],
    longitude: places[i][0],
    latitude: places[i][1],
  }
}

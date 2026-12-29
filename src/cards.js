import { highlight } from './plan.js'
import { months, hourText, count } from './stats.js'
import { decode, drawCover } from './read.js'
import { two } from './ui.js'

export async function makeCard({
  canvas,
  rows,
  s,
  list,
  index,
  pictures,
  crops,
  signature,
  dark,
  demo,
}) {
  await document.fonts.ready
  const page = list[index],
    photo = pictures[index]
  let image
  try {
    image = await decode(photo.file)
  } catch {
    image = await decode(photo.thumb)
  }
  try {
    const ctx = canvas.getContext('2d', { alpha: false })
    canvas.width = 1080
    canvas.height = 1920
    ctx.scale(3, 3)
    ctx.imageSmoothingQuality = 'high'
    const paper = dark ? '#191916' : '#faf7ed',
      ink = dark ? '#fff9e9' : '#1c1c19',
      red = dark ? '#ff7850' : '#e94d21',
      white = '#fffcf3'
    const rect = (x, y, w, h, color) => {
      ctx.fillStyle = color
      ctx.fillRect(x, y, w, h)
    }
    const text = (value, x, y, size, style = '400 Serif', color = ink, max = 310, align = 'left') => {
      ctx.fillStyle = color
      ctx.textAlign = align
      ctx.font = style.replace(' ', ' ' + size + 'px ')
      ctx.fillText(String(value), x, y, max)
    }
    const mono = (v, x, y, color = ink, max = 310, align = 'left') =>
      text(String(v).toUpperCase(), x, y, 9, '400 Mono', color, max, align)
    const photoAt = (x, y, w, h) => drawCover(ctx, image, x, y, w, h, crops[index])
    const bleed = ['cover', 'time', 'end'].includes(page.kind)
    const fg = bleed ? white : ink
    rect(0, 0, 360, 640, paper)
    if (bleed) {
      photoAt(0, 0, 360, 640)
      const g = ctx.createLinearGradient(0, 0, 0, 640)
      g.addColorStop(0, '#0e11117d')
      g.addColorStop(0.33, '#16191514')
      g.addColorStop(0.58, '#12100d28')
      g.addColorStop(1, '#0c0907da')
      rect(0, 0, 360, 640, g)
    }
    const foot = signature.trim() || 'Photography Wrapped'
    switch (page.kind) {
      case 'cover':
        text('Photography', 24, 409, 57, '400 Serif', fg)
        text('Wrapped', 23, 467, 74, 'italic Serif', fg)
        text(page.year, 23, 547, 91, '400 Serif', fg)
        break
      case 'volume':
        photoAt(22, 70, 316, 282)
        text(count(s.total), 20, 453, 111, '400 Serif')
        text(s.total === 1 ? 'frame.' : 'frames.', 23, 515, 74, 'italic Serif', red)
        mono(
          s.days
            ? count(s.days) +
                ' shooting ' +
                (s.days === 1 ? 'day' : 'days') +
                '  /  ' +
                s.dated +
                ' dated'
            : 'From my photo collection',
          24,
          554,
        )
        break
      case 'month':
        text(months[s.month], 21, 148, 80, 'italic Serif', red)
        text('My busiest month', 23, 182, 30)
        photoAt(23, 207, 314, 217)
        const max = Math.max(...s.monthly)
        s.monthly.forEach((v, i) => {
          const h = (78 * v) / max
          rect(24 + 26.4 * i, 524 - h, 20, Math.max(1, h), v === max ? red : ink)
          mono(months[i][0], 34 + 26.4 * i, 541, ink, 16, 'center')
        })
        mono(count(max) + ' of ' + count(s.dated) + ' dated shots', 23, 563)
        break
      case 'time':
        text(hourText(s.hour), 20, 443, 110, '400 Serif', white)
        text('My favorite hour', 23, 493, 45, 'italic Serif', white)
        s.hours.forEach((v, i) => {
          const h = (48 * v) / Math.max(...s.hours)
          rect(24 + 13.05 * i, 555 - h, 9, Math.max(1, h), v === s.hours[s.hour] ? '#ff7041' : white)
        })
        mono('Midnight', 24, 569, white)
        mono('Noon', 182, 569, white, 64, 'center')
        mono('23:00', 334, 569, white, 55, 'right')
        break
      case 'gear': {
        const key = highlight(s)
        const [value, n] = s.gear[key][0]
        const desc = {
          focal: 'focal length',
          camera: 'camera',
          lens: 'lens',
          aperture: 'aperture',
          iso: 'ISO setting',
          speed: 'shutter speed',
        }[key]
        mono('Most used ' + desc, 23, 103)
        text(value, 20, 189, Math.max(30, Math.min(94, 690 / value.length)), '400 Serif', ink, 319)
        photoAt(23, 214, 314, 288)
        text(count(n) + (n === 1 ? ' frame' : ' frames'), 24, 553, 44, 'italic Serif', red)
        break
      }
      case 'colors': {
        text('My colors', 20, 132, 72, 'italic Serif')
        photoAt(23, 162, 314, 283)
        const step = 314 / s.colors.length
        s.colors.forEach((c, i) => {
          rect(23 + step * i, 461, step + 0.1, 72, c)
          text(c, 23 + step * (i + 0.5), 550, 8, '400 Mono', ink, step - 4, 'center')
        })
        break
      }
      case 'end':
        text('Until the', 24, 450, 59, '400 Serif', white)
        text('next frame.', 22, 518, 72, 'italic Serif', white)
        break
    }
    ctx.save()
    ctx.translate(33, 41)
    ctx.strokeStyle = fg
    ctx.lineWidth = 1.5
    for (let i = 0; i < 12; i++) {
      ctx.beginPath()
      ctx.moveTo(0, 3)
      ctx.lineTo(0, 9)
      ctx.stroke()
      ctx.rotate(Math.PI / 6)
    }
    ctx.restore()
    text('Exposure', 48, 46, 15, '700 Grotesk', fg)
    mono(
      (demo ? 'DEMO    ' : '') + two(index + 1) + '   /   ' + two(list.length),
      336,
      44,
      fg,
      136,
      'right',
    )
    rect(24, 587, 312, 0.6, fg)
    text(foot, 24, 608, 11, '500 Sans', fg, 236)
    mono('EXP. ' + two(index + 1), 336, 608, fg, 60, 'right')
  } finally {
    image.close?.()
  }
}
export function toPng(canvas) {
  return new Promise((ok, fail) =>
    canvas.toBlob((blob) => (blob ? ok(blob) : fail(Error('PNG encoding failed'))), 'image/png'),
  )
}

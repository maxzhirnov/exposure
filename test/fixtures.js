import pie from 'piexifjs'
import { readFileSync } from 'node:fs'

export function shot(year = 2024) {
  const { ImageIFD: I, ExifIFD: E, GPSIFD: G } = pie
  const exif = pie.dump({
    '0th': { [I.Model]: 'Example Camera' },
    Exif: {
      [E.DateTimeOriginal]: year + ':07:14 17:25:00',
      [E.LensModel]: 'Demo Lens',
      [E.FocalLength]: [35, 1],
      [E.FNumber]: [28, 10],
      [E.ExposureTime]: [1, 250],
      [E.ISOSpeedRatings]: 200,
    },
    GPS: {
      [G.GPSLatitudeRef]: 'N',
      [G.GPSLatitude]: [
        [45, 1],
        [0, 1],
        [0, 1],
      ],
      [G.GPSLongitudeRef]: 'W',
      [G.GPSLongitude]: [
        [8, 1],
        [30, 1],
        [0, 1],
      ],
    },
  })
  const source = readFileSync(new URL('../assets/frame-00.jpg', import.meta.url), 'binary')
  return Buffer.from(pie.insert(exif, source), 'binary')
}

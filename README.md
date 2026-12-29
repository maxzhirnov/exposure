<a href="https://exposure.mzhirnov.com/"><img src="docs/share.jpg" width="100%" alt="Exposure — Your year in focus. Make your Photography Wrapped on your own device."></a>

<p align="center">
  <a href="https://exposure.mzhirnov.com/"><strong>Open Exposure ↗</strong></a> &nbsp; · &nbsp;
  <a href="https://exposure.mzhirnov.com/#demo">Try 12 sample photos</a> &nbsp; · &nbsp;
  <a href="https://github.com/maxzhirnov/exposure/releases/latest">Download for offline use</a>
</p>

<p align="center">
  <a href="https://github.com/maxzhirnov/exposure/actions/workflows/check.yml"><img alt="Tests and deployment" src="https://github.com/maxzhirnov/exposure/actions/workflows/check.yml/badge.svg?branch=main"></a>
</p>

## A year in seven frames

Which lens did you reach for most? What time did you take the most photos? Drop a folder into Exposure and see your year in pictures, from your busiest month to the colors you kept coming back to.

[![Seven story cards, from the cover to a final portrait](docs/wrapped.png)](https://exposure.mzhirnov.com/#demo)

## Make your own

1. [Open Exposure](https://exposure.mzhirnov.com/) or download **Exposure.html** from the [latest release](https://github.com/maxzhirnov/exposure/releases/latest) and open it directly in a recent desktop browser.
2. Select **Try a demo** or drop in photos. **Choose photos** also accepts a folder on compatible browsers. Selecting your own files replaces the demo.
3. Pick a year, browse the contact sheet and choose a cover. Open **Create Wrapped** to swap pictures, reposition each crop, choose light or dark paper and add a credit.
4. Save a single PNG or download the whole set as a ZIP. Each vertical card is 1080 × 1920 pixels.

[![Exposure card editor with photo, crop, credit and export controls](docs/editor.png)](https://exposure.mzhirnov.com/#demo)

[See the landing page](docs/preview.png) · [See the demo art direction](docs/art-direction.md)

## What the camera recorded

| View | How it works |
| --- | --- |
| Rhythm | Capture days, months and hours use the camera clock. Exposure tries EXIF DateTimeOriginal, then CreateDate. File modification times are ignored. The earliest month or hour wins a tie. |
| Equipment | Camera, lens, physical focal length, aperture, shutter and ISO rankings count only frames that contain each field. |
| Color | A 36 × 36 sample groups similar RGB values. Each photo contributes equal weight. Pick a swatch to copy its hex value. Compare palettes across years in All photos. |
| Locations | The in-memory map uses embedded Natural Earth outlines and valid GPS tags. No map tiles or reverse geocoding are requested. |
| Wrapped | A card about a month, hour or setting starts with a matching photo. Missing data shortens the story. You can still make cards from images without EXIF. |

## Privacy

The app works offline as a single HTML file. Fonts, sample images, the map and HEIC decoder are bundled. The page has no analytics, accounts, upload endpoint or remote dependencies. Its content security policy sets `connect-src 'none'`.

Originals stay untouched. **Remove** affects only the current session. **Clear session** or a reload drops the collection and editor choices. Adding or removing files rebuilds the story. Save your cards before leaving.

If you report an issue, share browser and format details. Please keep private images and GPS coordinates out of public issues.

The exported PNGs are drawn from scratch. They include visible photographs, selected statistics and your optional credit. Original filenames, EXIF blocks and GPS tags stay out of the export. Check the pictures themselves for identifying details before sharing.

## Formats and limits

JPEG, PNG, WebP, AVIF and HEIC/HEIF are accepted. Support varies by browser and encoding. Use camera originals for the most complete metadata. Convert RAW files first. Each imported file counts once per import, including duplicates. Start with a smaller selection on memory-constrained devices. Large collections take longer to decode and keep more thumbnails in memory.

## Build locally

Use Node.js 22 or later. Installing dependencies requires network access. The built app runs without it.

```sh
npm ci
npm test
npm run build
```

Open `dist/index.html` directly or run `npm start` for a loopback-only server at `http://127.0.0.1:4180`.

- [Import and decoding](src/read.js) reads files sequentially and builds thumbnails.
- [Statistics](src/stats.js) and [story planning](src/plan.js) are independent of the DOM.
- [Canvas renderer](src/cards.js) draws previews and exports through the same code.
- [Test fixtures](test/fixtures.js) attach synthetic EXIF to a demo JPEG. Tests use no personal data.

## Credits

The twelve demo images were generated with image_gen. Their camera data and locations are illustrative. The map uses Natural Earth via world-atlas and topojson-client. Other components include exifr, fflate and [heic-to](https://github.com/hoppergee/heic-to) 1.6.7. [Source and distribution package](https://registry.npmjs.org/heic-to/-/heic-to-1.6.7.tgz) · [LGPL v3](https://www.gnu.org/licenses/lgpl-3.0.html). The build embeds the unmodified CSP decoder from that package. To substitute a compatible decoder, replace its `dist/csp/heic-to.js` in node_modules and rebuild.

Fonts are DM Sans, Space Grotesk, IBM Plex Mono and Instrument Serif via Fontsource. Open **Credits & methods** in the app for bundled third-party notices.

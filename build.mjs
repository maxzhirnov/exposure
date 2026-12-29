import { build } from 'esbuild'
import { readFileSync as file, mkdirSync, writeFileSync, copyFileSync } from 'node:fs'
import { createServer } from 'node:http'
const read = (path) => file(path, 'utf8')
const b64 = (path) => file(path, 'base64')
const fonts = [
  ['Sans', '@fontsource-variable/dm-sans', 'dm-sans-latin-wght-normal', '100 1000'],
  ['Grotesk', '@fontsource-variable/space-grotesk', 'space-grotesk-latin-wght-normal', '300 700'],
  ['Serif', '@fontsource/instrument-serif', 'instrument-serif-latin-400-normal', '400'],
  ['Serif', '@fontsource/instrument-serif', 'instrument-serif-latin-400-italic', '400'],
  ['Mono', '@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-400-normal', '400'],
]
const style = fonts
  .map(
    ([family, pkg, id, w]) =>
      `@font-face{font-family:${family};src:url(data:font/woff2;base64,${b64('node_modules/' + pkg + '/files/' + id + '.woff2')}) format('woff2');font-weight:${w};font-style:${id.endsWith('italic') ? 'italic' : 'normal'};font-display:swap}`,
  )
  .join('')
const licenses = [
  ...new Set([
    ...fonts.map((row) => row[1]),
    'heic-to',
    'world-atlas',
    'topojson-client',
    'exifr',
    'fflate',
  ]),
]
  .map((pkg) => pkg + '\n' + read('node_modules/' + pkg + '/LICENSE'))
  .join('\n\n')
const photos = Array.from(
  { length: 12 },
  (_, i) =>
    `<template id="photo${i}">data:image/jpeg;base64,${b64('assets/frame-' + String(i).padStart(2, '0') + '.jpg')}</template>`,
).join('')
const bundle = await build({
  entryPoints: ['src/app.js'],
  platform: 'browser',
  format: 'iife',
  target: 'es2022',
  write: false,
  minify: true,
  bundle: true,
})
const source = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const html = `<!doctype html>
<html lang="en"><head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'unsafe-inline'; font-src data:; img-src blob: data:; connect-src 'none'; object-src 'none'; frame-src 'none'; worker-src blob:; form-action 'none'; base-uri 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Exposure — Photography Wrapped</title>
<link rel="canonical" href="https://exposure.mzhirnov.com/">
<meta property="og:type" content="website">
<meta property="og:title" content="Exposure — Photography Wrapped">
<meta property="og:description" content="See your photography year in colors, lenses and places. Turn your photos into story cards on your own device.">
<meta property="og:url" content="https://exposure.mzhirnov.com/">
<meta property="og:image" content="https://exposure.mzhirnov.com/share.jpg">
<meta property="og:image:width" content="1280">
<meta property="og:image:height" content="640">
<meta property="og:image:alt" content="Exposure. A stack of prints from the Italian coast over a strip of film.">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f8f6ef"><meta name="description" content="A private, offline photo yearbook. Explore colors, camera settings and shooting habits, then make your Photography Wrapped.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='15' fill='%23ed5228'/%3E%3Ccircle cx='16' cy='16' r='6' fill='white'/%3E%3C/svg%3E">
<style>${style}${read('src/site.css')}${read('src/report.css')}</style></head>
<body><div id="app"></div><dialog aria-labelledby="modalTitle"></dialog>
<div id="drop" hidden>Drop photos here</div><div id="notice" role="status"></div>
<input type="file" id="files" accept=".jpg,.jpeg,.jfif,.png,.webp,.heic,.heif,.avif" multiple hidden><input type="file" id="folder" webkitdirectory multiple hidden>
<noscript>Enable JavaScript to process your photos on this device.</noscript>
${photos}<template id="notices">${licenses.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</template>
<script type="application/octet-stream" id="heic-module">${b64('node_modules/heic-to/dist/csp/heic-to.js')}</script>
<script>${source}</script></body></html>`
mkdirSync('dist', { recursive: true })
writeFileSync('dist/index.html', html)
copyFileSync('docs/share.jpg', 'dist/share.jpg')
console.log('Exposure standalone build', Buffer.byteLength(html), 'bytes')
if (process.argv.includes('--serve')) {
  const port = Number(process.env.PORT || 4180)
  createServer((req, res) => {
    if (req.url === '/share.jpg') {
      res.setHeader('content-type', 'image/jpeg')
      res.end(file('dist/share.jpg'))
      return
    }
    if (req.url !== '/' && req.url !== '/index.html') {
      res.writeHead(404)
      res.end()
      return
    }
    res.setHeader('content-type', 'text/html; charset=utf-8')
    res.end(file('dist/index.html'))
  }).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
}

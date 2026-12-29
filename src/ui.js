const icons = {
  import: 'M12 16V3m-5 5 5-5 5 5M4 13v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6',
  add: 'M12 4v16M4 12h16',
  folder: 'M2 6q0-2 2-2h6l2 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2ZM2 10h20',
  down: 'M4 15v4q0 2 2 2h12q2 0 2-2v-4M12 3v12m-5-5 5 5 5-5',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5zM12 14v3',
  play: 'M6 4v16l13-8Z',
  arrow: 'M3 12h17m-6-6 6 6-6 6',
  back: 'M21 12H4m6-6-6 6 6 6',
  close: 'M5 5l14 14m0-14L5 19',
  eye: 'M2 12Q12-4 22 12 12 28 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  photo: 'M3 4h18v16H3zM4 17l6-6 4 4 3-3 4 4M17 8h-1v1h1z',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  check: 'm4 12 5 5L20 6',
  wrap: 'M2 7h3v14h13v-3M8 3h13v14H8ZM12 10l2 2 4-5',
  trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  stats: 'M4 20v-6m5 6V4m6 16V7m5 13V10',
  shield: 'M12 2l8 3v7q0 6-8 10-8-4-8-10V5zM8 12l3 3 5-6',
  camera: 'M2 7h6l2-3h4l2 3h6v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  chevron: 'm6 9 6 6 6-6',
  copy: 'M9 9h12v12H9zM15 5V3H3v12h2',
}
export const icon = (k, s = 18) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${k === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`
export const brand = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="36" height="36" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#ed5228"/><path d="M12 20l4-7h8l4 7-4 7h-8Z" fill="#f8f6ef"/>${Array.from({ length: 6 }, (_, i) => `<path stroke="#f8f6ef" stroke-width="1.7" transform="rotate(${i * 60} 20 20)" d="M16 13h23"/>`).join('')}</svg>`
export const badge = `<svg viewBox="0 0 120 120" class="seal" aria-hidden="true"><path fill="#ff5c2c" d="${Array.from(
  { length: 88 },
  (_, i) => {
    const a = (i * Math.PI) / 44,
      d = i % 2 ? 56 : 60
    return (i ? 'L' : 'M') + (60 + d * Math.sin(a)) + ' ' + (60 - d * Math.cos(a))
  },
).join(
  '',
)}Z"/><circle fill="none" stroke="#1b1916" stroke-width=".8" cx="60" cy="60" r="52"/><defs><path id="arc1" d="M 17 60 A43 43 0 0 1 103 60"/><path id="arc2" d="M 12 60 A48 48 0 0 0 108 60"/></defs><g fill="#211e18" text-anchor="middle" font-family="Sans,sans-serif" font-weight="800" font-size="10" letter-spacing="2"><text><textPath href="#arc1" startOffset="50%">EXPOSURE</textPath></text><text><textPath href="#arc2" startOffset="50%">WRAPPED</textPath></text></g><g stroke="#211e18" stroke-width="3.3">${Array.from({ length: 12 }, (_, i) => `<path d="M60 28v64" transform="rotate(${i * 15} 60 60)"/>`).join('')}</g><circle cx="60" cy="60" r="12" fill="#ff5c2c"/><circle cx="60" cy="60" r="7" fill="#201e19"/><circle cx="15" cy="60" r="2"/><circle cx="105" cy="60" r="2"/></svg>`
export const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
export const btn = (act, text, ic = '', cls = '') =>
  `<button data-act="${act}" class="${cls}">${ic ? icon(ic) : ''}${text}</button>`
export const round = (act, ic, label) =>
  `<button class="round" data-act="${act}" title="${esc(label)}" aria-label="${esc(label)}">${icon(ic, 19)}</button>`
export const two = (n) => String(n).padStart(2, '0')
export const logo = `<button data-act="home" class="brand">${brand}Exposure</button>`
export const frameUrls = Array.from(
  { length: 12 },
  (_, i) => document.getElementById('photo' + i).content.textContent,
)
export const renderHeader = (editing) =>
  `<header class="wrap">${logo}<nav>${editing ? '' : btn('how', 'How it works')}${btn('privacy', 'Privacy')}${editing ? btn('clear', 'Clear session', 'trash', 'outline small') : btn('offline', 'Offline app', 'down', 'outline small')}</nav></header>`
export function landing() {
  const art = (i, role) =>
    `<div class="print ${role}"><img width="412" height="621" alt="" src="${frameUrls[i]}"><div class="legend"><span>23mm &nbsp; ƒ/5.6 &nbsp; ISO 200</span><span>07.12.26</span></div></div>`
  return `${renderHeader(false)}
 <main><section class="wrap hero">
 <div class="copy">
 <div class="eyebrow"><span class="spark"></span>Photography Wrapped</div>
 <h1>Your year,<br><em>in focus.</em></h1>
 <p>Turn your photos into a personal year in review. Discover your favorite lenses, the colors you chase, and the places you captured.</p>
 <div class="actions">${btn('choose', 'Choose photos', 'add', 'primary')}${btn('demo', 'Try a demo', 'play', 'outline')}</div>
 <div class="subtle">${icon('lock', 15)}<span>100% local. Your photos never leave your device.</span></div>
 </div>
 <button class="pile" data-act="demo" aria-label="Explore the sample photo collection">
 ${art(3, 'mountain')}${art(2, 'portrait')}${art(0, 'coast')}${badge}</button>
 </section>
 <div class="filmwrap"><div class="film">${[10, 6, 7, 1, 4, 5, 11, 8, 9, 2, 3, 0].map((i, n) => `<button class="negative" data-act="sample" data-id="${i}" aria-label="Inspect sample frame ${two(n + 1)}"><img alt="" src="${frameUrls[i]}"><span>${two(n + 1)} &nbsp; ▸ &nbsp; EXP 400</span><small>${two(n + 1)}A</small></button>`).join('')}</div></div>
 <section class="wrap how" id="how">
 <div class="eyebrow"><span class="spark"></span>How it works</div><h2>From camera roll <em>to keepsake.</em></h2>
 <div class="steps">${[
   [
     'Choose your photos',
     'Add a folder or drop a selection anywhere on this page. Start with JPEG, HEIC, PNG, WebP or AVIF.',
   ],
   [
     'Find your patterns',
     'Explore your shooting hours, go-to settings, color palette and a private map. Pick one year or all of them.',
   ],
   [
     'Make your Wrapped',
     'Choose a cover, arrange the photos and download a set of vertical story cards. Only you decide what to share.',
   ],
 ]
   .map(([h, p], i) => `<article><div class="mono">0${i + 1} /</div><h3>${h}</h3><p>${p}</p></article>`)
   .join('')}</div>
 <div class="actions">${btn('choose', 'Choose photos', 'add', 'primary')}${btn('folder', 'Choose folder', 'folder', 'outline')}</div>
 </section></main>
 <footer class="wrap"><span>Exposure &nbsp; / &nbsp; A private photo journal</span>${btn('credits', 'Credits & methods')}</footer>`
}
